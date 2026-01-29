export default {
  dialect: "postgresql",
  schema: "./src/utils/schema.jsx",
  out: "./drizzle",
  dbCredentials: {
    url: "postgresql://neondb_owner:npg_iMBu9lSJd0Ha@ep-purple-truth-adunpm8r-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require",
    connectionString:
      "postgresql://neondb_owner:npg_iMBu9lSJd0Ha@ep-purple-truth-adunpm8r-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require",
  },
};
