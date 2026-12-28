"use client";

import { useActionState } from "react";
import { submitAnswer } from "@/app/actions";

export function AnswerForm({ questionId, usesGemini }: { questionId: number; usesGemini: boolean }) {
  const [state, action, pending] = useActionState(submitAnswer, { answer: "" });

  return (
    <form action={action}>
      <input type="hidden" name="questionId" value={questionId} />
      <label htmlFor="answer" className="font-semibold">
        Your answer
      </label>
      <textarea
        id="answer"
        name="answer"
        required
        maxLength={3000}
        rows={6}
        defaultValue={state.answer}
        placeholder="Explain it as you would out loud."
        aria-describedby="answer-error"
        className="field mt-2 block min-h-36 resize-y"
      />
      <p id="answer-error" role="alert" className="mt-2 text-poor empty:hidden">
        {state.error}
      </p>
      <button disabled={pending} className="button-main mt-4 w-full sm:w-auto">
        {pending ? (usesGemini ? "Marking…" : "Saving…") : "Check my answer"}
      </button>
    </form>
  );
}
