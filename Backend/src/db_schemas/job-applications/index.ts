import {
    pgTable,
    serial,
} from "drizzle-orm/pg-core";

export const jobApplications = pgTable("job_applications", {
    id: serial("id").primaryKey(),
});
