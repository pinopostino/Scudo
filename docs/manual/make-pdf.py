"""Scudo GDD: genera docs/manual/Scudo-GDD.pdf (A4) da docs/manual/index.html con Chrome (Playwright).
Uso: python docs/manual/make-pdf.py   (serve la rete per i font Tiny5 e Atkinson Hyperlegible da Google Fonts)."""
import pathlib
from playwright.sync_api import sync_playwright

here = pathlib.Path(__file__).resolve().parent
src, out = here / 'index.html', here / 'Scudo-GDD.pdf'
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    pg = b.new_page()
    pg.goto(src.as_uri(), wait_until='networkidle')
    pg.evaluate('document.fonts.ready')
    pg.emulate_media(media='print')
    pg.pdf(path=str(out), format='A4', print_background=True, prefer_css_page_size=True, margin={'top': '0', 'right': '0', 'bottom': '0', 'left': '0'})
    b.close()
print('PDF:', out)
