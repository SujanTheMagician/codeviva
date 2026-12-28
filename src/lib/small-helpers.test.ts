import { expect, test } from "vitest";
import { isCodeFile, languageOf } from "./code-files";
import { topicScores } from "./topic-scores";

test.each([
  ["src/App.jsx", true],
  ["app/main.py", true],
  ["src/contest/run.ts", true],
  ["README.md", false],
  ["constructor", false],
  ["node_modules/x/index.js", false],
  ["src/a.test.ts", false],
  [".github/run.js", false],
  ["vite.config.js", false],
  ["../secret.js", false],
])("%s is a file to quiz on: %s", (path, expected) => {
  expect(isCodeFile(path)).toBe(expected);
});

test("reads the language from the ending", () => {
  expect(languageOf("a/b.TSX")).toBe("tsx");
  expect(languageOf("Makefile")).toBeNull();
});

test("puts the weakest topic first and ignores unmarked answers", () => {
  expect(
    topicScores([
      { topic: "Effects", score: 10 },
      { topic: "Conditions", score: 0 },
      { topic: "Conditions", score: 5 },
      { topic: "Purpose", score: null },
    ]),
  ).toEqual([
    { topic: "Conditions", percent: 25, answered: 2 },
    { topic: "Effects", percent: 100, answered: 1 },
  ]);
});
