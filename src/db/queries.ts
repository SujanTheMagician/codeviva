import "server-only";
import { and, asc, count, desc, eq, isNotNull, isNull, sum } from "drizzle-orm";
import type { NewQuestion } from "@/lib/practice-questions";
import { getDb } from "./index";
import { questions, quizzes, type Quiz } from "./schema";

const MAX_ID = 2_147_483_647; // the largest number a Postgres integer can hold

export async function createQuiz(quiz: Omit<Quiz, "id" | "createdAt">, newQuestions: NewQuestion[]): Promise<number> {
  const db = await getDb();
  // All or nothing: a quiz with no questions would be broken.
  return db.transaction(async (tx) => {
    const [{ id }] = await tx.insert(quizzes).values(quiz).returning({ id: quizzes.id });
    await tx.insert(questions).values(newQuestions.map((q) => ({ ...q, quizId: id })));
    return id;
  });
}

export async function getQuiz(idText: string) {
  const id = Number(idText);
  if (!Number.isInteger(id) || id < 1 || id > MAX_ID) return null;
  const db = await getDb();
  const [quiz] = await db.select().from(quizzes).where(eq(quizzes.id, id));
  if (!quiz) return null;
  const list = await db.select().from(questions).where(eq(questions.quizId, id)).orderBy(asc(questions.id));
  return { quiz, questions: list };
}

export async function getQuestion(id: number) {
  const db = await getDb();
  const [question] = await db.select().from(questions).where(eq(questions.id, id));
  return question ?? null;
}

/** Saves an answer once. The isNull checks stop a double click from marking the same question twice. */
export async function saveAnswer(id: number, studentAnswer: string, mark?: { score: number; feedback: string }) {
  const db = await getDb();
  await db.update(questions).set({ studentAnswer, ...mark }).where(and(eq(questions.id, id), isNull(questions.studentAnswer)));
}

export async function saveSelfMark(id: number, score: number) {
  const db = await getDb();
  await db
    .update(questions)
    .set({ score })
    .where(and(eq(questions.id, id), isNotNull(questions.studentAnswer), isNull(questions.score)));
}

export async function recentQuizzes(limit: number) {
  const db = await getDb();
  const rows = await db
    .select({
      id: quizzes.id,
      repoOwner: quizzes.repoOwner,
      repoName: quizzes.repoName,
      filePath: quizzes.filePath,
      createdAt: quizzes.createdAt,
      total: count(questions.id),
      marked: count(questions.score),
      points: sum(questions.score).mapWith(Number),
    })
    .from(quizzes)
    .innerJoin(questions, eq(questions.quizId, quizzes.id))
    .groupBy(quizzes.id)
    .orderBy(desc(quizzes.createdAt), desc(quizzes.id))
    .limit(limit);
  return rows.map(({ points, ...row }) => ({ ...row, percent: Math.round(((points ?? 0) / row.total) * 10) }));
}

export async function allScores() {
  const db = await getDb();
  return db.select({ topic: questions.topic, score: questions.score }).from(questions).where(isNotNull(questions.score));
}
