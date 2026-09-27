import {
    pgTable,
    serial,
    text,
    varchar,
    timestamp,
    integer,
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

    noticePeriod: varchar("notice_period", {
        length: 255,
    }),

    salaryRange: varchar("salary_range", {
        length: 255,
    }),

    location: varchar("location", {
        length: 255,
    }),

    employmentType: varchar("employment_type", {
        length: 255,
    }),

    status: varchar("status", {
        length: 255,
    }),

    applicationDeadline: timestamp("application_deadline"),

    publishedAt: timestamp("published_at"),

    closedAt: timestamp("closed_at"),

    createdAt: timestamp("created_at")
        .defaultNow()
        .notNull(),

    updatedAt: timestamp("updated_at")
        .defaultNow()
        .notNull(),
});
