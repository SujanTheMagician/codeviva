"use client";

import { useActionState, useState } from "react";
import { startQuiz } from "@/app/actions";
import type { RepoFile } from "@/lib/github";
import type { Repo } from "@/lib/parse-repo-url";

const MAX_SHOWN = 200;

export function FilePicker({ repo, files }: { repo: Repo; files: RepoFile[] }) {
  const [search, setSearch] = useState("");
  const [state, action, pending] = useActionState(startQuiz, {});
  const [chosen, setChosen] = useState<string>();

  const matches = files.filter((file) => file.path.toLowerCase().includes(search.trim().toLowerCase()));
  const folders = Map.groupBy(matches.slice(0, MAX_SHOWN), (file) => file.path.split("/").slice(0, -1).join("/"));

  return (
    <>
      <label htmlFor="search" className="sr-only">
        Search files
      </label>
      <input
        id="search"
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder={`Search ${files.length} ${files.length === 1 ? "file" : "files"}`}
        className="field max-w-md"
      />
      <p role="status" className="sr-only">
        {matches.length} files match
      </p>

      <form action={action} className="mt-6">
        <input type="hidden" name="owner" value={repo.owner} />
        <input type="hidden" name="name" value={repo.name} />
        {matches.length === 0 && <p className="text-muted">No files match “{search}”.</p>}
        <div className="grid items-start gap-5 md:grid-cols-2">
          {[...folders].map(([folder, list]) => (
            <section key={folder} className="min-w-0 rounded-xl border border-line bg-surface">
              <h2 className="border-b border-line px-4 py-2.5 font-mono text-sm break-all text-muted">{folder || "Top folder"}</h2>
              <ul className="p-1.5">
                {list.map((file) => {
                  const loading = pending && chosen === file.path;
                  return (
                    <li key={file.path}>
                      <button
                        name="path"
                        value={file.path}
                        onClick={() => setChosen(file.path)}
                        disabled={pending}
                        className="flex min-h-11 w-full items-center justify-between gap-4 rounded-lg px-2.5 py-2 text-left hover:bg-sunken disabled:cursor-wait"
                      >
                        <span className={`min-w-0 font-medium break-all ${loading ? "marked" : ""}`}>{file.path.split("/").at(-1)}</span>
                        <span className="shrink-0 text-sm text-muted tabular-nums">
                          {loading ? "Writing questions…" : `${Math.max(1, Math.round(file.size / 1000))} KB`}
                        </span>
                      </button>
                      {!pending && state.error && state.path === file.path && (
                        <p role="alert" className="px-2.5 pb-2 text-poor">
                          {state.error}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </form>
      {matches.length > MAX_SHOWN && (
        <p className="mt-6 text-muted">
          Showing the first {MAX_SHOWN} of {matches.length}. Search to find the rest.
        </p>
      )}
    </>
  );
}
