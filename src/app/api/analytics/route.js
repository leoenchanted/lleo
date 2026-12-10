import { analyticsConfigured, getGalleryStats, recordPageView, recordPhotoOpen, recordsVisits } from '@/analytics/store';
import catalog from '@/data/photos.json';

export const dynamic = 'force-dynamic';

const photoIds = new Set(catalog.photos.map(({ id }) => id));
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const noCache = { 'Cache-Control': 'no-store' };
const summaryCache = {
  'Cache-Control': 'public, max-age=0, must-revalidate',
  'Vercel-CDN-Cache-Control': 'public, s-maxage=30, stale-while-revalidate=30',
};
const maxPendingWrites = 100;
let pendingWrites = 0;
let summaryInFlight;

function empty(status) {
  return new Response(null, { status, headers: noCache });
}

function rateLimited() {
  return new Response(null, { status: 429, headers: { ...noCache, 'Retry-After': '2' } });
}

export async function GET() {
  if (!analyticsConfigured()) return empty(503);
  try {
    summaryInFlight ??= getGalleryStats().finally(() => { summaryInFlight = undefined; });
    return Response.json(await summaryInFlight, { headers: summaryCache });
  } catch (error) {
    console.error('Analytics summary error', error.code);
    return empty(503);
  }
}

async function readEvent(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let body = '';
  let bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(body + decoder.decode());
      bytes += value.byteLength;
      if (bytes > 512) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request) {
  if (!analyticsConfigured() || !recordsVisits()) return empty(204);
  const origin = request.headers.get('origin');
  const source = request.headers.get('sec-fetch-site');
  if (source && source !== 'same-origin') return empty(403);
  if (origin !== `https://${request.headers.get('host')}` && origin !== `http://${request.headers.get('host')}`) {
    return empty(403);
  }
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return empty(415);
  if (/bot\b|crawler|spider/i.test(request.headers.get('user-agent') || '')) return empty(204);
  if (pendingWrites >= maxPendingWrites) return rateLimited();

  pendingWrites++;
  try {
    const event = await readEvent(request);
    if (typeof event?.id !== 'string' || !uuid.test(event.id)) return empty(400);
    if (event.type === 'page' && typeof event.visitor === 'string' && uuid.test(event.visitor)) {
      return await recordPageView(event.id, event.visitor) ? empty(204) : rateLimited();
    }
    if (event.type === 'photo' && photoIds.has(event.photo)) {
      return await recordPhotoOpen(event.id, event.photo) ? empty(204) : rateLimited();
    }
    return empty(400);
  } catch (error) {
    console.error('Analytics write error', error.code);
    return empty(503);
  } finally {
    pendingWrites--;
  }
}
