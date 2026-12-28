import { afterEach, expect, test, vi } from "vitest";
import type { FoundFunction } from "./find-functions";
import { markAnswer, writeQuestions } from "./gemini";

const reply = (value: unknown, status = 200) => {
  const body = { candidates: [{ content: { parts: [{ text: "thinking", thought: true }, { text: JSON.stringify(value) }] } }] };
  const fake = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fake);
  return fake;
};
afterEach(() => vi.unstubAllGlobals());

const fn: FoundFunction = { name: "add", params: [], code: "const add = 1", startLine: 7, endLine: 7, clues: [] };
const good = { functionIndex: 0, topic: "Purpose", prompt: "What does add give back?", expectedAnswer: "The sum." };
const question = { code: "", prompt: "", expectedAnswer: "" };

test("connects each question to its function", async () => {
  reply([good]);
  expect(await writeQuestions([fn], 1)).toMatchObject([{ functionName: "add", startLine: 7, prompt: good.prompt }]);
});

test("rejects a question about a function that doesn't exist", async () => {
  reply([{ ...good, functionIndex: 3 }]);
  await expect(writeQuestions([fn], 1)).rejects.toThrow("too few");
});

test("rejects a score outside 0 to 10", async () => {
  reply({ score: 100, feedback: "Great" });
  await expect(markAnswer(question, "x")).rejects.toThrow();
});

test("rounds the score, and keeps the key out of the address", async () => {
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  const fake = reply({ score: 7.6, feedback: "Nearly." });
  expect(await markAnswer(question, "x")).toEqual({ score: 8, feedback: "Nearly." });
  expect(fake.mock.calls[0][0]).not.toContain("test-key");
  vi.unstubAllEnvs();
});

test("reports a failed request", async () => {
  reply({}, 429);
  await expect(markAnswer(question, "x")).rejects.toThrow("429");
});
