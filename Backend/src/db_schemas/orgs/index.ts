import {
    pgTable,
    serial,
    varchar,
    integer,
} from "drizzle-orm/pg-core";

export const orgs = pgTable("orgs", {
    id: serial("id").primaryKey(),

    companyName: varchar("company_name", {
        length: 255,
    }).notNull(),

    phone: integer("phone"),

    plan: varchar("plan", {
        length: 255,
    }).default("free"),
});
