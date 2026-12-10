import { createHash } from 'node:crypto';
import pg from 'pg';
import { analyticsDatabaseOptions, analyticsDatabaseUrl } from './config.js';

const zone = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', dateStyle: 'short' });
const admitEvent = `admission AS MATERIALIZED (
  SELECT gallery_analytics.try_write() AS allowed
), event AS (
  INSERT INTO gallery_analytics.gallery_analytics_events (id)
  SELECT $1::uuid FROM admission WHERE allowed
  ON CONFLICT DO NOTHING RETURNING 1
)`;
let pool;

export function analyticsConfigured() {
  return Boolean(analyticsDatabaseUrl());
}

export function recordsVisits() {
  return process.env.VERCEL_ENV
    ? process.env.VERCEL_ENV === 'production'
    : process.env.ANALYTICS_RECORD_VISITS === '1';
}

function database() {
  if (pool) return pool;
  pool = new pg.Pool({
    ...analyticsDatabaseOptions(),
    max: 2,
    idleTimeoutMillis: 5000,
    connectionTimeoutMillis: 5000,
    allowExitOnIdle: true,
    query_timeout: 5000,
  });
  pool.on('error', (error) => console.error('Analytics pool error', error.code));
  return pool;
}

export async function recordPageView(eventId, visitorId) {
  const day = zone.format(new Date());
  const visitor = createHash('sha256').update(day).update(visitorId).digest('hex');
  const { rows: [{ allowed }] } = await database().query(
    `WITH ${admitEvent}, newcomer AS (
      INSERT INTO gallery_analytics.gallery_daily_visitors (day, visitor)
      SELECT $2::date, $3 FROM event
      ON CONFLICT DO NOTHING RETURNING 1
    ), tally AS (
      INSERT INTO gallery_analytics.gallery_daily_stats AS stats (day, views, visitors)
      SELECT $2::date, 1, (SELECT COUNT(*) FROM newcomer) FROM event
      ON CONFLICT (day) DO UPDATE SET
        views = stats.views + EXCLUDED.views,
        visitors = stats.visitors + EXCLUDED.visitors
    ) SELECT allowed FROM admission`,
    [eventId, day, visitor]
  );
  return allowed;
}

export async function recordPhotoOpen(eventId, photoId) {
  const { rows: [{ allowed }] } = await database().query(
    `WITH ${admitEvent}, tally AS (
      INSERT INTO gallery_analytics.gallery_photo_stats AS stats (photo_id, opens)
      SELECT $2, 1 FROM event
      ON CONFLICT (photo_id) DO UPDATE SET opens = stats.opens + EXCLUDED.opens
    ) SELECT allowed FROM admission`,
    [eventId, photoId]
  );
  return allowed;
}

export async function getGalleryStats() {
  const { rows: [totals] } = await database().query(
    `SELECT COALESCE(MAX(visitors) FILTER (WHERE day = $1), 0) AS "todayVisitors",
      COALESCE(MAX(views) FILTER (WHERE day = $1), 0) AS "todayViews",
      COALESCE(SUM(views), 0) AS "totalViews"
    FROM gallery_analytics.gallery_daily_stats`,
    [zone.format(new Date())]
  );
  return Object.fromEntries(Object.entries(totals).map(([key, value]) => [key, Number(value)]));
}

export async function getPhotoOpenCounts(photoIds) {
  const { rows } = await database().query(
    'SELECT photo_id, opens FROM gallery_analytics.gallery_photo_stats WHERE photo_id = ANY($1::text[])',
    [photoIds]
  );
  return new Map(rows.map(({ photo_id, opens }) => [photo_id, Number(opens)]));
}
