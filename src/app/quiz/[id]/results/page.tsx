import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { InlineCode } from "@/components/inline-code";
import { gradeOf, ScoreBar } from "@/components/score";
import { getQuiz } from "@/db/queries";
import { topicScores } from "@/lib/topic-scores";

export const metadata: Metadata = { title: "Results" };

export default async function ResultsPage({ params }: PageProps<"/quiz/[id]/results">) {
  await connection(); // read the database on each visit, not once at build time
  const { id } = await params;
  const data = await getQuiz(id);
  if (!data) notFound();
  const { quiz, questions } = data;
  if (questions.some((question) => question.score === null)) redirect(`/quiz/${quiz.id}`);

  const total = questions.reduce((sum, question) => sum + (question.score ?? 0), 0);
  const percent = Math.round((total / questions.length) * 10);
  const [weakest] = topicScores(questions);

  return (
    <div className="page">
      <p className="font-mono text-sm break-all text-muted">
        {quiz.repoOwner}/{quiz.repoName}/{quiz.filePath}
      </p>
      <h1 className="title mt-1">
        You explained <span className="marked">{percent}%</span> of it
      </h1>
      <p className="mt-4 max-w-prose text-lg text-muted">
        {weakest.percent >= 80
          ? "Strong work. Try a harder file, or explain this one out loud without looking."
          : `Revise ${weakest.topic.toLowerCase()} first. It was your lowest topic here.`}
      </p>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <Link href={`/repo/${quiz.repoOwner}/${quiz.repoName}`} className="button-main">
          Quiz another file
        </Link>
        <Link href="/progress" className="button-quiet">
          See all progress
        </Link>
      </div>

      <h2 className="mt-14 text-xl font-bold">Your answers</h2>
      <ol className="mt-4 divide-y divide-line rounded-xl border border-line bg-surface">
        {questions.map((question, i) => {
          const score = (question.score ?? 0) * 10;
          return (
            <li key={question.id}>
              <Link
                href={`/quiz/${quiz.id}?q=${i + 1}`}
                className="grid gap-x-8 gap-y-3 rounded-xl px-4 py-4 hover:bg-sunken sm:grid-cols-[1fr_11rem] sm:items-center sm:px-5"
              >
                <span className="min-w-0">
                  <InlineCode>{question.prompt}</InlineCode>
                </span>
                <span>
                  <span className={`mb-1.5 flex justify-between text-sm font-semibold ${gradeOf(score).text}`}>
                    {gradeOf(score).label} <span className="tabular-nums">{question.score}/10</span>
                  </span>
                  <ScoreBar percent={score} />
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
