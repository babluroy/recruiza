import {
    pgTable,
    serial,
    varchar,
    timestamp,
} from "drizzle-orm/pg-core";

export const orgs = pgTable("orgs", {
    id: serial("id").primaryKey(),

    companyName: varchar("company_name", {
        length: 255,
    }).notNull(),

    phone: varchar("phone", {
        length: 255,
    }),

    plan: varchar("plan", {
        length: 255,
    }).default("enterprise"),

    createdAt: timestamp("created_at")
        .defaultNow()
        .notNull(),

    updatedAt: timestamp("updated_at")
        .defaultNow()
        .notNull(),
});
