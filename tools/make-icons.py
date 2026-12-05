"""Generates the PWA assets. Run from the repo root:  python tools/make-icons.py [--icons] [--sw]
(no flag = both). Needs Python + Playwright (only for the icons).

  --icons  draws the pixel shield on a canvas (nearest-neighbour) and writes icons/*.png
  --sw     re-parses index.html (every local <script src>, <link href>), the icons and the manifest,
           and rewrites the PRECACHE list + cache name of sw.js. RE-RUN THIS after adding any file
           (e.g. js/i18n/*.js) that index.html references, then commit sw.js.
"""
import re, sys, base64, pathlib, datetime
ROOT = pathlib.Path(__file__).resolve().parent.parent
ART = [  # 12x14 pixel shield, B=blue I=ink W=bone, .=transparent
 "BBBBBBBBBBBB", "BIIIIIIIIIIB", "BIIIIWWWWIIB", "BIIIWWIIIIIB", "BIIIWWIIIIIB", "BIIIIWWWIIIB", "BIIIIIIWWIIB",
 "BIIIIIIWWIIB", "BIIIWWWWIIIB", "BIIIIIIIIIIB", ".BIIIIIIIIB.", ".BBIIIIIIBB.", "..BBIIIIBB..", "...BBBBBB...",
]
COL = {"B": "#2468c4", "I": "#0b1420", "W": "#e4ebec"}
BG = "#0b1420"
# (file, size, grid cells, cell px, offset x/y in cells, margin px)
SPECS = [("icon-192.png", 192, 16, 12, 2, 1, 0), ("icon-512.png", 512, 16, 32, 2, 1, 0),
         ("icon-180.png", 180, 18, 10, 3, 2, 0), ("icon-maskable-512.png", 512, 20, 22, 4, 3, 36)]

def icons():
    from playwright.sync_api import sync_playwright
    js = """([art, col, bg, specs]) => specs.map(([name, size, grid, cell, ox, oy, m]) => {
      const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
      x.imageSmoothingEnabled = false; x.fillStyle = bg; x.fillRect(0, 0, size, size);
      // draw at low res then scale up with nearest-neighbour
      const lo = document.createElement('canvas'); lo.width = lo.height = grid; const l = lo.getContext('2d');
      art.forEach((row, j) => [...row].forEach((ch, i) => { if (col[ch]) { l.fillStyle = col[ch]; l.fillRect(ox + i, oy + j, 1, 1); } }));
      x.drawImage(lo, 0, 0, grid, grid, m, m, grid * cell, grid * cell);
      return [name, c.toDataURL('image/png')]; })"""
    with sync_playwright() as p:
        try: b = p.chromium.launch(channel="chrome")
        except Exception: b = p.chromium.launch()
        pg = b.new_page(); pg.set_content("<html></html>")
        out = pg.evaluate(js, [ART, COL, BG, SPECS]); b.close()
    (ROOT / "icons").mkdir(exist_ok=True)
    for name, url in out:
        (ROOT / "icons" / name).write_bytes(base64.b64decode(url.split(",", 1)[1])); print("wrote icons/" + name)

def sw():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    urls = ["./"]
    for m in re.finditer(r'<(?:script|link)\b[^>]*?(?:src|href)="([^"]+)"', html):
        u = m.group(1)
        if re.match(r'^(https?:)?//', u) or u.startswith(("data:", "#")): continue
        urls.append("./" + u.split("?")[0].lstrip("./"))
    urls += ["./manifest.webmanifest"] + ["./icons/" + n for n, *_ in SPECS]
    seen = []; [seen.append(u) for u in urls if u not in seen]
    # index.html explicitly too (navigations are matched to it)
    seen.insert(1, "./index.html")
    p = ROOT / "sw.js"; s = p.read_text(encoding="utf-8")
    lst = "const PRECACHE = [\n" + ",\n".join("  '%s'" % u for u in seen) + ",\n];"
    s = re.sub(r"const PRECACHE = \[.*?\];", lambda m: lst, s, flags=re.S)
    s = re.sub(r"const CACHE = '[^']*';", "const CACHE = 'scudo-v3-%s';" % datetime.date.today().strftime("%Y%m%d"), s)
    p.write_text(s, encoding="utf-8"); print("sw.js precache: %d files" % len(seen))

if __name__ == "__main__":
    a = sys.argv[1:]
    if not a or "--icons" in a: icons()
    if not a or "--sw" in a: sw()
