import {
    pgTable,
    serial,
    text,
    varchar,
    timestamp,
    integer,
    boolean,
} from "drizzle-orm/pg-core";
import { users } from "../auth";
import { orgs } from "../orgs";

export const jobPosts = pgTable("job_posts", {
    id: serial("id").primaryKey(),

    userId: integer("user_id").references(() => users.id, {
        onDelete: "cascade",
        onUpdate: "no action",
    }),

    orgId: integer("org_id").notNull().references(() => orgs.id, {
        onDelete: "cascade",
        onUpdate: "no action",
    }),

    title: text("title").notNull(),

    description: text("description").notNull(),

    skills: text("skills"),

    minExperienceYears: integer("min_experience_years").default(0),

    noticePeriod: varchar("notice_period", {
        length: 255,
    }),

    salary: varchar("salary", {
        length: 255,
    }),

    location: varchar("location", {
        length: 255,
    }),

    employmentType: varchar("employment_type", {
        length: 255,
        enum: ["Full Time", "Part Time", "Contract", "Temporary", "Internship", "Other"]
    }).default("Full Time"),

    status: varchar("status", {
        length: 255,
        enum: ["draft", "published", "closed"]
    }).default("draft"),

    interviewRounds: integer("interview_rounds").default(3),

    hideSalary: boolean("hide_salary").default(false),

    applicationDeadline: timestamp("application_deadline"),

    maxApplications: integer("max_applications"),

    applicationLimitResetAt: timestamp("application_limit_reset_at"),

    publishedAt: timestamp("published_at"),

    closedAt: timestamp("closed_at"),

    createdAt: timestamp("created_at")
        .defaultNow()
        .notNull(),

    updatedAt: timestamp("updated_at")
        .defaultNow()
        .notNull(),
});

export const jobInterviewRounds = pgTable("job_interview_rounds", {
    id: serial("id").primaryKey(),

    jobPostId: integer("job_post_id")
        .notNull()
        .references(() => jobPosts.id, {
            onDelete: "cascade",
            onUpdate: "no action",
        }),

    roundNumber: integer("round_number").notNull(),

    name: varchar("name", { length: 255 }).notNull(),

    title: varchar("title", {
        length: 100,
    }).default("technical"),

    description: text("description"),

    durationMinutes: integer("duration_minutes").default(45),

    createdAt: timestamp("created_at")
        .defaultNow()
        .notNull(),

    updatedAt: timestamp("updated_at")
        .defaultNow()
        .notNull(),
});

export const jobRoundInterviewers = pgTable("job_round_interviewers", {
    id: serial("id").primaryKey(),

    roundId: integer("round_id")
        .notNull()
        .references(() => jobInterviewRounds.id, {
            onDelete: "cascade",
            onUpdate: "no action",
        }),

    interviewerEmail: varchar("interviewer_email", { length: 255 }).notNull(),

    createdAt: timestamp("created_at")
        .defaultNow()
        .notNull(),

    updatedAt: timestamp("updated_at")
        .defaultNow()
        .notNull(),
});
