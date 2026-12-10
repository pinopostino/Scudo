"""Scudo: regenerates the README screenshots in docs/screenshots/ with Chrome (Playwright).
Usage, from the repo root:  python tools/make-screenshots.py [name ...]
Serves the repo on 127.0.0.1:8770, opens each screen (mostly through the ?autotest=<stop> runs, the duel by clicking
through it) at 1280x720 (phone shots at 360x740) and saves a PNG. With names, only those shots are taken.
The autotest log at the bottom of the page is hidden. Needs: pip install playwright, and Chrome installed."""
import functools, http.server, pathlib, sys, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'docs' / 'screenshots'
PORT = 8770
BASE = 'http://127.0.0.1:%d/index.html' % PORT
HIDE = '#autolog { display: none !important; } *, *::before, *::after { caret-color: transparent !important; }'

# Duel: names screen, then the coin toss, then the attacker's builder and the bans. JS run in the page.
DUEL_OPEN = """async () => {
  const sl = ms => new Promise(r => setTimeout(r, ms));
  document.getElementById('duelFront').click(); await sl(900);
  document.getElementById('dN1').value = 'Alba'; document.getElementById('dN1').dispatchEvent(new Event('input'));
  document.getElementById('dN2').value = 'Lince'; document.getElementById('dN2').dispatchEvent(new Event('input'));
  const av = document.querySelector('[data-av="0"]'); av.click(); av.click(); av.click(); await sl(500);
}"""
DUEL_TOSS = DUEL_OPEN[:-1] + """  document.getElementById('dStart').click(); await sl(4200);
}"""
DUEL_BUILD = DUEL_TOSS[:-1] + """  document.getElementById('dTossGo').click(); await sl(1200);
  document.getElementById('duelReady').click(); await sl(600);
  for (let i = 0; i < 5; i++) { document.querySelector('.dopt[data-pick]:not(.off)').click(); await sl(250); }
  await sl(600);
}"""
DUEL_BANS = DUEL_BUILD[:-1] + """  for (let i = 0; i < 2; i++) { document.querySelector('.dopt[data-pick]:not(.off)').click(); await sl(250); }
  document.getElementById('dNext').click(); await sl(500);
  const hit = [...document.querySelectorAll('.dbanc.hit')].slice(0, 2); for (const h of hit) { h.click(); await sl(200); }
  document.getElementById('duel').scrollTop = 0; await sl(500);
}"""

MODE = "() => window.SLC.game.state && window.SLC.game.state().mode === '%s'"
ZOOM = """async () => { const s = document.querySelector('#hand .slot'); s.focus();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'i', bubbles: true })); }"""
ACT2_CUT = "() => { const c = document.getElementById('cut'); if (c && !c.hidden) { const k = document.getElementById('cutSkip'); if (k && !k.hidden) k.click(); } return window.SLC.game.state && window.SLC.game.state().mode === 'prep'; }"

# Turno di prova started like a player would (in ?autotest Nico's bubble stays hidden): skip the cutscene, wait for the bubble.
TUT_BUBBLE = """() => { const c = document.getElementById('cut'); if (c && !c.hidden) { const k = document.getElementById('cutSkip'); if (k && !k.hidden) k.click(); }
  const b = document.querySelector('.tut-bubble'); if (!b) return false; const r = b.getBoundingClientRect(), cs = getComputedStyle(b);
  return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight && +cs.opacity > .95 && cs.visibility === 'visible'; }"""

# name, url query, condition to wait for (JS, polled up to 90 s) or None, JS action or None, extra wait in ms, phone
SHOTS = [
    ('01-title', '', None, None, 2500, False),
    ('02-cutscene', '?autotest=cut', None, None, 4500, False),
    ('03-briefing', '?autotest=prep', MODE % 'prep', None, 1500, False),
    ('04-attack', '?autotest=play', None, None, 1500, False),
    ('05-debrief', '?autotest=debrief', MODE % 'debrief', None, 6000, False),
    ('06-shop', '?autotest=shop', MODE % 'shop', None, 2000, False),
    ('07-simulation', '', None, "async () => { window.SLC.game.simTech('phish'); }", 3800, False),
    ('08-reward', '?autotest=reward', MODE % 'reward', None, 4500, False),
    ('09-operations-room', '?autotest=story', '() => !!window.SLC.story.halted', None, 2500, False),
    ('10-newspaper', '?autotest=news', '() => !!window.SLC.story.halted', None, 2500, False),
    ('11-hq', '?autotest&hq=max', None, "async () => { window.SLC.prog.ui.openHQ(); }", 1500, False),
    ('12-event', '?autotest=event', None, None, 1500, False),
    ('13-archive', '?autotest=codex', None, None, 1500, False),
    ('14-daily-card', '?autotest=daily', None, None, 1500, False),
    ('15-boss', '?autotest=boss&b=gru', None, None, 1500, False),
    ('16-tutorial', '', TUT_BUBBLE, "async () => { window.SLC.tutorial.begin(null); }", 600, False),
    ('17-act2-briefing', '?autotest=prep&camp=act2', ACT2_CUT, None, 1500, False),
    ('18-editions', '?autotest=holo', None, None, 1500, False),
    ('19-academy', '?autotest=academy&lesson=3', None, None, 1500, False),
    ('20-card-zoom', '?autotest=play', None, ZOOM, 1500, False),
    ('21-duel-start', '', None, DUEL_OPEN, 300, False),
    ('22-duel-toss', '', None, DUEL_TOSS, 300, False),
    ('23-duel-builder', '', None, DUEL_BUILD, 300, False),
    ('24-duel-bans', '', None, DUEL_BANS, 300, False),
    ('25-attack-phone', '?autotest=play', None, None, 1500, True),
]


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    h.log_message = lambda *a: None
    s = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def main(names):
    srv = serve()
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome')
        for name, q, until, js, wait, phone in SHOTS:
            if names and name not in names:
                continue
            vp = {'width': 360, 'height': 740} if phone else {'width': 1280, 'height': 720}
            ctx = b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, is_mobile=phone, has_touch=phone)
            pg = ctx.new_page()
            pg.goto(BASE + q, wait_until='load')
            pg.add_style_tag(content=HIDE)
            pg.wait_for_timeout(3500)
            if js:
                pg.evaluate(js)
            if until:
                pg.wait_for_function(until, timeout=90000, polling=100)
            pg.wait_for_timeout(wait)
            pg.screenshot(path=str(OUT / (name + '.png')))
            print('shot', name)
            ctx.close()
        b.close()
    srv.shutdown()


if __name__ == '__main__':
    main(set(sys.argv[1:]))
