import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as authSchema from "../db_schemas/auth";
import * as jobPostsSchema from "../db_schemas/job-posts";
import * as jobApplicationsSchema from "../db_schemas/job-applications";
import * as orgsSchema from "../db_schemas/orgs";
import * as orgMembersSchema from "../db_schemas/org-members";
import * as profileSchema from "../db_schemas/profile";
import * as interviewersSchema from "../db_schemas/interviewers";
import * as interviewsSchema from "../db_schemas/interviews";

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
