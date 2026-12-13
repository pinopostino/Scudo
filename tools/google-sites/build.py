"""Pack Scudo into one self-contained HTML file for Google Sites.

Google Sites cannot host the game's separate .js/.css files, but its
"Insert > Embed > Embed code" box accepts a full HTML page. This script
inlines every stylesheet and script listed in index.html into a single file,
so the game can be played from a Google Site without GitHub Pages.

Left out on purpose:
  - js/pwa.js and manifest.webmanifest: a service worker cannot run inside
    the Google Sites embed frame;
  - js/autotest.js: test harness only.
The Google Fonts stylesheet stays a normal <link> (it is already online).

Usage (from the repo root):
    python tools/google-sites/build.py            # -> dist/scudo-google-sites.html
    python tools/google-sites/build.py out.html   # custom output path
    python tools/google-sites/build.py --test x.html  # keeps js/autotest.js, for ?autotest
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SKIP = {"js/pwa.js", "js/autotest.js"}


def read(rel):
    return (ROOT / rel).read_text(encoding="utf-8")


def inline_css(m):
    href = m.group(1)
    if href.startswith("http"):
        return m.group(0)
    return f"<style>/* {href} */\n{read(href)}\n</style>"


def inline_js(m):
    src = m.group(1)
    if src in SKIP:
        return ""
    code = read(src)
    # a literal "</script" inside the code would close the tag early
    code = re.sub(r"</(script)", r"<\\/\1", code, flags=re.I)
    return f"<script>/* {src} */\n{code}\n</script>"


def main():
    args = sys.argv[1:]
    if "--test" in args:
        args.remove("--test")
        SKIP.discard("js/autotest.js")
    out = Path(args[0]) if args else ROOT / "dist" / "scudo-google-sites.html"
    html = read("index.html")
    html = re.sub(r'<link rel="manifest"[^>]*>\n?', "", html)
    html = re.sub(r'<link rel="apple-touch-icon"[^>]*>\n?', "", html)
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', inline_css, html)
    html = re.sub(r'<script src="([^"]+)"></script>', inline_js, html)

    left = re.findall(r'(?:src|href)="(?!https?:|data:|#)([^"]+\.(?:js|css|png|webmanifest))"', html)
    if left:
        sys.exit(f"still pointing at local files: {left}")

    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8", newline="\n")
    print(f"{out}  ({out.stat().st_size / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
