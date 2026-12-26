// Keeps the whole app on the device, so it works without the internet.
// A new version is stored in the background and is used the next time the app opens.
importScripts('./sw-files.js'); // made by tools/build.mjs from version.json
const NAME = `bible-adventure-${self.APP_VERSION}-${self.APP_HASH}`;
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then(async (c) => {
  // If the app was closed before everything was stored, it goes on where it stopped.
  const have = new Set((await c.keys()).map((r) => r.url));
  const files = self.APP_FILES.map((f) => new Request(f, { cache: 'reload' })).filter((r) => !have.has(r.url));
  for (let i = 0; i < files.length; i += 12) await c.addAll(files.slice(i, i + 12));
})));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('bible-adventure-') && k !== NAME) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(NAME);
    return (await c.match(e.request.mode === 'navigate' ? './index.html' : e.request, { ignoreSearch: true })) || fetch(e.request);
  })());
});
