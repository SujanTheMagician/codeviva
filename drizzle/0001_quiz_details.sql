ALTER TABLE "questions" ADD COLUMN "function_name" text NOT NULL;--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "code" text NOT NULL;--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "start_line" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "focus_line" integer;--> statement-breakpoint
ALTER TABLE "quizzes" ADD COLUMN "written_by" text NOT NULL;