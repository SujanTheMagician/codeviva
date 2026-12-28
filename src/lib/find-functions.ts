import ts from "typescript";
import type { Language } from "./code-files";

/** Things we noticed in a function that are worth asking about. `line` counts from 1 inside `code`. */
export type Clue =
  | { kind: "comparison"; line: number; text: string; left: string; op: ">" | ">=" | "<" | "<="; right: string }
  | { kind: "condition"; line: number; text: string; form: "if" | "if-else" | "ternary" }
  | { kind: "loop"; line: number; text: string; method: string }
  | { kind: "await"; line: number; text: string; caught: boolean }
  | { kind: "effect"; line: number; deps: string[] | null };

export type FoundFunction = {
  name: string;
  params: string[];
  code: string;
  startLine: number; // in the original file
  endLine: number;
  clues: Clue[];
};

const MAX_LINES = 70;
const LIST_METHODS = new Set(["map", "filter", "reduce", "forEach", "find", "some", "every"]);

export function findFunctions(source: string, language: Language): FoundFunction[] {
  const text = source.replace(/\r\n?/g, "\n");
  return language === "python" ? findPython(text) : findJavaScript(text, language);
}

/** Picks the functions with the most to ask about, without choosing one that sits inside another. */
export function pickFunctions(all: FoundFunction[], count: number): FoundFunction[] {
  const chosen: FoundFunction[] = [];
  for (const fn of all.filter((f) => interest(f) > 0).sort((a, b) => interest(b) - interest(a))) {
    const overlaps = chosen.some((c) => fn.startLine <= c.endLine && c.startLine <= fn.endLine);
    if (!overlaps) chosen.push(fn);
    if (chosen.length === count) break;
  }
  return chosen;
}

function interest(fn: FoundFunction): number {
  const lines = fn.endLine - fn.startLine + 1;
  if (lines > MAX_LINES) return 0;
  const kinds = new Set(fn.clues.map((c) => c.kind)).size;
  // Variety matters more than quantity, and long functions are hard to hold in your head.
  return kinds * 3 + Math.min(fn.clues.length, 6) + (lines >= 3 ? 1 : 0) - Math.floor(lines / 8);
}

// ---------------------------------------------------------------- JavaScript and TypeScript

