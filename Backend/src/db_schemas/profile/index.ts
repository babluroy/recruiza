import {
    pgTable,
    serial,
    varchar,
    integer,
} from "drizzle-orm/pg-core";
import { users } from "../auth";

export const profiles = pgTable("profiles", {
    id: serial("id").primaryKey(),

    name: varchar("name", {
        length: 255,
    }).notNull(),

    userId: integer("user_id")
        .notNull()
        .unique()
        .references(() => users.id, { onDelete: "cascade" }),

    phone: varchar("phone", {
        length: 255,
    }),
});
