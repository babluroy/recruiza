import {
    pgTable,
    serial,
    text,
    varchar,
    timestamp,
    integer,
    boolean,
} from "drizzle-orm/pg-core";
import { jobPosts } from "../job-posts";
import { interviewers } from "../interviewers";
import { jobApplications, applicationInterviewRounds } from "../job-applications";

export const interviews = pgTable("interviews", {
    id: serial("id").primaryKey(),

    applicationId: integer("application_id")
        .notNull()
        .references(() => jobApplications.id, {
            onDelete: "cascade",
            onUpdate: "no action",
        }),

    applicationRoundId: integer("application_round_id").references(
        () => applicationInterviewRounds.id,
        {
            onDelete: "set null",
            onUpdate: "no action",
        }
    ),

    jobPostId: integer("job_post_id")
        .notNull()
        .references(() => jobPosts.id, {
            onDelete: "cascade",
            onUpdate: "no action",
        }),

    interviewerId: integer("interviewer_id")
        .notNull()
        .references(() => interviewers.id, {
            onDelete: "cascade",
            onUpdate: "no action",
        }),

    roundNumber: integer("round_number").notNull(),

    scheduledAt: timestamp("scheduled_at").notNull(),

    durationMinutes: integer("duration_minutes").default(60).notNull(),

    meetingLink: text("meeting_link"),

    calendarProvider: varchar("calendar_provider", {
        length: 50,
        enum: ["google", "outlook", "both", "ics", "none"],
    })
        .default("none")
        .notNull(),

    googleEventId: varchar("google_event_id", { length: 255 }),

    googleCalendarLink: text("google_calendar_link"),

    outlookEventId: varchar("outlook_event_id", { length: 255 }),

    outlookCalendarLink: text("outlook_calendar_link"),

    calendarIcsUid: varchar("calendar_ics_uid", { length: 255 }),

    calendarSyncStatus: varchar("calendar_sync_status", {
        length: 50,
        enum: ["synced", "failed", "pending", "none"],
    })
        .default("none")
        .notNull(),

    status: varchar("status", {
        length: 50,
        enum: ["pending", "scheduled", "confirmed", "in_progress", "completed", "cancelled"],
    })
        .default("scheduled")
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

    feedback: text("feedback"),

    completedAt: timestamp("completed_at"),

    feedbackSubmittedBy: varchar("feedback_submitted_by", { length: 255 }),

    candidateNotified: boolean("candidate_notified").default(false).notNull(),

    interviewerNotified: boolean("interviewer_notified").default(false).notNull(),

    notes: text("notes"),

    createdAt: timestamp("created_at")
        .defaultNow()
        .notNull(),

    updatedAt: timestamp("updated_at")
        .defaultNow()
        .notNull(),
});

