import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { QuizList } from "@/components/quiz-list";
import { gradeOf, ScoreBar } from "@/components/score";
import { allScores } from "@/db/queries";
import { topicScores } from "@/lib/topic-scores";

export const metadata: Metadata = { title: "Progress" };

export default async function ProgressPage() {
  await connection();
  const topics = topicScores(await allScores());

  if (topics.length === 0) {
    return (
      <div className="page">
        <h1 className="title">Nothing to show yet</h1>
        <p className="mt-3 max-w-prose text-lg text-muted">Answer a few questions and this page will show which topics to revise.</p>
        <Link href="/" className="button-main mt-8">
          Start a quiz
        </Link>
      </div>
    );
  }
  return (
    <div className="page">
      <h1 className="title">
        {topics[0].percent >= 80 ? "You know your code well" : <>Revise <span className="marked">{topics[0].topic.toLowerCase()}</span> next</>}
      </h1>
      <p className="mt-3 text-lg text-muted">Average score for each topic, weakest first.</p>
      <ul className="mt-8 space-y-6 rounded-xl border border-line bg-surface p-5 sm:p-6">
        {topics.map(({ topic, percent, answered }) => (
          <li key={topic}>
            <div className="mb-2 flex items-baseline justify-between gap-4">
              <span className="font-semibold">
                {topic}{" "}
                <span className="font-normal whitespace-nowrap text-muted">
                  {answered} {answered === 1 ? "answer" : "answers"}
                </span>
              </span>
              <span className={`font-bold tabular-nums ${gradeOf(percent).text}`}>{percent}%</span>
            </div>
            <ScoreBar percent={percent} />
          </li>
        ))}
      </ul>
      <h2 className="mt-14 text-xl font-bold">All quizzes</h2>
      <QuizList limit={50} />
    </div>
  );
}
