"""Scudo online: two browser pages play a whole online duel against each other through the room server.
Use: python tests/online-e2e.py [server] [--lang en] [--phone]
server defaults to the published one; for a local server run `npm run dev` in server/ and pass http://127.0.0.1:8787.
Each page runs index.html?autotest=online&bot=host|join (js/game/online.js) and must print ONLINE MATCH OK."""
import pathlib, re, sys, time
from playwright.sync_api import sync_playwright

args = [a for a in sys.argv[1:] if not a.startswith('--')]
SERVER = args[0] if args else 'https://scudo-online.cannonegiuseppe13.workers.dev'
LANG = '&lang=en' if '--lang' in sys.argv and 'en' in sys.argv else ''
VIEW = {'width': 360, 'height': 740} if '--phone' in sys.argv else {'width': 1366, 'height': 768}
page_url = pathlib.Path(__file__).resolve().parent.parent.joinpath('index.html').as_uri()

def log_of(p):
    return p.evaluate("() => (document.getElementById('autolog') || {}).textContent || ''")

with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome')
    host = b.new_page(viewport=VIEW)
    errs = {'host': [], 'join': []}
    host.on('pageerror', lambda e: errs['host'].append(str(e)))
    host.goto(f'{page_url}?autotest=online&bot=host&server={SERVER}{LANG}')
    code = None
    for _ in range(200):
        m = re.search(r'ONLINE ROOM (\w{5})', log_of(host))
        if m: code = m.group(1); break
        if 'ERRORE' in log_of(host): break
        time.sleep(0.1)
    if not code:
        print('HOST:', log_of(host)); sys.exit(1)
    print('room', code)
    join = b.new_page(viewport=VIEW)
    join.on('pageerror', lambda e: errs['join'].append(str(e)))
    join.goto(f'{page_url}?autotest=online&bot=join&room={code}&server={SERVER}{LANG}')
    t0 = time.time()
    while time.time() - t0 < 600:
        a, c = log_of(host), log_of(join)
        if 'FINE STOP' in a and 'FINE STOP' in c: break
        time.sleep(1)
    ok = True
    for name, p in (('HOST', host), ('JOIN', join)):
        text = log_of(p)
        print(f'--- {name}\n{text}')
        ok = ok and 'ONLINE MATCH OK' in text and 'ERROR' not in text.replace('ERRORE', '')
    for k, v in errs.items():
        if v: print(k, 'page errors:', v); ok = False
    b.close()
print('ONLINE E2E:', 'OK' if ok else 'FAILED')
sys.exit(0 if ok else 1)
