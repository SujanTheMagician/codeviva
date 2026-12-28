import { describe, expect, test } from "vitest";
import { findFunctions, pickFunctions } from "./find-functions";

describe("JavaScript and TypeScript", () => {
  test("finds each way of naming a function", () => {
    const source = `
function one() {}
const two = (a) => a;
const three = useCallback(() => {}, []);
class Box { four() {} }
const obj = { five: () => 1, six() {} };
list.map((x) => x);`;
    expect(findFunctions(source, "tsx").map((f) => f.name)).toEqual(["one", "two", "three", "four", "five", "six"]);
  });

  test("keeps the real line numbers and removes extra indentation", () => {
    const [fn] = findFunctions("// top\nclass A {\n  run(n) {\n    return n;\n  }\n}", "js");
    expect(fn).toMatchObject({ startLine: 3, endLine: 5, params: ["n"], code: "run(n) {\n  return n;\n}" });
  });

  test("notices comparisons, conditions, lists and effects, with their lines", () => {
    const source = `function App({ items }) {
  useEffect(() => {}, [items]);
  if (items.length > 3) return null;
  return items.map((i) => i);
}`;
    expect(findFunctions(source, "jsx")[0].clues).toEqual([
      { kind: "effect", line: 2, deps: ["items"] },
      { kind: "condition", line: 3, text: "items.length > 3", form: "if" },
      { kind: "comparison", line: 3, text: "items.length > 3", left: "items.length", op: ">", right: "3" },
      { kind: "loop", line: 4, text: "items", method: "map" },
    ]);
  });

  test("knows whether a failing await is caught", () => {
    const source = `async function load() {
  await first();
  try { await second(); } catch { await third(); }
  try { await fourth(); } finally { done(); }
  button.onclick = async () => { await fifth(); };
  await sixth().catch(() => {});
}`;
    const awaits = findFunctions(source, "ts")[0].clues.flatMap((c) => (c.kind === "await" ? [[c.text, c.caught]] : []));
    expect(awaits).toEqual([["first()", false], ["second()", true], ["third()", false], ["fourth()", false]]);
  });

  test("broken code doesn't crash it", () => {
    expect(() => findFunctions("function ( { if (", "js")).not.toThrow();
  });
});

test("doesn't ask whether a fixed list is empty", () => {
  const source = "const f = (items) => { CATEGORIES.map(g); [1, 2].map(g); items.map(g); }";
  expect(findFunctions(source, "js")[0].clues).toMatchObject([{ kind: "loop", text: "items" }]);
});

test("Python: finds functions, parameters and clues", () => {
  const source = `class Shop:
    def total(self, items: list[int], tax=0.1):
        """if this were code > 5:"""
        if len(items) > 0:
            return 1
        else:
            pass
        for item in items:
            print(item)

    async def load(
        self,
        url,
    ):
        try:
            data = await fetch(url)
        except IOError:
            return None
        await save(data)

x = 1`;
  const [total, load] = findFunctions(source, "python");
  expect(total).toMatchObject({ name: "total", params: ["items", "tax"], startLine: 2, endLine: 9 });
  expect(total.clues).toEqual([
    { kind: "condition", line: 3, text: "len(items) > 0", form: "if-else" },
    { kind: "comparison", line: 3, text: "len(items) > 0", left: "len(items)", op: ">", right: "0" },
    { kind: "loop", line: 7, text: "items", method: "for" },
  ]);
  expect(load).toMatchObject({ params: ["url"], startLine: 11, endLine: 19 });
  expect(load.clues).toEqual([
    { kind: "await", line: 6, text: "fetch(url)", caught: true },
    { kind: "await", line: 9, text: "save(data)", caught: false },
  ]);
});

test("picks interesting functions that don't overlap", () => {
  const source = `function Page() {
  const inner = (n) => { if (n > 1) return n; };
  return inner(2);
}
const plain = () => 1;
function busy(list) { if (list.length > 2) { return list.map(String); } }`;
  const names = pickFunctions(findFunctions(source, "js"), 5).map((f) => f.name);
  expect(names).toContain("busy");
  expect(names.includes("Page") && names.includes("inner")).toBe(false);
});
