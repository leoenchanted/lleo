const storageKey = 'lleo-visitor';
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
let visitorId;
let pageSent = false;
const lastPhotoOpen = new Map();

function visitor() {
  if (visitorId) return visitorId;
  visitorId = crypto.randomUUID();
  try {
    const existing = localStorage.getItem(storageKey);
    if (uuid.test(existing || '')) visitorId = existing;
    else localStorage.setItem(storageKey, visitorId);
  } catch {
    // The page can still be counted if browser storage is unavailable.
  }
  return visitorId;
}

async function send(event) {
  if (!globalThis.crypto?.randomUUID) return;
  const body = JSON.stringify({ ...event, id: crypto.randomUUID() });
  for (let attempt = 0; attempt < 3; attempt++) {
    let retryAfter = 0;
    try {
      const response = await fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      });
      if (response.status !== 429 && response.status !== 503) return;
      retryAfter = Number(response.headers.get('Retry-After')) || 0;
    } catch {
      // Retry brief connection failures with the original event ID.
    }
    if (attempt === 2) return;
    const backoff = Math.min(10, Math.max(retryAfter, 2 ** attempt)) * 1000;
    await new Promise((resolve) => setTimeout(resolve, backoff + Math.random() * 750));
  }
}

export function trackPageView() {
  if (pageSent || !globalThis.crypto?.randomUUID) return;
  pageSent = true;
  send({ type: 'page', visitor: visitor() });
}

export function trackPhotoOpen(photoId) {
  const now = performance.now();
  if (now - (lastPhotoOpen.get(photoId) ?? -Infinity) < 500) return;
  lastPhotoOpen.set(photoId, now);
  send({ type: 'photo', photo: photoId });
}
