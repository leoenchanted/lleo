export function analyticsDatabaseUrl() {
  if (process.env.ANALYTICS_DATABASE_URL) return process.env.ANALYTICS_DATABASE_URL;
  if (process.env.SUPABASE_PROJECT_REF && process.env.VERCEL_ENV !== 'preview') {
    return process.env.POSTGRES_URL;
  }
}
