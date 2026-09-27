import {
    pgTable,
    serial,
    integer,
    varchar,
    timestamp,
} from "drizzle-orm/pg-core";
import { users } from "../auth";
import { orgs } from "../orgs";

export const orgMembers = pgTable("org_members", {
    id: serial("id").primaryKey(),

    userId: integer("user_id")
        .notNull()
        .references(() => users.id, { onDelete: "cascade", onUpdate: "no action" }),

    orgId: integer("org_id")
        .notNull()
        .references(() => orgs.id, { onDelete: "cascade", onUpdate: "no action" }),

    role: varchar("role", {
        length: 255,
    }).notNull().default("member"),

    createdAt: timestamp("created_at")
        .defaultNow()
        .notNull(),

    updatedAt: timestamp("updated_at")
        .defaultNow()
        .notNull(),
});
