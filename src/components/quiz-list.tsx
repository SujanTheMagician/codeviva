import Link from "next/link";
import { connection } from "next/server";
import { recentQuizzes } from "@/db/queries";
import { gradeOf } from "./score";

export async function QuizList({ limit }: { limit: number }) {
  await connection(); // read the database on each visit, not once at build time
  const quizzes = await recentQuizzes(limit);

  if (quizzes.length === 0) return <p className="mt-3 text-muted">Your quizzes will be listed here.</p>;
  return (
    <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-surface">
      {quizzes.map((quiz) => {
        const finished = quiz.marked === quiz.total;
        return (
          <li key={quiz.id}>
            <Link
              href={finished ? `/quiz/${quiz.id}/results` : `/quiz/${quiz.id}`}
              className="flex items-center justify-between gap-5 rounded-xl px-4 py-3.5 hover:bg-sunken sm:px-5"
            >
              <span className="min-w-0">
                <span className="block font-semibold break-all">{quiz.filePath.split("/").at(-1)}</span>
                <span className="block text-sm break-all text-muted">
                  {quiz.repoOwner}/{quiz.repoName}, {quiz.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </span>
              </span>
              {finished ? (
                <span className={`shrink-0 text-lg font-bold tabular-nums ${gradeOf(quiz.percent).text}`}>{quiz.percent}%</span>
              ) : (
                <span className="shrink-0 text-sm font-medium text-muted">
                  Continue, {quiz.marked} of {quiz.total} done
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
