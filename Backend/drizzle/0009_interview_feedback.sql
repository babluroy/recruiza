ALTER TABLE "interviews" ADD COLUMN IF NOT EXISTS "result" varchar(50) DEFAULT 'pending' NOT NULL;
--> statement-breakpoint
ALTER TABLE "interviews" ADD COLUMN IF NOT EXISTS "score" varchar(20);
--> statement-breakpoint
ALTER TABLE "interviews" ADD COLUMN IF NOT EXISTS "feedback" text;
--> statement-breakpoint
ALTER TABLE "interviews" ADD COLUMN IF NOT EXISTS "completed_at" timestamp;
--> statement-breakpoint
ALTER TABLE "interviews" ADD COLUMN IF NOT EXISTS "feedback_submitted_by" varchar(255);

