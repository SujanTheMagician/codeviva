import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { selfMark } from "@/app/actions";
import { AnswerForm } from "@/components/answer-form";
import { CodePanel } from "@/components/code-panel";
import { InlineCode } from "@/components/inline-code";
import { gradeOf } from "@/components/score";
import { getQuiz } from "@/db/queries";
import type { Question } from "@/db/schema";
import { languageOf } from "@/lib/code-files";
import { hasGemini } from "@/lib/gemini";

export const metadata: Metadata = { title: "Quiz" };

export default async function QuizPage({ params, searchParams }: PageProps<"/quiz/[id]">) {
  await connection(); // read the database on each visit, not once at build time
  const [{ id }, { q }] = await Promise.all([params, searchParams]);
  const data = await getQuiz(id);
  if (!data) notFound();
  const { quiz, questions } = data;

  const firstOpen = questions.findIndex((item) => item.score === null);
  const index = Number(q) - 1;
  const question = questions[index];
  // ?q=2 opens question 2. Without it, carry on from the first question that has no score.
  // The number must be in the address, or marking an answer would jump past its feedback.
  if (!question) redirect(`/quiz/${quiz.id}?q=${Math.max(firstOpen, 0) + 1}`);
  const nextOpen = questions.findIndex((item, i) => i > index && item.score === null);
  const next = nextOpen === -1 ? firstOpen : nextOpen;

  return (
    <div className="page">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="min-w-0 font-semibold break-all">
          {quiz.filePath} <span className="font-normal text-muted">in {quiz.repoName}</span>
        </h1>
        <Steps quizId={quiz.id} questions={questions} current={index} />
      </div>

      {/* Phones read top to bottom: question, code, answer. Wide screens keep the code beside both. */}
      <div key={question.id} className="mt-6 grid items-start gap-x-12 gap-y-6 lg:grid-cols-[1.15fr_1fr] lg:grid-rows-[auto_1fr]">
        <div className="min-w-0 lg:col-start-2">
          <p className="text-muted">
            Question {index + 1} of {questions.length}, {question.topic.toLowerCase()}
          </p>
          <h2 className="mt-2 text-2xl leading-snug font-semibold">
            <InlineCode>{question.prompt}</InlineCode>
          </h2>
        </div>
        <div className="min-w-0 lg:sticky lg:top-6 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <CodePanel
            code={question.code}
            language={languageOf(quiz.filePath) ?? "js"}
            title={question.functionName}
            startLine={question.startLine}
            focusLine={question.focusLine}
          />
        </div>
        <section aria-label="Answer" className="min-w-0 lg:col-start-2">
          {question.studentAnswer === null ? (
            <AnswerForm questionId={question.id} usesGemini={hasGemini()} />
          ) : (
            <Feedback question={question} />
          )}
          {question.score !== null && (
            <Link href={next === -1 ? `/quiz/${quiz.id}/results` : `/quiz/${quiz.id}?q=${next + 1}`} className="button-main mt-8 w-full sm:w-auto">
              {next === -1 ? "See my results" : "Next question"}
            </Link>
          )}
        </section>
      </div>
    </div>
  );
}

function Steps({ quizId, questions, current }: { quizId: number; questions: Question[]; current: number }) {
  return (
    <nav aria-label="Questions">
      <ol className="flex gap-2">
        {questions.map((question, i) => {
          const done = question.score !== null;
          const look = i === current ? "border-accent bg-accent text-on-accent" : done ? "border-line bg-sunken" : "border-control bg-surface hover:bg-sunken";
          return (
            <li key={question.id}>
              <Link
                href={`/quiz/${quizId}?q=${i + 1}`}
                aria-current={i === current ? "step" : undefined}
                aria-label={`Question ${i + 1}${done ? ", done" : ""}`}
                className={`flex size-11 items-center justify-center rounded-lg border font-semibold tabular-nums ${look}`}
              >
                {done && i !== current ? "✓" : i + 1}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Feedback({ question }: { question: Question }) {
  const grade = question.score === null ? null : gradeOf(question.score * 10);
  return (
    <div className="space-y-6">
      <div role="status" className="empty:hidden">
        {grade && (
          <p className={`text-xl font-bold ${grade.text}`}>
            {grade.label}, {question.score}/10
          </p>
        )}
        {question.feedback && (
          <p className="mt-1.5 text-lg">
            <InlineCode>{question.feedback}</InlineCode>
          </p>
        )}
      </div>
      <div>
        <h3 className="font-semibold">Your answer</h3>
        <p className="mt-1 break-words whitespace-pre-wrap text-muted">{question.studentAnswer}</p>
      </div>
      <div className="rounded-xl border border-line bg-surface p-5">
        <h3 className="font-semibold">What a strong answer covers</h3>
        <p className="mt-1.5">
          <InlineCode>{question.expectedAnswer}</InlineCode>
        </p>
      </div>
      {question.score === null && (
        <form action={selfMark}>
          <input type="hidden" name="questionId" value={question.id} />
          <fieldset>
            <legend className="font-semibold">Compare the two. How did you do?</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <button name="score" value="0" className="button-quiet">
                Missed it
              </button>
              <button name="score" value="5" className="button-quiet">
                Partly
              </button>
              <button name="score" value="10" className="button-quiet">
                Got it
              </button>
            </div>
          </fieldset>
        </form>
      )}
    </div>
  );
}
