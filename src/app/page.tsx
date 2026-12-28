import Link from "next/link";
import { Suspense } from "react";
import { CodePanel } from "@/components/code-panel";
import { OpenRepoForm } from "@/components/open-repo-form";
import { QuizList } from "@/components/quiz-list";

const sample = `const formatShort = (n) => {
  if (n >= 100000) {
    return \`₹\${(n / 100000).toFixed(1)}L\`;
  }
  if (n >= 1000) {
    return \`₹\${(n / 1000).toFixed(1)}K\`;
  }
  return \`₹\${Math.round(n)}\`;
};`;

async function SampleCode() {
  "use cache";
  return <CodePanel code={sample} language="js" title="format.js" startLine={1} focusLine={5} />;
}

export default function Home() {
  return (
    <div className="page">
      <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-8">
        <section>
          <h1 className="text-4xl leading-[1.12] font-bold tracking-tight sm:text-5xl lg:text-6xl lg:leading-[1.1]">
            Can you explain <span className="marked">your own code?</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg text-muted">
            Get five questions about real functions in your repo. Find the gaps before your viva or interview does.
          </p>
          <div className="mt-8 max-w-xl">
            <OpenRepoForm />
            <p className="mt-4 text-muted">
              No repo handy?{" "}
              <Link href="/repo/SujanTheMagician/Expense-Tracker" className="link">
                Try Expense Tracker
              </Link>
            </p>
          </div>
        </section>
        <section aria-label="Example question" className="min-w-0">
          <SampleCode />
          <p className="mt-5 text-xl font-semibold text-balance">What does this return for 99999, and is that what you want?</p>
          <p className="mt-2 text-muted">
            It returns ₹100.0K. The code picks K before it rounds, so the amount never becomes ₹1.0L.
          </p>
        </section>
      </div>
      <section className="mt-16">
        <h2 className="text-xl font-bold">Recent quizzes</h2>
        <Suspense fallback={<p className="mt-3 text-muted">Loading your quizzes…</p>}>
          <QuizList limit={5} />
        </Suspense>
      </section>
    </div>
  );
}
