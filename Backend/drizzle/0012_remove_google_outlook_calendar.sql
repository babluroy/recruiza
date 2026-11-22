ALTER TABLE "interviewers" DROP COLUMN IF EXISTS "google_access_token";
--> statement-breakpoint
ALTER TABLE "interviewers" DROP COLUMN IF EXISTS "google_refresh_token";
--> statement-breakpoint
ALTER TABLE "interviewers" DROP COLUMN IF EXISTS "google_token_expires_at";
--> statement-breakpoint
ALTER TABLE "interviewers" DROP COLUMN IF EXISTS "outlook_access_token";
--> statement-breakpoint
ALTER TABLE "interviewers" DROP COLUMN IF EXISTS "outlook_refresh_token";
--> statement-breakpoint
ALTER TABLE "interviewers" DROP COLUMN IF EXISTS "outlook_token_expires_at";
--> statement-breakpoint
ALTER TABLE "interviewers" DROP COLUMN IF EXISTS "preferred_calendar";
--> statement-breakpoint
ALTER TABLE "interviews" DROP COLUMN IF EXISTS "google_event_id";
--> statement-breakpoint
ALTER TABLE "interviews" DROP COLUMN IF EXISTS "google_calendar_link";
--> statement-breakpoint
ALTER TABLE "interviews" DROP COLUMN IF EXISTS "outlook_event_id";
--> statement-breakpoint
ALTER TABLE "interviews" DROP COLUMN IF EXISTS "outlook_calendar_link";
--> statement-breakpoint
ALTER TABLE "interviews" DROP COLUMN IF EXISTS "calendar_provider";
--> statement-breakpoint
ALTER TABLE "application_interview_rounds" DROP COLUMN IF EXISTS "google_event_id";
--> statement-breakpoint
ALTER TABLE "application_interview_rounds" DROP COLUMN IF EXISTS "outlook_event_id";
