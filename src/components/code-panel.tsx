import { codeToHtml } from "shiki";
import type { Language } from "@/lib/code-files";
import { CodeScroller } from "./code-scroller";

type Props = { code: string; language: Language; title: string; startLine: number; focusLine: number | null };

export async function CodePanel({ code, language, title, startLine, focusLine }: Props) {
  // Shiki escapes the code, so text from someone's repo can't add its own HTML here.
  const html = await codeToHtml(code, {
    lang: language,
    themes: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" },
    defaultColor: "light-dark()",
    transformers: [
      {
        line(node, line) {
          if (line === focusLine) this.addClassToHast(node, "focus-line");
        },
      },
    ],
  });
  return (
    <figure className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface">
      <figcaption className="border-b border-line px-4 py-2.5 font-mono text-sm break-all text-muted">{title}</figcaption>
      <CodeScroller label={`Code of ${title}`}>
        <div
          className="code"
          style={{ "--before-first-line": startLine - 1 } as React.CSSProperties}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </CodeScroller>
    </figure>
  );
}
