/** Shows `text in backticks` as code. Everything stays plain text, so it is safe for AI output. */
export function InlineCode({ children }: { children: string }) {
  return children.split(/(`[^`]+`)/).map((part, i) =>
    part.length > 2 && part.startsWith("`") && part.endsWith("`") ? (
      <code key={i} className="rounded bg-sunken px-1 py-0.5 font-mono text-[0.88em] font-medium break-words">
        {part.slice(1, -1)}
      </code>
    ) : (
      part
    ),
  );
}
