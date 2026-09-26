import {
    pgTable,
    serial,
    varchar,
    timestamp,
    boolean,
    integer,
} from "drizzle-orm/pg-core";
import { orgs } from "../orgs";

export const users = pgTable("users", {
    id: serial("id").primaryKey(),

    email: varchar("email", {
        length: 255,
    }).notNull().unique(),

    role: varchar("role", {
        length: 50,
    }).notNull().default("admin"),

    orgId: integer("org_id")
        .notNull()
        .references(() => orgs.id, { onDelete: "no action", onUpdate: "no action" }),

    passwordHash: varchar("password_hash", {
        length: 255,
    }),

    avatarUrl: varchar("avatar_url", {
        length: 500,
    }),

    authProvider: varchar("auth_provider", {
        length: 50,
    }).default("local").notNull(),

    googleId: varchar("google_id", {
        length: 255,
    }).unique(),

    outlookId: varchar("outlook_id", {
        length: 255,
    }).unique(),

    emailVerified: boolean("email_verified")
        .default(false)
        .notNull(),

    createdAt: timestamp("created_at")
        .defaultNow()
        .notNull(),

    updatedAt: timestamp("updated_at")
        .defaultNow()
        .notNull(),
});

export const magicTokens = pgTable("magic_tokens", {
    id: serial("id").primaryKey(),

    email: varchar("email", {
        length: 255,
    }).notNull(),

    token: varchar("token", {
        length: 255,
    }).notNull().unique(),

    expiresAt: timestamp("expires_at").notNull(),

    createdAt: timestamp("created_at")
        .defaultNow()
        .notNull(),
});