function findJavaScript(source: string, language: Exclude<Language, "python">): FoundFunction[] {
  const kind = { js: ts.ScriptKind.JS, jsx: ts.ScriptKind.JSX, ts: ts.ScriptKind.TS, tsx: ts.ScriptKind.TSX }[language];
  const file = ts.createSourceFile(`file.${language}`, source, ts.ScriptTarget.Latest, true, kind);
  const found: FoundFunction[] = [];

  const visit = (node: ts.Node) => {
    const fn = ts.isFunctionLike(node) && "body" in node && node.body ? node : null;
    const name = fn && nameOf(fn);
    if (fn && name) {
      const whole = wholeStatement(fn);
      const start = whole.getStart(file);
      const startLine = file.getLineAndCharacterOfPosition(start).line + 1;
      const endLine = file.getLineAndCharacterOfPosition(whole.getEnd()).line + 1;
      found.push({
        name,
        params: fn.parameters.map((p) => p.name.getText(file).replace(/\s+/g, " ")),
        code: dedent(source.split("\n").slice(startLine - 1, endLine)),
        startLine,
        endLine,
        clues: cluesIn(fn, file, startLine),
      });
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

function nameOf(node: ts.SignatureDeclaration): string | null {
  if (ts.isConstructorDeclaration(node)) return "constructor";
  if (node.name) return node.name.getText();
  const parent = node.parent;
  if (ts.isVariableDeclaration(parent) || ts.isPropertyAssignment(parent)) return parent.name.getText();
  // const save = useCallback(() => { ... })
  if (ts.isCallExpression(parent) && ts.isVariableDeclaration(parent.parent)) {
    return /^(React\.)?(useCallback|memo|forwardRef)$/.test(parent.expression.getText()) ? parent.parent.name.getText() : null;
  }
  return null;
}

/** For `const add = (a, b) => a + b`, show the whole line and not just the part after `=`. */
function wholeStatement(node: ts.Node): ts.Node {
  let current = node;
  while (
    ts.isVariableDeclaration(current.parent) ||
    ts.isVariableDeclarationList(current.parent) ||
    ts.isVariableStatement(current.parent) ||
    ts.isPropertyAssignment(current.parent) ||
    (ts.isCallExpression(current.parent) && ts.isVariableDeclaration(current.parent.parent))
  ) {
    current = current.parent;
  }
  return current;
}

function cluesIn(fn: ts.Node, file: ts.SourceFile, startLine: number): Clue[] {
  const clues: Clue[] = [];
  const text = (node: ts.Node) => node.getText(file).replace(/\s+/g, " ");
  const lineOf = (node: ts.Node) => file.getLineAndCharacterOfPosition(node.getStart(file)).line + 2 - startLine;

  // `nested` is true inside callbacks: an await that fails there stops the callback, not this function.
  const visit = (node: ts.Node, inTry: boolean, nested: boolean) => {
    if (ts.isBinaryExpression(node) && ts.isNumericLiteral(node.right)) {
      const op = node.operatorToken.getText(file);
      if (op === ">" || op === ">=" || op === "<" || op === "<=") {
        clues.push({ kind: "comparison", line: lineOf(node), text: text(node), left: text(node.left), op, right: text(node.right) });
      }
    }
    if (ts.isIfStatement(node)) {
      clues.push({ kind: "condition", line: lineOf(node), text: text(node.expression), form: node.elseStatement ? "if-else" : "if" });
    }
    if (ts.isConditionalExpression(node)) {
      clues.push({ kind: "condition", line: lineOf(node), text: text(node.condition), form: "ternary" });
    }
    if (ts.isForOfStatement(node)) {
      clues.push({ kind: "loop", line: lineOf(node), text: text(node.expression), method: "for" });
    }
    if (ts.isAwaitExpression(node) && !nested && !/\.catch\(/.test(text(node))) {
      clues.push({ kind: "await", line: lineOf(node), text: text(node.expression), caught: inTry });
    }
    if (ts.isCallExpression(node)) {
      if (ts.isPropertyAccessExpression(node.expression) && LIST_METHODS.has(node.expression.name.text)) {
        const method = node.expression.name.text;
        clues.push({
          kind: "loop",
          line: lineOf(node.expression.name),
          text: text(node.expression.expression),
          method: method === "reduce" && node.arguments.length < 2 ? "reduce-without-start" : method,
        });
      }
      if (/^(React\.)?useEffect$/.test(node.expression.getText(file))) {
        const deps = node.arguments[1];
        if (!deps) clues.push({ kind: "effect", line: lineOf(node), deps: null });
        else if (ts.isArrayLiteralExpression(deps)) clues.push({ kind: "effect", line: lineOf(node), deps: deps.elements.map(text) });
      }
    }
    if (ts.isTryStatement(node)) {
      visit(node.tryBlock, inTry || node.catchClause !== undefined, nested);
      if (node.catchClause) visit(node.catchClause, inTry, nested);
      if (node.finallyBlock) visit(node.finallyBlock, inTry, nested);
      return;
    }
    // A try around a nested function doesn't catch what happens when that function runs later.
    ts.forEachChild(node, (child) => {
      const isFunction = ts.isFunctionLike(child);
      visit(child, inTry && !isFunction, nested || isFunction);
    });
  };
  ts.forEachChild(fn, (child) => visit(child, false, false));
  return clues.filter(worthAsking);
}

/** Skips long expressions, and lists that can't be empty: `[1, 2]` or a constant like CATEGORIES. */
function worthAsking(clue: Clue): boolean {
  if (!("text" in clue)) return true;
  if (clue.kind === "loop" && /^([A-Z][A-Z\d_]*$|\[|\()/.test(clue.text)) return false;
  return clue.text.length <= 90;
}

// ---------------------------------------------------------------- Python

const indentOf = (line: string) => line.length - line.trimStart().length;

/** Python marks blocks by indentation, so reading line by line is enough to find each function. */
function findPython(source: string): FoundFunction[] {
  const lines = source.split("\n");
  const found: FoundFunction[] = [];

  lines.forEach((line, i) => {
    const name = line.match(/^\s*(?:async\s+)?def\s+(\w+)\s*\(/)?.[1];
    if (!name) return;
    let body = i; // the last line of the "def ...:" part, which can span several lines
    while (body < lines.length - 1 && !/:\s*(#.*)?$/.test(lines[body])) body++;
    let end = body;
    for (let j = body + 1; j < lines.length; j++) {
      if (lines[j].trim() === "") continue;
      if (indentOf(lines[j]) <= indentOf(line)) break;
      end = j;
    }
    const signature = lines.slice(i, body + 1).join(" ");
    const inside = signature.slice(signature.indexOf("(") + 1, signature.lastIndexOf(")"));
    found.push({
      name,
      params: inside
        .split(/,(?![^[(]*[\])])/)
        .map((p) => p.split(/[:=]/)[0].trim())
        .filter((p) => p && p !== "self" && p !== "cls" && p !== "*" && p !== "/"),
      code: dedent(lines.slice(i, end + 1)),
      startLine: i + 1,
      endLine: end + 1,
      clues: pythonClues(lines.slice(body + 1, end + 1), body - i + 2),
    });
  });
  return found;
}

function pythonClues(body: string[], firstLine: number): Clue[] {
  const clues: Clue[] = [];
  let docstring = false;
  body.forEach((raw, i) => {
    const quotes = raw.match(/"""|'''/g)?.length ?? 0;
    const skip = docstring || quotes > 0;
    if (quotes % 2 === 1) docstring = !docstring;
    const code = raw.trim();
    if (skip || code.startsWith("#")) return;

    const line = firstLine + i;
    const condition = code.match(/^(?:if|elif)\s+(.+?):/)?.[1];
    if (condition) {
      const sameLevel = body.slice(i + 1).find((l) => l.trim() !== "" && indentOf(l) <= indentOf(raw));
      const hasElse = sameLevel !== undefined && indentOf(sameLevel) === indentOf(raw) && /^\s*(else|elif)\b/.test(sameLevel);
      clues.push({ kind: "condition", line, text: condition, form: hasElse ? "if-else" : "if" });
      const compare = condition.match(/^([\w.[\]()]+)\s*(>=|<=|>|<)\s*(\d+(?:\.\d+)?)$/);
      if (compare) {
        clues.push({ kind: "comparison", line, text: condition, left: compare[1], op: compare[2] as ">", right: compare[3] });
      }
    }
    const list = code.match(/^for\s+.+?\s+in\s+(.+?):/)?.[1];
    if (list && !list.startsWith("range(")) clues.push({ kind: "loop", line, text: list, method: "for" });
    const awaited = code.match(/\bawait\s+(.+)$/)?.[1];
    if (awaited) {
      const before = body.slice(0, i).reverse();
      let level = indentOf(raw);
      let caught = false;
      for (const l of before) {
        if (l.trim() === "" || indentOf(l) >= level) continue;
        level = indentOf(l);
        if (/^\s*try\s*:/.test(l)) caught = true;
      }
      clues.push({ kind: "await", line, text: awaited, caught });
    }
  });
  return clues.filter(worthAsking);
}

function dedent(lines: string[]): string {
  const indents = lines.filter((l) => l.trim() !== "").map(indentOf);
  const smallest = Math.min(...indents);
  return lines.map((l) => l.slice(smallest).trimEnd()).join("\n");
}
