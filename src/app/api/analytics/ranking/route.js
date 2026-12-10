import { timingSafeEqual } from 'node:crypto';
import { analyticsConfigured, getPhotoOpenCounts } from '@/analytics/store';
import catalog from '@/data/photos.json';

export const dynamic = 'force-dynamic';

const cache = { 'Cache-Control': 'no-store' };
const photoIds = catalog.photos.map(({ id }) => id);

function authorized(header) {
  const token = process.env.ANALYTICS_RANKING_TOKEN;
  if (!token || !header?.startsWith('Bearer ')) return false;
  const supplied = Buffer.from(header.slice(7));
  const expected = Buffer.from(token);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export async function GET(request) {
  if (!authorized(request.headers.get('authorization'))) {
    return new Response(null, { status: 401, headers: cache });
  }
  if (!analyticsConfigured()) return new Response(null, { status: 503, headers: cache });
  try {
    return Response.json(Object.fromEntries(await getPhotoOpenCounts(photoIds)), { headers: cache });
  } catch (error) {
    console.error('Analytics ranking error', error.code);
    return new Response(null, { status: 503, headers: cache });
  }
}
