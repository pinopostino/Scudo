/* Scudo 3.0: app installabile (PWA). Registra il service worker solo su https (o localhost per i test)
   e mostra un invito a installare sulla schermata del titolo. Spento in ?autotest / ?playtest. */
(function (G) {
  'use strict';
  const Q = location.search;
  if (/autotest|playtest/.test(Q) || (G && G.prog && G.prog.playtest)) return;
  const KEY = 'scudo-pwa-v1';
  const secure = location.protocol === 'https:' || (location.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname));

  if (secure && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {}); });
    // A new build took over while this page ran on files of the old one: reload once on the title screen, so every script is from the same build.
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!had || sessionStorage.getItem('scudo-sw-reload')) return;
      if (window.SLC && window.SLC.st && window.SLC.st.mode !== 'title') return;
      sessionStorage.setItem('scudo-sw-reload', '1'); location.reload();
    });
  }
  if (!secure || !G) return;

  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  let deferred = null, bar = null;
  const onTitle = () => !G.st || G.st.mode === 'title';

  const css = document.createElement('style');
  css.textContent = '#pwaBar{position:fixed;left:50%;top:max(8px,env(safe-area-inset-top));z-index:60;width:min(94vw,420px);box-sizing:border-box;' +
    'display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--ink,#0b1420);color:var(--bone,#e4ebec);border:3px solid var(--mustard,#ffb000);' +
    'border-radius:8px;box-shadow:0 4px 0 #000;font:700 .9rem/1.25 var(--body,sans-serif);transform:translate(-50%,0);animation:pwaIn .35s cubic-bezier(.2,.8,.2,1)}' +
    '#pwaBar p{margin:0;flex:1}#pwaBar b{font-family:var(--display,monospace);color:var(--mustard,#ffb000);font-weight:400;letter-spacing:.04em}' +
    '#pwaBar .btn{min-height:40px;min-width:40px;padding:6px 12px;white-space:nowrap}#pwaBar .pwaX{background:transparent;color:var(--muted,#93aab8);border:0;box-shadow:none}' +
    '@keyframes pwaIn{from{opacity:0;transform:translate(-50%,-24px)}to{opacity:1;transform:translate(-50%,0)}}' +
    '@media (min-width:760px){#pwaBar{left:auto;right:12px;width:360px;transform:none;animation-name:pwaInR}}@keyframes pwaInR{from{opacity:0;transform:translateY(-24px)}to{opacity:1;transform:none}}' +
    '@media (prefers-reduced-motion:reduce){#pwaBar{animation:none}}';
  document.head.appendChild(css);

  const hide = () => { if (bar) { bar.remove(); bar = null; } };
  const dismiss = () => { const s = load(); s.dismissed = Date.now(); save(s); hide(); };
  const blip = () => { try { G.audio && G.audio.blip && G.audio.blip(660, .06, 'square', .05); } catch (e) {} };

  function show() {
    // Non sulla prima visita: l'invito arriva sulla home dopo la prima missione finita (G.k.progressed, js/game/menu.js).
    if (bar || standalone() || load().dismissed || !onTitle() || !(G.k && G.k.progressed && G.k.progressed())) return;
    const ios = !deferred && isIOS;
    if (!deferred && !ios) return;
    bar = document.createElement('div'); bar.id = 'pwaBar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Installa Scudo');
    bar.innerHTML = ios
      ? '<p><b>INSTALLA SCUDO</b><br>Per installarla: Condividi \u2192 Aggiungi a Home</p>'
      : '<p><b>INSTALLA SCUDO</b><br>Gioca anche offline, a schermo intero.</p>';
    if (!ios) {
      const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'btn primary'; ok.textContent = 'Installa';
      ok.addEventListener('click', async () => {
        blip(); const d = deferred; deferred = null; hide();
        if (d) { try { d.prompt(); await d.userChoice; } catch (e) {} }
      });
      bar.appendChild(ok);
    }
    const no = document.createElement('button'); no.type = 'button'; no.className = 'btn pwaX'; no.textContent = ios ? 'Ho capito' : 'Non ora';
    no.setAttribute('aria-label', 'Chiudi l\'invito a installare'); no.addEventListener('click', () => { blip(); dismiss(); });
    bar.appendChild(no);
    document.body.appendChild(bar);
  }

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; show(); });
  window.addEventListener('appinstalled', () => { deferred = null; hide(); });
  G.bus.on('title', () => setTimeout(show, 1200));
  G.bus.on('run:start', hide);
  if (isIOS) setTimeout(show, 1500);
})(window.SLC);
