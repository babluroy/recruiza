ALTER TABLE "job_applications" ADD COLUMN IF NOT EXISTS "final_decision_notes" text;
--> statement-breakpoint
ALTER TABLE "job_applications" ADD COLUMN IF NOT EXISTS "decided_by" varchar(255);
--> statement-breakpoint
ALTER TABLE "job_applications" ADD COLUMN IF NOT EXISTS "decided_at" timestamp;

