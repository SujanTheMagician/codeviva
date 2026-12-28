import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FilePicker } from "@/components/file-picker";
import { GitHubError, listCodeFiles } from "@/lib/github";
import { isRepo } from "@/lib/parse-repo-url";

export const metadata: Metadata = { title: "Choose a file" };

export default async function RepoPage({ params }: PageProps<"/repo/[owner]/[name]">) {
  const repo = await params;
  if (!isRepo(repo)) notFound();

  const result = await listCodeFiles(repo).catch((error: unknown) => {
    if (error instanceof GitHubError) return { problem: error.message };
    throw error;
  });

  return (
    <div className="page">
      <p className="font-mono text-sm break-all text-muted">
        {repo.owner}/{repo.name}
      </p>
      {"problem" in result ? (
        <Problem title="Couldn't open this repo" text={result.problem} />
      ) : result.files.length === 0 ? (
        <Problem title="No files to quiz on" text="CodeViva reads JavaScript, TypeScript and Python. This repo doesn't seem to have any." />
      ) : (
        <>
          <h1 className="title mt-1">Which file should we ask about?</h1>
          <p className="mt-3 mb-8 max-w-prose text-muted">
            Pick one with real logic in it. Files that only hold styles, settings or tests are left out.
            {result.truncated && " This repo is very big, so some files are missing from the list."}
          </p>
          <FilePicker repo={repo} files={result.files} />
        </>
      )}
    </div>
  );
}

function Problem({ title, text }: { title: string; text: string }) {
  return (
    <>
      <h1 className="title mt-1">{title}</h1>
      <p className="mt-3 max-w-prose text-lg text-muted">{text}</p>
      <Link href="/" className="button-main mt-8">
        Try another repo
      </Link>
    </>
  );
}
