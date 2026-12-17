"""Checks the deck and builds the PDF.

  python slides/tools/check.py shots OUTDIR   # screenshots: start, middle and end of every animation, forward and back
  python slides/tools/check.py pdf            # slides/scudo.pdf, one page per slide, final state

Serves slides/ on localhost and drives Microsoft Edge (installed with Windows) through Playwright,
because Playwright's own Chromium cannot play the H.264 trailer.
"""
import functools, http.server, pathlib, socketserver, sys, threading

HERE = pathlib.Path(__file__).resolve().parents[1]


def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    class S(socketserver.ThreadingTCPServer):
        daemon_threads = True
        def handle_error(self, *a): pass   # il browser chiude le richieste a pezzi del video: non è un errore
    srv = S(('127.0.0.1', 0), functools.partial(Q, directory=str(HERE)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def main():
    mode = sys.argv[1]
    from playwright.sync_api import sync_playwright
    srv = serve(); base = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
    with sync_playwright() as pw:
        try:
            b = pw.chromium.launch(channel='msedge')
        except Exception:
            b = pw.chromium.launch()
        p = b.new_page(viewport={'width': 1920, 'height': 1080})
        errs = []
        p.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        p.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
        if mode == 'pdf':
            p.goto(base + '?print')
            p.wait_for_function('window.PRINT_READY === true', timeout=30000)
            p.wait_for_timeout(500)
            out = HERE / 'scudo.pdf'
            p.pdf(path=str(out), width='1920px', height='1080px', print_background=True, prefer_css_page_size=True)
            p.set_viewport_size({'width': 1920, 'height': 1080 * 16})
            print('pdf:', out, 'errors:', errs)
        else:
            outdir = pathlib.Path(sys.argv[2]); outdir.mkdir(parents=True, exist_ok=True)
            p.goto(base + '#1')
            p.wait_for_function("document.querySelector('.s.active')", timeout=30000)
            n = p.evaluate("document.querySelectorAll('.s').length")
            shot = lambda name: p.screenshot(path=str(outdir / f'{name}.png'))
            for i in range(n):
                cls = p.evaluate("document.querySelector('.s.active').className")
                steps = p.evaluate("+document.querySelector('.s.active').dataset.steps || 0")
                tag = f'{i + 1:02d}'
                p.wait_for_timeout(90); shot(f'{tag}-0-start')
                p.wait_for_timeout(320); shot(f'{tag}-0-mid')
                if 'countdown' in cls:
                    p.wait_for_timeout(1200); shot(f'{tag}-0-end')
                    p.wait_for_timeout(1700)            # parte da solo il trailer
                    continue
                if 'video' in cls:
                    p.wait_for_timeout(1500); shot(f'{tag}-0-play')
                    t = p.evaluate("document.querySelector('#trailer').currentTime")
                    print('video currentTime after 1.5 s:', round(t, 2))
                p.wait_for_timeout(1400); shot(f'{tag}-0-end')
                for k in range(1, steps + 1):
                    p.keyboard.press('ArrowRight')
                    p.wait_for_timeout(200); shot(f'{tag}-{k}-mid')
                    p.wait_for_timeout(1300); shot(f'{tag}-{k}-end')
                if i < n - 1:
                    p.keyboard.press('ArrowRight')
                    p.wait_for_timeout(250); shot(f'{tag}-z-transition')
                    p.wait_for_timeout(250)
            # indietro: ogni slide deve tornare già completa
            for i in range(n - 1, 0, -1):
                p.keyboard.press('ArrowLeft'); p.wait_for_timeout(700)
                shot(f'back-{i:02d}')
            # avanti durante un'animazione: la completa subito
            p.goto(base + '?r=1#12'); p.wait_for_timeout(1500)
            p.keyboard.press('ArrowRight'); p.wait_for_timeout(120); p.keyboard.press('ArrowRight'); p.wait_for_timeout(60)
            shot('skip-11-after-double-press')
            # stress: avanti e subito indietro, più volte; deve restare una sola slide visibile, opaca
            p.goto(base + '?r=3#2'); p.wait_for_timeout(800)
            bad = []
            for k in range(12):
                p.keyboard.press('ArrowRight'); p.wait_for_timeout(60 + 25 * (k % 4))
                p.keyboard.press('ArrowLeft'); p.wait_for_timeout(40 + 30 * (k % 3))
                p.keyboard.press('ArrowRight'); p.wait_for_timeout(700)
                st = p.evaluate("(() => { const a = [...document.querySelectorAll('.s.active')]; return [a.length, a.map(s => getComputedStyle(s).opacity).join(','), location.hash]; })()")
                if st[0] != 1 or st[1] != '1': bad.append(st)
            print('stress avanti/indietro:', 'OK' if not bad else bad)
            # tasto A
            p.goto(base + '?r=2#2'); p.wait_for_timeout(600); p.keyboard.press('a'); p.keyboard.press('ArrowRight'); p.wait_for_timeout(60); shot('noanim-02-step1')
            print('screens in', outdir, 'errors:', errs)
        b.close()
    srv.shutdown()


if __name__ == '__main__':
    main()
