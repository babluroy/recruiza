ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "google_access_token" text;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "google_refresh_token" text;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "google_token_expires_at" timestamp;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "outlook_access_token" text;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "outlook_refresh_token" text;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "outlook_token_expires_at" timestamp;
--> statement-breakpoint
ALTER TABLE "interviewers" ADD COLUMN IF NOT EXISTS "user_id" integer REFERENCES "users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "interviewers" ADD COLUMN IF NOT EXISTS "google_access_token" text;
--> statement-breakpoint
ALTER TABLE "interviewers" ADD COLUMN IF NOT EXISTS "google_refresh_token" text;
--> statement-breakpoint
ALTER TABLE "interviewers" ADD COLUMN IF NOT EXISTS "google_token_expires_at" timestamp;
--> statement-breakpoint
ALTER TABLE "interviewers" ADD COLUMN IF NOT EXISTS "outlook_access_token" text;
--> statement-breakpoint
ALTER TABLE "interviewers" ADD COLUMN IF NOT EXISTS "outlook_refresh_token" text;
--> statement-breakpoint
ALTER TABLE "interviewers" ADD COLUMN IF NOT EXISTS "outlook_token_expires_at" timestamp;
--> statement-breakpoint
ALTER TABLE "interviewers" ADD COLUMN IF NOT EXISTS "preferred_calendar" varchar(50) DEFAULT 'both';
--> statement-breakpoint
ALTER TABLE "interviews" ADD COLUMN IF NOT EXISTS "meeting_link" text;
--> statement-breakpoint
ALTER TABLE "interviews" ADD COLUMN IF NOT EXISTS "calendar_provider" varchar(50) DEFAULT 'none' NOT NULL;
--> statement-breakpoint
ALTER TABLE "interviews" ADD COLUMN IF NOT EXISTS "google_event_id" varchar(255);
--> statement-breakpoint
ALTER TABLE "interviews" ADD COLUMN IF NOT EXISTS "google_calendar_link" text;
--> statement-breakpoint
ALTER TABLE "interviews" ADD COLUMN IF NOT EXISTS "outlook_event_id" varchar(255);
--> statement-breakpoint
ALTER TABLE "interviews" ADD COLUMN IF NOT EXISTS "outlook_calendar_link" text;
--> statement-breakpoint
ALTER TABLE "interviews" ADD COLUMN IF NOT EXISTS "calendar_ics_uid" varchar(255);
--> statement-breakpoint
ALTER TABLE "interviews" ADD COLUMN IF NOT EXISTS "calendar_sync_status" varchar(50) DEFAULT 'none' NOT NULL;
--> statement-breakpoint
ALTER TABLE "application_interview_rounds" ADD COLUMN IF NOT EXISTS "meeting_link" text;
--> statement-breakpoint
ALTER TABLE "application_interview_rounds" ADD COLUMN IF NOT EXISTS "google_event_id" varchar(255);
--> statement-breakpoint
ALTER TABLE "application_interview_rounds" ADD COLUMN IF NOT EXISTS "outlook_event_id" varchar(255);

