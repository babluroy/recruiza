CREATE TABLE "job_interview_rounds" (
	"id" serial PRIMARY KEY NOT NULL,
	"job_post_id" integer NOT NULL,
	"round_number" integer NOT NULL,
	"name" varchar(255) NOT NULL,
	"type" varchar(100) DEFAULT 'technical',
	"description" text,
	"duration_minutes" integer DEFAULT 45,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "job_round_interviewers" (
	"id" serial PRIMARY KEY NOT NULL,
	"round_id" integer NOT NULL,
	"interviewer_id" integer NOT NULL,
	"role" varchar(100) DEFAULT 'primary',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "job_posts" ALTER COLUMN "employment_type" SET DEFAULT 'Full Time';--> statement-breakpoint
ALTER TABLE "job_posts" ALTER COLUMN "status" SET DEFAULT 'draft';--> statement-breakpoint
ALTER TABLE "job_posts" ADD COLUMN "salary" varchar(255);--> statement-breakpoint
ALTER TABLE "job_posts" ADD COLUMN "interview_rounds" integer DEFAULT 3;--> statement-breakpoint
ALTER TABLE "job_posts" ADD COLUMN "hide_salary" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "job_interview_rounds" ADD CONSTRAINT "job_interview_rounds_job_post_id_job_posts_id_fk" FOREIGN KEY ("job_post_id") REFERENCES "public"."job_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_round_interviewers" ADD CONSTRAINT "job_round_interviewers_round_id_job_interview_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."job_interview_rounds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_round_interviewers" ADD CONSTRAINT "job_round_interviewers_interviewer_id_users_id_fk" FOREIGN KEY ("interviewer_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_posts" DROP COLUMN "salary_range";