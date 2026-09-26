import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as authSchema from "./auth";
import * as jobPostsSchema from "./job-posts";
import * as orgsSchema from "./orgs";
import * as profileSchema from "./profile";

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

export const db = drizzle({
    client: pool,
    schema: { ...authSchema, ...orgsSchema, ...profileSchema, ...jobPostsSchema },
});

export * from "./auth";
export * from "./job-posts";
export * from "./orgs";
export * from "./profile";