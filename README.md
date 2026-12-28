# CodeViva

Get quizzed on your own code. Paste a public GitHub repo, pick a file, answer five questions about its real functions, and see which topics to revise.

Works with JavaScript, TypeScript and Python.

## Run it

    npm install
    npm run dev

Open http://localhost:3000. The database is PGlite (PostgreSQL running inside the app), saved in `.data/`, so there is nothing else to install.

## Turn on AI marking (optional)

Without a key, CodeViva writes questions from the structure of the code and you mark yourself against a model answer. With a Gemini key, Gemini writes the questions and marks your answers. If Gemini fails, the app falls back to the first way.

1. Copy `.env.example` to `.env.local`.
2. Get a key from https://aistudio.google.com/apikey and paste it after `GEMINI_API_KEY=`.
3. Restart the app.

The functions being asked about, and your answers, are then sent to Google.

## Commands

| Command | What it does |
|---|---|
| `npm test` | Runs the tests |
| `npm run typecheck` | Checks the types |
| `npm run lint` | Checks for common mistakes |
| `npm run build` then `npm start` | Runs the finished version |
| `npm run db:generate` | Makes a migration after you edit `src/db/schema.ts` |

## Before putting it online

This version is for one person on one computer. A public version needs login (everyone would share the same quizzes now), a hosted PostgreSQL, and a limit on how often each person can use Gemini.

To learn how it works, read [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md).
