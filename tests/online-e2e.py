"""Scudo online: two browser pages play a whole online duel against each other through the room server.
Use: python tests/online-e2e.py [server] [--lang en] [--phone]
server defaults to the published one; for a local server run `npm run dev` in server/ and pass http://127.0.0.1:8787.
Each page runs index.html?autotest=online&bot=host|join (js/game/online.js) and must print ONLINE MATCH OK."""
import json, pathlib, re, sys, time
from playwright.sync_api import sync_playwright

args = [a for a in sys.argv[1:] if not a.startswith('--')]
SERVER = args[0] if args else 'https://scudo-online.cannonegiuseppe13.workers.dev'
LANG = '&lang=en' if '--lang' in sys.argv and 'en' in sys.argv else ''
VIEW = {'width': 360, 'height': 740} if '--phone' in sys.argv else {'width': 1366, 'height': 768}
page_url = pathlib.Path(__file__).resolve().parent.parent.joinpath('index.html').as_uri()

def log_of(p):
    return p.evaluate("() => (document.getElementById('autolog') || {}).textContent || ''")

def observe_table(page):
    page.add_init_script('''(() => {
        const observed = window.onlineTableTest = { rounds: {}, invalid: false };
        document.addEventListener('DOMContentLoaded', () => {
            const table = document.querySelector('#table');
            new MutationObserver(() => {
                if (!table.hasAttribute('data-spectating')) return;
                const round = SLC.duel.state().round;
                const view = observed.rounds[round] ??= { watched: false, outcome: false, covered: false };
                const hand = [...table.querySelectorAll('#hand .slot')];
                if (hand.length > 0) view.watched = true;
                if (table.querySelector('.col.blocked, .col.passed')) view.outcome = true;
                const covered = [...table.querySelectorAll('.bslot .slot.blue.down')];
                if (covered.length) view.covered = true;
                if (hand.some(card => !card.querySelector('.back') || card._c)
                    || covered.some(card => card._c || card.querySelector('.front').childNodes.length)
                    || table.querySelector('#advanceBtn:enabled, #discardBtn:enabled, #howBtn:enabled')) {
                    observed.invalid = true;
                }
            }).observe(table, { subtree: true, childList: true, attributes: true,
                               attributeFilter: ['data-spectating', 'class', 'disabled'] });
        }, { once: true });
    })()''')


def observe_packets(page):
    packets = []

    def frame(raw):
        if isinstance(raw, str) and raw.startswith('{'):
            event = json.loads(raw)
            if event.get('k') in ('deck', 'table'):
                packets.append(event)

    page.on('websocket', lambda ws: ws.on('framereceived', frame))
    return packets


with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome')
    host = b.new_page(viewport=VIEW)
    errs = {'host': [], 'join': []}
    observe_table(host)
    host_packets = observe_packets(host)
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
    observe_table(join)
    join_packets = observe_packets(join)
    join.on('pageerror', lambda e: errs['join'].append(str(e)))
    join.goto(f'{page_url}?autotest=online&bot=join&room={code}&server={SERVER}{LANG}')
    t0 = time.time()
    while time.time() - t0 < 600:
        a, c = log_of(host), log_of(join)
        if 'FINE STOP' in a and 'FINE STOP' in c: break
        time.sleep(1)
    ok = True
    views = []
    for name, p, packets in (('HOST', host, host_packets), ('JOIN', join, join_packets)):
        text = log_of(p)
        print(f'--- {name}\n{text}')
        ok = ok and 'ONLINE MATCH OK' in text and 'ERROR' not in text.replace('ERRORE', '')
        table = p.evaluate('window.onlineTableTest')
        rounds = set(map(int, table['rounds']))
        watched = bool(rounds) and not table['invalid'] and all(
            view['watched'] and view['outcome'] for view in table['rounds'].values()
        )
        print(f'{name} READ-ONLY TABLE:', sorted(rounds) if watched else table)
        views.append(rounds)
        turns = p.evaluate('SLC.TURNS.map(t => t.ph)')
        tables = [event['d'] for event in packets if event['k'] == 'table']
        decks = [event['d'] for event in packets if event['k'] == 'deck']
        private = len(decks) == len(rounds) and all(not deck['keys'] for deck in decks)
        private = private and {snap['round'] for snap in tables} == rounds and all(
            not keys or snap['result'][phase] is not None
            or (not snap['planning'] and phase in turns[snap['turn']])
            for snap in tables for phase, keys in enumerate(snap['placed'])
        )
        pending = {snap['round'] for snap in tables if any(snap['pending'])}
        private = private and pending == {int(key) for key, view in table['rounds'].items() if view['covered']}
        private = private and all(
            isinstance(n, int) and 0 <= n <= 2 and (n == 0 or not keys)
            for snap in tables for n, keys in zip(snap['pending'], snap['placed'], strict=True)
        )
        print(f'{name} PRIVATE PLACEMENTS:', 'OK' if private else 'FAILED')
        ok = ok and watched and private
    match = re.search(r'ONLINE MATCH OK .*?round (\d+),', log_of(host))
    total_rounds = int(match.group(1)) if match else 0
    alternates = any(views == [set(range(first, total_rounds + 1, 2)),
                               set(range(3 - first, total_rounds + 1, 2))] for first in (1, 2))
    print('ALTERNATING ROLES:', 'OK' if alternates else 'FAILED')
    ok = ok and alternates
    for k, v in errs.items():
        if v: print(k, 'page errors:', v); ok = False
    b.close()
print('ONLINE E2E:', 'OK' if ok else 'FAILED')
sys.exit(0 if ok else 1)
