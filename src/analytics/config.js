export function analyticsDatabaseUrl() {
  if (process.env.ANALYTICS_DATABASE_URL) return process.env.ANALYTICS_DATABASE_URL;
  if (process.env.SUPABASE_PROJECT_REF && process.env.VERCEL_ENV !== 'preview') {
    return process.env.POSTGRES_URL;
  }
}
import { supabaseCA } from './supabase-ca.js';


export function analyticsDatabaseOptions() {
  const connectionString = analyticsDatabaseUrl();
  const url = new URL(connectionString);
  if (!/^db\.[a-z\d]+\.supabase\.co$|\.pooler\.supabase\.com$/.test(url.hostname)) {
    return { connectionString };
  }

  // pg parses URI SSL parameters after the explicit options, so remove them first.
  for (const key of ['ssl', 'sslmode', 'sslrootcert', 'sslcert', 'sslkey', 'sslnegotiation', 'uselibpqcompat']) {
    url.searchParams.delete(key);
  }
  return { connectionString: url.toString(), ssl: { ca: supabaseCA, rejectUnauthorized: true } };
}
