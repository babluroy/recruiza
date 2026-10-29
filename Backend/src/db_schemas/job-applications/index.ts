import {
    pgTable,
    serial,
    text,
    varchar,
    timestamp,
    integer,
} from "drizzle-orm/pg-core";
import { jobPosts, jobInterviewRounds } from "../job-posts";

export const jobApplications = pgTable("job_applications", {
    id: serial("id").primaryKey(),

    jobPostId: integer("job_post_id")
        .notNull()
        .references(() => jobPosts.id, {
            onDelete: "cascade",
            onUpdate: "no action",
        }),

    name: varchar("name", { length: 255 }).notNull(),

    email: varchar("email", { length: 255 }).notNull(),

    phone: varchar("phone", { length: 30 }),

    resumeUrl: text("resume_url").notNull(),

    currentCity: varchar("current_city", { length: 255 }),

    currentSalary: varchar("current_salary", { length: 255 }),

    expectedSalary: varchar("expected_salary", { length: 255 }),

    experienceYears: varchar("experience_years", { length: 50 }),

    portfolioUrl: text("portfolio_url"),

    linkedinUrl: text("linkedin_url"),

    status: varchar("status", {
        length: 50,
        enum: ["applied", "screening", "in_review", "interviewing", "offered", "hired", "rejected", "ai_rejected", "ai_in_progress", "manual_review_needed", "ai_accepted"],
    })
        .default("applied")
        .notNull(),

    currentRoundNumber: integer("current_round_number").default(1),

    rejectedAtRound: integer("rejected_at_round"),

    aiMatchScore: integer("ai_match_score"),

    aiScreeningSummary: text("ai_screening_summary"),

    createdAt: timestamp("created_at")
        .defaultNow()
        .notNull(),

    updatedAt: timestamp("updated_at")
        .defaultNow()
        .notNull(),
});

export const applicationInterviewRounds = pgTable("application_interview_rounds", {
    id: serial("id").primaryKey(),

    applicationId: integer("application_id")
        .notNull()
        .references(() => jobApplications.id, {
            onDelete: "cascade",
            onUpdate: "no action",
        }),

    roundId: integer("round_id")
        .notNull()
        .references(() => jobInterviewRounds.id, {
            onDelete: "cascade",
            onUpdate: "no action",
        }),

    roundNumber: integer("round_number").notNull(),

    status: varchar("status", {
        length: 50,
        enum: ["pending", "scheduled", "in_progress", "completed", "cancelled"],
    })
        .default("pending")
        .notNull(),

    result: varchar("result", {
        length: 50,
        enum: ["pending", "passed", "failed", "rejected", "skipped"],
    })
        .default("pending")
        .notNull(),

    score: varchar("score", {
        length: 20,
        enum: ["Poor", "Average", "Good", "Excellent"],
    }),

    scheduledAt: timestamp("scheduled_at"),

    completedAt: timestamp("completed_at"),

    feedback: text("feedback"),

    createdAt: timestamp("created_at")
        .defaultNow()
        .notNull(),

    updatedAt: timestamp("updated_at")
        .defaultNow()
        .notNull(),
});
