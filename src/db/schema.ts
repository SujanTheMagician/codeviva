import { index, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

// One quiz is about one file in one public GitHub repo.
export const quizzes = pgTable("quizzes", {
  id: serial("id").primaryKey(),
  repoOwner: text("repo_owner").notNull(),
  repoName: text("repo_name").notNull(),
  filePath: text("file_path").notNull(),
  writtenBy: text("written_by", { enum: ["gemini", "builtin"] }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const questions = pgTable(
  "questions",
  {
    id: serial("id").primaryKey(),
    quizId: integer("quiz_id")
      .notNull()
      .references(() => quizzes.id, { onDelete: "cascade" }),
    // The code is copied here so old quizzes still make sense after the repo changes.
    functionName: text("function_name").notNull(),
    code: text("code").notNull(),
    startLine: integer("start_line").notNull(),
    focusLine: integer("focus_line"), // which line of `code` to highlight
    topic: text("topic").notNull(),
    prompt: text("prompt").notNull(),
    expectedAnswer: text("expected_answer").notNull(),
    // These stay empty until the student answers.
    studentAnswer: text("student_answer"),
    score: integer("score"), // 0 to 10
    feedback: text("feedback"), // only when Gemini marked it
  },
  (table) => [index("questions_quiz_id_idx").on(table.quizId)],
);

export type Quiz = typeof quizzes.$inferSelect;
export type Question = typeof questions.$inferSelect;
