"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createQuiz, getQuestion, saveAnswer, saveSelfMark } from "@/db/queries";
import { isCodeFile, languageOf } from "@/lib/code-files";
import { findFunctions, pickFunctions } from "@/lib/find-functions";
import { hasGemini, markAnswer, writeQuestions } from "@/lib/gemini";
import { GitHubError, readFile } from "@/lib/github";
import { isRepo, parseRepoUrl } from "@/lib/parse-repo-url";
import { practiceQuestions } from "@/lib/practice-questions";

// Anyone can call these functions directly, not only through our forms, so each one checks its input.

const QUESTIONS_PER_QUIZ = 5;

export type OpenRepoState = { input: string; error?: string };

export async function openRepo(_previous: OpenRepoState, form: FormData): Promise<OpenRepoState> {
  const input = String(form.get("repo") ?? "").slice(0, 500);
  const repo = parseRepoUrl(input);
  if (!repo) return { input, error: "That isn't a GitHub repo link. It should look like github.com/owner/repo." };
  redirect(`/repo/${repo.owner}/${repo.name}`);
}

export type StartQuizState = { path?: string; error?: string };

export async function startQuiz(_previous: StartQuizState, form: FormData): Promise<StartQuizState> {
  const path = String(form.get("path") ?? "").slice(0, 1000);
  const repo = { owner: String(form.get("owner")), name: String(form.get("name")) };
  const language = languageOf(path);
  if (!isRepo(repo) || !language || !isCodeFile(path)) return { path, error: "That file can't be used. Pick another one." };

  let source: string;
  try {
    source = await readFile(repo, path);
  } catch (error) {
    if (error instanceof GitHubError) return { path, error: error.message };
    throw error;
  }

  const functions = pickFunctions(findFunctions(source, language), QUESTIONS_PER_QUIZ);
  if (functions.length === 0) {
    return { path, error: "There aren't any functions here with enough to ask about. Pick a file with more logic in it." };
  }

  let questions = practiceQuestions(functions, QUESTIONS_PER_QUIZ);
  let writtenBy: "gemini" | "builtin" = "builtin";
  if (hasGemini()) {
    try {
      questions = await writeQuestions(functions, QUESTIONS_PER_QUIZ);
      writtenBy = "gemini";
    } catch (error) {
      console.error("Gemini couldn't write questions, so the built-in ones are used:", error);
    }
  }
  const id = await createQuiz({ repoOwner: repo.owner, repoName: repo.name, filePath: path, writtenBy }, questions);
  redirect(`/quiz/${id}?q=1`);
}

const answerForm = z.object({
  questionId: z.coerce.number().int().positive().max(2_147_483_647),
  answer: z.string().trim().min(1, "Write an answer first, even a guess.").max(3000, "Keep your answer under 3,000 characters."),
});

export type AnswerState = { answer: string; error?: string };

export async function submitAnswer(_previous: AnswerState, form: FormData): Promise<AnswerState> {
  const answer = String(form.get("answer") ?? "");
  const parsed = answerForm.safeParse({ questionId: form.get("questionId"), answer });
  if (!parsed.success) return { answer, error: parsed.error.issues[0].message };

  const question = await getQuestion(parsed.data.questionId);
  if (!question) return { answer, error: "This question no longer exists." };

  if (question.studentAnswer === null) {
    let mark;
    if (hasGemini()) {
      try {
        mark = await markAnswer(question, parsed.data.answer);
      } catch (error) {
        // The answer is still saved, and the student marks it themselves.
        console.error("Gemini couldn't mark this answer:", error);
      }
    }
    await saveAnswer(question.id, parsed.data.answer, mark);
  }
  refresh();
  return { answer };
}

const selfMarkForm = z.object({
  questionId: z.coerce.number().int().positive().max(2_147_483_647),
  score: z.enum(["0", "5", "10"]).transform(Number),
});

export async function selfMark(form: FormData): Promise<void> {
  const parsed = selfMarkForm.safeParse(Object.fromEntries(form));
  if (parsed.success) await saveSelfMark(parsed.data.questionId, parsed.data.score);
  refresh();
}
