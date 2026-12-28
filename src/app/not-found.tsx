import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page">
      <h1 className="title">This page doesn&apos;t exist</h1>
      <p className="mt-3 text-lg text-muted">The link may be wrong, or the quiz was removed.</p>
      <Link href="/" className="button-main mt-8">
        Go to the start
      </Link>
    </div>
  );
}
