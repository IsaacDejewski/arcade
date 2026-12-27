/* Keeps the whole arcade on the device, so it opens without internet. A new version waits until the player taps Update. */
const VERSION = 'a964a662048a', CACHE = 'isaacs-arcade-' + VERSION, HOME = new URL('./', self.location).href;
const FILES = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const page = await fetch(HOME + '?v=' + VERSION, { cache: 'reload' }), text = await page.clone().text();
  /* right after an upload the site can hand out the old page for a few minutes: stop here, and the next check tries again */
  if (!page.ok || !text.includes('name="arcade-version" content="' + VERSION + '"')) throw new Error('The new page isn’t out yet');
  const c = await caches.open(CACHE); await c.put(HOME, new Response(text, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
  await Promise.all(FILES.map(async f => { const r = await fetch(HOME + f, { cache: 'reload' }); if (!r.ok) throw new Error(f); await c.put(HOME + f, r); }));
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('isaacs-arcade-') && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  const at = u.origin + u.pathname, key = at === HOME || at === HOME + 'index.html' ? HOME : FILES.some(f => at === HOME + f) ? at : null; if (!key || u.searchParams.has('v')) return;
  e.respondWith((async () => (await (await caches.open(CACHE)).match(key)) || fetch(e.request))());
});
