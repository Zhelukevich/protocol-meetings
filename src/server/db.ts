import { neon } from "@neondatabase/serverless";

export function databaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

export function database() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Database is unavailable");
  return neon(url, { fetchOptions: { signal: AbortSignal.timeout(5000) } });
}
