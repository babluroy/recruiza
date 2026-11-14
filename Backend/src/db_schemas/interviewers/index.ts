import {
    pgTable,
    serial,
    varchar,
    text,
    timestamp,
    integer,
    boolean,
    jsonb,
    uniqueIndex,
} from "drizzle-orm/pg-core";
import { orgs } from "../orgs";
import { jobPosts } from "../job-posts";
import { users } from "../auth";

export type InterviewerAvailabilitySlot =
    | {
          startTime: string;
          endTime: string;
      }
    | {
          date: string;
          startTime: string;
          endTime: string;
      }
    | {
          dayOfWeek: number | string;
          startTime: string;
          endTime: string;
      }
    | {
          slot: string;
          durationMinutes?: number;
      };

export const interviewers = pgTable("interviewers", {
    id: serial("id").primaryKey(),

    orgId: integer("org_id").references(() => orgs.id, {
        onDelete: "cascade",
        onUpdate: "no action",
    }),

    userId: integer("user_id").references(() => users.id, {
        onDelete: "set null",
        onUpdate: "no action",
    }),

    name: varchar("name", { length: 255 }).notNull(),

    email: varchar("email", { length: 255 }).notNull().unique(),

    roles: jsonb("roles").$type<string[]>().notNull(),

    availability: jsonb("availability").$type<InterviewerAvailabilitySlot[] | null>(),

    googleAccessToken: text("google_access_token"),

    googleRefreshToken: text("google_refresh_token"),

    googleTokenExpiresAt: timestamp("google_token_expires_at"),

    outlookAccessToken: text("outlook_access_token"),

    outlookRefreshToken: text("outlook_refresh_token"),

    outlookTokenExpiresAt: timestamp("outlook_token_expires_at"),

    preferredCalendar: varchar("preferred_calendar", {
        length: 50,
        enum: ["google", "outlook", "both", "ics", "none"],
    }).default("both"),

    isActive: boolean("is_active").default(true).notNull(),

    createdAt: timestamp("created_at")
        .defaultNow()
        .notNull(),

    updatedAt: timestamp("updated_at")
        .defaultNow()
        .notNull(),
});

export const jobPostInterviewers = pgTable(
    "job_post_interviewers",
    {
        id: serial("id").primaryKey(),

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

        createdAt: timestamp("created_at")
            .defaultNow()
            .notNull(),

        updatedAt: timestamp("updated_at")
            .defaultNow()
            .notNull(),
    },
    (table) => [
        uniqueIndex("job_post_interviewers_job_interviewer_idx").on(
            table.jobPostId,
            table.interviewerId
        ),
    ]
);

