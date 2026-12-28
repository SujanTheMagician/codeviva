"use client";

import { useActionState } from "react";
import { openRepo } from "@/app/actions";

export function OpenRepoForm() {
  const [state, action, pending] = useActionState(openRepo, { input: "" });

  return (
    <form action={action}>
      <label htmlFor="repo" className="font-semibold">
        Link to a public GitHub repo
      </label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <input
          id="repo"
          name="repo"
          required
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={state.input}
          placeholder="github.com/owner/repo"
          aria-invalid={state.error ? true : undefined}
          aria-describedby="repo-error"
          className="field"
        />
        <button disabled={pending} className="button-main shrink-0">
          {pending ? "Opening…" : "Choose a file"}
        </button>
      </div>
      <p id="repo-error" role="alert" className="mt-2 text-poor empty:hidden">
        {state.error}
      </p>
    </form>
  );
}
