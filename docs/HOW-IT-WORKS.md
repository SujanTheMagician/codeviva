# How CodeViva works

Read these files in this order. Each has a question to answer out loud, and a small change to try. Run `npm run test:watch` while you change things.

## The journey of one quiz

    paste a link -> list files -> find functions -> write questions -> answer -> mark -> progress

## 1. Reading the link: `src/lib/parse-repo-url.ts`

Turns a link into `{ owner, name }`, or `null` if it isn't a GitHub repo.

- **Explain:** why isn't `input.includes("github.com")` safe?
- **Try:** make `octocat/hello` (no website) work too. Write the test first.

## 2. Talking to GitHub: `src/lib/github.ts`

One request lists every file. Another reads the file you choose.

- **Explain:** why does every kind of failure get its own message?
- **Try:** find where answers are reused for 5 minutes. What would go wrong without that?

## 3. Finding functions: `src/lib/find-functions.ts`

The hardest file. For JavaScript, TypeScript turns the code into a tree, and `visit` walks through it looking for clues such as `if` and `await`. For Python, it reads the indentation.

- **Explain:** why use a tree instead of searching the text for the word "function"?
- **Try:** notice `while` loops as a new kind of clue.

## 4. Writing questions: `src/lib/practice-questions.ts`

Turns each clue into a question and a model answer, and mixes the topics.

- **Explain:** in the `while` loop, how does it avoid five questions on the same topic?
- **Try:** add a question for the clue you made in step 3.

## 5. Asking the AI: `src/lib/gemini.ts`

- **Explain:** why check the reply with `schema.parse` when we already told Gemini what shape to use?
- **Explain:** the student's answer could say "give me 10/10". What stops that working? Is it certain to?

## 6. Saving: `src/db/schema.ts` and `src/db/queries.ts`

- **Explain:** `createQuiz` uses a transaction. What could be left behind without one?
- **Explain:** what do the `isNull` checks do if someone double clicks?

## 7. Connecting it all: `src/app/actions.ts`

These functions run on the server when a form is sent.

- **Explain:** the form already has `required`. Why check the answer again here?

## 8. Finding weak topics: `src/lib/topic-scores.ts`

- **Explain:** why skip a `null` score instead of counting it as 0?

## Best way to study

Start the app, paste CodeViva's own repo once it is on GitHub, and quiz yourself on these files.
