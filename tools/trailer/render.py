"""Render the 30-second Scudo trailer (16:9, 1920x1080, 60 fps) to an MP4.

It serves the repo on localhost, opens the game in headless Chromium (Playwright), injects
tools/trailer/trailer.css + trailer.js, captures every frame with TRAILER.render(t), renders the
soundtrack with TRAILER.music() and joins both with ffmpeg.

Usage (from the repo root):
  python tools/trailer/render.py                      # full render -> tools/trailer/out/scudo-trailer.mp4
  python tools/trailer/render.py --stills 1,4,6.5     # only PNG stills at these seconds (quick check)
  python tools/trailer/render.py --music-only         # keep the frames, redo soundtrack and MP4
  python tools/trailer/render.py --ffmpeg C:/path/ffmpeg.exe --fps 30
"""
import argparse, base64, functools, http.server, os, pathlib, shutil, socketserver, subprocess, sys, threading, time

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    handler = functools.partial(Quiet, directory=str(ROOT))
    srv = socketserver.TCPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=str(HERE / 'out'))
    ap.add_argument('--fps', type=int, default=60)
    ap.add_argument('--stills', default='')
    ap.add_argument('--music-only', action='store_true', help='keep the captured frames, redo only the soundtrack and the MP4')
    ap.add_argument('--ffmpeg', default=shutil.which('ffmpeg') or str(pathlib.Path.home() / 'tools/ffmpeg/ffmpeg.exe'))
    a = ap.parse_args()
    out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)
    from playwright.sync_api import sync_playwright

    srv, port = serve()
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={'width': 1920, 'height': 1080}, reduced_motion='reduce')
        p = ctx.new_page()
        errs = []
        p.on('pageerror', lambda e: errs.append(str(e)))
        # ?autotest=play: the game skips the intro and stops on a mission table, with every script loaded
        p.goto(f'http://127.0.0.1:{port}/index.html?autotest=play')
        p.wait_for_function("window.SLC && SLC.st && SLC.st.mode === 'plan'", timeout=60000)
        p.add_style_tag(path=str(HERE / 'trailer.css'))
        p.add_script_tag(path=str(HERE / 'trailer.js'))
        p.evaluate('TRAILER.ready')
        dur = p.evaluate('TRAILER.DUR')

        if a.stills:
            for s in a.stills.split(','):
                t = float(s)
                p.evaluate(f'TRAILER.render({t})')
                p.screenshot(path=str(out / f'still-{t:05.2f}.png'))
            print('stills in', out, 'errors:', errs)
            b.close(); srv.shutdown(); return

        frames = out / 'frames'
        n = int(dur * a.fps); t0 = time.time()
        if not a.music_only:
            shutil.rmtree(frames, ignore_errors=True); frames.mkdir()
        for i in range(0 if not a.music_only else n, n):
            p.evaluate(f'TRAILER.render({i / a.fps})')
            p.screenshot(path=str(frames / f'{i:05d}.jpg'), type='jpeg', quality=94)
            if i % 300 == 0: print(f'frame {i}/{n}  {time.time() - t0:.0f}s', flush=True)
        (out / 'music.wav').write_bytes(base64.b64decode(p.evaluate('TRAILER.music()')))
        print('errors:', errs)
        b.close()
    srv.shutdown()

    mp4 = out / 'scudo-trailer.mp4'
    subprocess.run([a.ffmpeg, '-y', '-loglevel', 'error', '-framerate', str(a.fps), '-i', str(frames / '%05d.jpg'), '-i', str(out / 'music.wav'),
                    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k',
                    '-movflags', '+faststart', '-shortest', str(mp4)], check=True)
    print('done:', mp4)


if __name__ == '__main__':
    sys.exit(main())
