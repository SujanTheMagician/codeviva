import { expect, test } from "vitest";
import { findFunctions } from "./find-functions";
import { practiceQuestions } from "./practice-questions";

const ask = (source: string, count = 5) => practiceQuestions(findFunctions(source, "js"), count);

test.each([
  [">=", "true at exactly 10 and above"],
  [">", "false at exactly 10"],
  ["<=", "true at exactly 10 and below"],
  ["<", "false at exactly 10"],
])("explains n %s 10 correctly", (op, rule) => {
  const question = ask(`function f(n) { while (n ${op} 10) n = g(n); }`).find((q) => q.topic === "Boundaries");
  expect(question?.expectedAnswer).toContain(rule);
});

test("mixes topics before repeating one", () => {
  const questions = ask(`async function f(list) {
  if (a) b();
  if (c) d();
  if (e.length > 2) g();
  await save();
  return list.map(h);
}`);
  expect(new Set(questions.map((q) => q.topic)).size).toBe(5);
});

test("reduce without a starting value is called out", () => {
  expect(ask("const f = (l) => l.reduce((a, b) => a + b);")[0].expectedAnswer).toContain("TypeError");
  expect(ask("const f = (l) => l.reduce((a, b) => a + b, 0);")[0].expectedAnswer).toContain("starting value, the second");
});

test("gives fewer questions when the code has nothing more to ask", () => {
  expect(ask("function f() { return 1; }")).toHaveLength(1);
});
