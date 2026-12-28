import { beforeAll, expect, test, vi } from "vitest";
import type { NewQuestion } from "@/lib/practice-questions";
import { openDb } from "./index";
import { allScores, createQuiz, getQuestion, getQuiz, recentQuizzes, saveAnswer, saveSelfMark } from "./queries";

vi.mock("./index", async (original) => {
  const real = await original<typeof import("./index")>();
  const memory = real.openDb(); // a fresh database that is never saved to disk
  return { ...real, getDb: () => memory };
});

const question: NewQuestion = {
  functionName: "add",
  code: "const add = (a, b) => a + b;",
  startLine: 4,
  focusLine: null,
  topic: "Purpose",
  prompt: "What does add give back?",
  expectedAnswer: "The sum.",
};
const quiz = { repoOwner: "octocat", repoName: "hello", filePath: "src/add.js", writtenBy: "builtin" as const };

beforeAll(async () => void (await openDb()), 30_000);

test("saves an answer once, then a self mark once", async () => {
  const id = await createQuiz(quiz, [question, question]);
  const [first] = (await getQuiz(String(id)))!.questions;

  await saveSelfMark(first.id, 10); // nothing to mark yet
  expect((await getQuestion(first.id))!.score).toBeNull();

  await saveAnswer(first.id, "the sum");
  await saveAnswer(first.id, "changed my mind");
  await saveSelfMark(first.id, 5);
  await saveSelfMark(first.id, 10);
  expect(await getQuestion(first.id)).toMatchObject({ studentAnswer: "the sum", score: 5 });

  expect(await allScores()).toEqual([{ topic: "Purpose", score: 5 }]);
  expect(await recentQuizzes(5)).toMatchObject([{ id, total: 2, marked: 1, percent: 25 }]);
});

test("a quiz with a broken question isn't saved at all", async () => {
  const before = (await recentQuizzes(50)).length;
  await expect(createQuiz(quiz, [question, { ...question, prompt: null as never }])).rejects.toThrow();
  expect(await recentQuizzes(50)).toHaveLength(before);
});

test.each(["abc", "0", "-1", "1.5", "99999999999", "424242"])("there is no quiz %s", async (id) => {
  expect(await getQuiz(id)).toBeNull();
});
