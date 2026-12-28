"use client";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="page">
      <h1 className="title">Something went wrong</h1>
      <p className="mt-3 text-lg text-muted">Your saved answers are safe. Try loading this page again.</p>
      <button onClick={() => retry()} className="button-main mt-8">
        Try again
      </button>
    </div>
  );
}
