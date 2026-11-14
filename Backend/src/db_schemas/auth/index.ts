import {
    pgTable,
    serial,
    varchar,
    text,
    timestamp,
    boolean,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
    id: serial("id").primaryKey(),

    email: varchar("email", {
        length: 255,
    }).notNull().unique(),

    passwordHash: varchar("password_hash", {
        length: 255,
    }),

    avatarUrl: varchar("avatar_url", {
        length: 500,
    }),

    authProvider: varchar("auth_provider", {
        length: 255,
    }).notNull(),

    googleId: varchar("google_id", {
        length: 255,
    }),

    outlookId: varchar("outlook_id", {
        length: 255,
    }),

    emailVerified: boolean("email_verified")
        .default(false)
        .notNull(),

    googleAccessToken: text("google_access_token"),

    googleRefreshToken: text("google_refresh_token"),

    googleTokenExpiresAt: timestamp("google_token_expires_at"),

    outlookAccessToken: text("outlook_access_token"),

    outlookRefreshToken: text("outlook_refresh_token"),

    outlookTokenExpiresAt: timestamp("outlook_token_expires_at"),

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
