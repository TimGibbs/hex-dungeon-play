// Keeps a copy of the game for when there is no connection. The whole game is one page, so that is all it keeps.
// The newest page always comes first; the copy is for being offline, or for a connection that takes too long.
const CACHE = 'hex-dungeon-page', HOME = new URL('./', self.location.href), PATIENCE = 3000;

async function fetchPage() {
  const page = await fetch(HOME, { cache: 'no-cache' });
  if (!page.ok) throw new Error(String(page.status));
  try { await (await caches.open(CACHE)).put(HOME, page.clone()); } catch { /* no room: it still plays online */ }
  return page;
}

async function open(fresh) {
  const kept = await (await caches.open(CACHE)).match(HOME);
  if (!kept) return fresh;
  return Promise.race([fresh, new Promise(done => setTimeout(done, PATIENCE, kept))]).catch(() => kept);
}

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(fetchPage()); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const { pathname } = new URL(e.request.url);
  if (e.request.mode !== 'navigate' || (pathname !== HOME.pathname && pathname !== `${HOME.pathname}index.html`)) return;
  const fresh = fetchPage();
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(open(fresh));
});
