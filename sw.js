/* Scudo service worker: offline play. Network-first navigations and assets, stale-while-revalidate for Google Fonts.
   The PRECACHE list and CACHE name are GENERATED: after adding files referenced by index.html
   (e.g. js/i18n/*.js) run  `python tools/make-icons.py --sw`  from the repo root and commit this file.
   Each entry is cached on its own with a catch, so a missing file never breaks the install. */
const CACHE = 'scudo-v3-20261211';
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
  './css/menu.css',
  './css/clarity.css',
  './css/mobile.css',
  './css/cards.css',
  './css/layout.css',
  './css/cardzoom.css',
  './css/simple.css',
  './css/academy.css',
  './css/deck.css',
  './css/duel.css',
  './css/online.css',
  './css/eclissi.css',
  './css/home.css',
  './js/data.js',
  './js/duel-rules.js',
  './js/eclissi-cpu.js',
  './js/hooks.js',
  './js/i18n/i18n.js',
  './js/i18n/it.js',
  './js/i18n/en.js',
  './js/i18n/en-ux-nav.js',
  './js/i18n/en-ux-text.js',
  './js/i18n/en-cards.js',
  './js/i18n/en-academy.js',
  './js/i18n/en-deck.js',
  './js/i18n/en-duel.js',
  './js/i18n/en-online.js',
  './js/i18n/en-eclissi.js',
  './js/i18n/en-data.js',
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
  './js/game/academy.js',
  './js/game/duel.js',
  './js/game/emotes.js',
  './js/game/online.js',
  './js/game/eclissi-face.js',
  './js/game/eclissi.js',
  './js/game/holo.js',
  './js/game/menu.js',
  './js/game/shieldbar.js',
  './js/game/phasefocus.js',
  './js/game/layout.js',
  './js/game/cardzoom.js',
  './js/game/boot.js',
  './js/i18n/lang-ui.js',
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
      const net = fetch(req.url, { cache: 'no-cache' }).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })());
    return;
  }
  if (url.origin !== location.origin) return;
  const key = new Request(url.origin + url.pathname);   // ?autotest / ?playtest share one entry
  if (req.mode === 'navigate') {
    // network-first (3 s timeout) so players always get the latest build; cache when offline
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const cached = async () => (await c.match('./index.html', { ignoreSearch: true })) || (await c.match(key));
      try {
        const r = await Promise.race([fetch(req.url, { cache: 'no-cache' }), new Promise((_, no) => setTimeout(no, 3000))]);
        if (r && r.ok) { c.put(new Request(new URL('./index.html', self.registration.scope).href), r.clone()); return r; }
        return (await cached()) || r;
      } catch (err) { return (await cached()) || Response.error(); }
    })());
    return;
  }
  // local assets: network-first (3 s timeout), cache when offline. Serving cached scripts first mixed a new index.html with
  // old scripts after a deploy (new modes missing until the second visit); every file now comes from the same build when online.
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const r = await Promise.race([fetch(req.url, { cache: 'no-cache' }), new Promise((_, no) => setTimeout(no, 3000))]);
      if (r && r.ok) { c.put(key, r.clone()); return r; }
      return (await c.match(key)) || r;
    } catch (err) { return (await c.match(key)) || Response.error(); }
  })());
});
