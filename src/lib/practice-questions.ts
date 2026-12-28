import type { Clue, FoundFunction } from "./find-functions";

export const TOPICS = ["Boundaries", "Conditions", "Lists and loops", "Async and errors", "Effects", "Purpose"] as const;
export type Topic = (typeof TOPICS)[number];

export type NewQuestion = {
  functionName: string;
  code: string;
  startLine: number;
  focusLine: number | null;
  topic: Topic;
  prompt: string;
  expectedAnswer: string;
};

/**
 * Writes questions from what we can see in the code, with no AI.
 * Every model answer here must be true for any code, so they describe rules and not guesses.
 */
export function practiceQuestions(functions: FoundFunction[], count: number): NewQuestion[] {
  const pools = functions.map((fn) => questionsFor(fn));
  const picked: NewQuestion[] = [];
  const timesUsed = (topic: Topic) => picked.filter((q) => q.topic === topic).length;

  // Take one question per function in turn, each time choosing the topic we've asked about least.
  while (picked.length < count && pools.some((pool) => pool.length > 0)) {
    for (const pool of pools) {
      if (pool.length === 0 || picked.length === count) continue;
      const best = pool.reduce((a, b) => (timesUsed(b.topic) < timesUsed(a.topic) ? b : a));
      pool.splice(pool.indexOf(best), 1);
      picked.push(best);
    }
  }
  return picked;
}

function questionsFor(fn: FoundFunction): NewQuestion[] {
  const base = { functionName: fn.name, code: fn.code, startLine: fn.startLine };
  const seen = new Set<string>();
  const questions: NewQuestion[] = [];
  for (const clue of fn.clues) {
    const question = { ...base, focusLine: clue.line, ...ask(fn.name, clue) };
    if (!seen.has(question.prompt)) questions.push(question);
    seen.add(question.prompt);
  }
  const inputs = fn.params.length > 0 ? `It takes ${fn.params.map((p) => `\`${p}\``).join(", ")}.` : "It takes no inputs.";
  questions.push({
    ...base,
    focusLine: null,
    topic: "Purpose",
    prompt: `In two sentences, what does \`${fn.name}\` need, and what does it give back or change?`,
    expectedAnswer: `${inputs} A full answer says what each input is for, what is returned on each path, and anything it changes outside itself, such as state, storage or the screen.`,
  });
  return questions;
}

function ask(name: string, clue: Clue): Pick<NewQuestion, "topic" | "prompt" | "expectedAnswer"> {
  switch (clue.kind) {
    case "comparison": {
      const { left, op, right, text } = clue;
      const rule = {
        ">=": `true at exactly ${right} and above, and false below it`,
        ">": `true only above ${right}, so it is false at exactly ${right}`,
        "<=": `true at exactly ${right} and below, and false above it`,
        "<": `true only below ${right}, so it is false at exactly ${right}`,
      }[op];
      return {
        topic: "Boundaries",
        prompt: `In \`${name}\`, what happens when \`${left}\` is just below ${right}, exactly ${right}, and just above it?`,
        expectedAnswer: `\`${text}\` is ${rule}. A full answer follows the code for all three values and says whether exactly ${right} lands on the side you want.`,
      };
    }
    case "condition": {
      const otherwise = {
        "if-else": "the code moves on to the else part",
        if: "the lines inside this if are skipped and the code carries on after it",
        ternary: "the value after the : is used",
      }[clue.form];
      return {
        topic: "Conditions",
        prompt: `In \`${name}\`, give a real situation where \`${clue.text}\` is false. What happens then?`,
        expectedAnswer: `When \`${clue.text}\` is false, ${otherwise}. A full answer names a real value that makes it false and says what the user would see or get.`,
      };
    }
    case "loop": {
      const result: Record<string, string> = {
        for: "The loop body never runs, so anything set up before the loop keeps its starting value.",
        map: "`map` gives back an empty list.",
        filter: "`filter` gives back an empty list.",
        reduce: "`reduce` gives back its starting value, the second argument.",
        "reduce-without-start": "`reduce` throws a TypeError, because it has no starting value to give back.",
        forEach: "`forEach` never calls its function, so nothing happens.",
        find: "`find` gives back undefined.",
        some: "`some` gives back false.",
        every: "`every` gives back true, which surprises many people.",
      };
      return {
        topic: "Lists and loops",
        prompt: `In \`${name}\`, what happens at this line if \`${clue.text}\` is an empty list?`,
        expectedAnswer: `${result[clue.method]} A full answer also says what the rest of \`${name}\` does with that.`,
      };
    }
    case "await":
      return {
        topic: "Async and errors",
        prompt: `In \`${name}\`, what happens if \`${clue.text}\` fails?`,
        expectedAnswer: clue.caught
          ? "It is inside a try, so the code jumps straight to the catch part and skips the rest of the try. A full answer says what the catch does and what the user sees."
          : `Nothing around it in \`${name}\` catches the error, so \`${name}\` stops there and the error goes to whoever called it. A full answer says who that is and what the user sees.`,
      };
    case "effect":
      return {
        topic: "Effects",
        prompt: `When does this effect in \`${name}\` run, and what makes it run again?`,
        expectedAnswer:
          clue.deps === null
            ? "It has no dependency list, so it runs after every render."
            : clue.deps.length === 0
              ? "Its dependency list is empty, so it runs once after the component first appears. In development, React's Strict Mode runs it twice on purpose."
              : `It runs after the first render, and again after any render where ${clue.deps.map((d) => `\`${d}\``).join(" or ")} changed. If it returns a cleanup function, that runs before each repeat.`,
      };
  }
}
