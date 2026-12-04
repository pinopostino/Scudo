/* Scudo service worker: offline play. Cache-first app shell, stale-while-revalidate for Google Fonts.
   The PRECACHE list and CACHE name are GENERATED: after adding files referenced by index.html
   (e.g. js/i18n/*.js) run  `python tools/make-icons.py --sw`  from the repo root and commit this file.
   Each entry is cached on its own with a catch, so a missing file never breaks the install. */
const CACHE = 'scudo-v3-20261204';
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './css/base.css',
  './css/pista.css',
  './css/carte.css',
  './css/tavolo.css',
  './css/negozio.css',
  './css/modali.css',
  './css/briefing.css',
  './css/cutscene.css',
  './css/finale.css',
  './css/story.css',
  './css/progress.css',
  './css/act2.css',
  './css/events.css',
  './css/codex.css',
  './css/daily.css',
  './css/bosses.css',
  './css/tutorial.css',
  './css/holo.css',
  './css/mobile.css',
  './js/data.js',
  './js/hooks.js',
  './js/sims.js',
  './js/audio.js',
  './js/bg.js',
  './js/ui.js',
  './js/fx.js',
  './js/scenes.js',
  './js/pixscenes.js',
  './js/pix/attack-early.js',
  './js/pix/attack-late.js',
  './js/pix/defense.js',
  './js/pix/act2.js',
  './js/cutscene.js',
  './js/story.js',
  './js/game/core.js',
  './js/game/profile.js',
  './js/game/cards.js',
  './js/game/prep.js',
  './js/game/attack.js',
  './js/game/end.js',
  './js/game/shop.js',
  './js/game/profileui.js',
  './js/game/act2.js',
  './js/game/events.js',
  './js/game/codex.js',
  './js/game/daily.js',
  './js/game/bosses.js',
  './js/game/tutorial.js',
  './js/game/holo.js',
  './js/game/boot.js',
  './js/autotest.js',
  './js/pwa.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(PRECACHE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('scudo-') && k !== CACHE && k !== 'scudo-fonts').map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (FONT_HOSTS.includes(url.hostname)) {
    e.respondWith((async () => {
      const c = await caches.open('scudo-fonts');
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })());
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith((async () => {
    // ?autotest / ?playtest etc. must not create separate entries: ignore the query string
    const hit = await caches.match(req, { ignoreSearch: true }) ||
      (req.mode === 'navigate' ? await caches.match('./index.html', { ignoreSearch: true }) : null);
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r.ok) { const c = await caches.open(CACHE); c.put(new Request(req.url.split('?')[0]), r.clone()); }
      return r;
    } catch (err) { return (await caches.match('./index.html', { ignoreSearch: true })) || Response.error(); }
  })());
});
