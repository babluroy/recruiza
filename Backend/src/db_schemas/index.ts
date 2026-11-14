import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as authSchema from "./auth";
import * as jobPostsSchema from "./job-posts";
import * as jobApplicationsSchema from "./job-applications";
import * as orgsSchema from "./orgs";
import * as orgMembersSchema from "./org-members";
import * as profileSchema from "./profile";
import * as interviewersSchema from "./interviewers";
import * as interviewsSchema from "./interviews";

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

export const db = drizzle({
    client: pool,
    schema: {
        ...authSchema,
        ...orgsSchema,
        ...orgMembersSchema,
        ...profileSchema,
        ...jobPostsSchema,
        ...interviewersSchema,
        ...jobApplicationsSchema,
        ...interviewsSchema,
    },
});

export * from "./auth";
export * from "./job-posts";
export * from "./interviewers";
export * from "./job-applications";
export * from "./interviews";
export * from "./orgs";
export * from "./org-members";
export * from "./profile";