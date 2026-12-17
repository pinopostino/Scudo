"""Writes slides/img/qr.svg: a QR code (byte mode, error correction M) for the game's public address.

No library needed. The algorithm follows the QR Code standard (ISO/IEC 18004) as laid out in Project Nayuki's
reference implementation. A self-test checks the Reed-Solomon codewords against the published "HELLO WORLD" 1-M example.
Usage (repo root): python slides/tools/make-qr.py [url]
"""
import pathlib, sys

URL = sys.argv[1] if len(sys.argv) > 1 else 'https://pinopostino.github.io/Scudo/'
# version: (EC codewords per block, number of blocks) for level M
ECC_M = {1: (10, 1), 2: (16, 1), 3: (26, 1), 4: (18, 2), 5: (24, 2), 6: (16, 4)}
ALIGN = {1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34]}


def gf_mul(x, y):
    z = 0
    for i in range(7, -1, -1):
        z = (z << 1) ^ ((z >> 7) * 0x11D)
        z ^= ((y >> i) & 1) * x
    return z & 0xFF


def rs_divisor(deg):
    res = [0] * (deg - 1) + [1]
    root = 1
    for _ in range(deg):
        for j in range(deg):
            res[j] = gf_mul(res[j], root)
            if j + 1 < deg:
                res[j] ^= res[j + 1]
        root = gf_mul(root, 0x02)
    return res


def rs_remainder(data, div):
    res = [0] * len(div)
    for b in data:
        f = b ^ res.pop(0)
        res.append(0)
        for i, c in enumerate(div):
            res[i] ^= gf_mul(c, f)
    return res


def raw_modules(v):
    r = (16 * v + 128) * v + 64
    if v >= 2:
        n = v // 7 + 2
        r -= (25 * n - 10) * n - 55
    return r


def encode(text):
    data = text.encode('utf-8')
    for ver in range(1, 7):
        ecl, nblk = ECC_M[ver]
        raw = raw_modules(ver) // 8
        cap = raw - ecl * nblk
        if 4 + 8 + 8 * len(data) <= cap * 8:
            break
    else:
        raise SystemExit('text too long')
    bits = [0, 1, 0, 0] + [(len(data) >> i) & 1 for i in range(7, -1, -1)]
    for b in data:
        bits += [(b >> i) & 1 for i in range(7, -1, -1)]
    bits += [0] * min(4, cap * 8 - len(bits))
    bits += [0] * (-len(bits) % 8)
    words = [int(''.join(map(str, bits[i:i + 8])), 2) for i in range(0, len(bits), 8)]
    pad = 0xEC
    while len(words) < cap:
        words.append(pad); pad ^= 0xEC ^ 0x11
    # split in blocks, add ECC, interleave
    short = nblk - raw % nblk
    slen = raw // nblk
    div = rs_divisor(ecl)
    blocks, k = [], 0
    for i in range(nblk):
        dat = words[k:k + slen - ecl + (0 if i < short else 1)]
        k += len(dat)
        ecc = rs_remainder(dat, div)
        if i < short:
            dat = dat + [0]
        blocks.append(dat + ecc)
    final = []
    for i in range(len(blocks[0])):
        for j, b in enumerate(blocks):
            if i != slen - ecl or j >= short:
                final.append(b[i])
    return ver, final


def build(ver, cw):
    size = ver * 4 + 17
    m = [[False] * size for _ in range(size)]
    fn = [[False] * size for _ in range(size)]

    def setf(x, y, dark):
        m[y][x] = dark; fn[y][x] = True

    for i in range(size):
        setf(6, i, i % 2 == 0); setf(i, 6, i % 2 == 0)
    for cx, cy in ((3, 3), (size - 4, 3), (3, size - 4)):
        for dy in range(-4, 5):
            for dx in range(-4, 5):
                x, y = cx + dx, cy + dy
                if 0 <= x < size and 0 <= y < size:
                    d = max(abs(dx), abs(dy))
                    setf(x, y, d not in (2, 4))
    al = ALIGN[ver]
    for i, ax in enumerate(al):
        for j, ay in enumerate(al):
            if (i == 0 and j == 0) or (i == 0 and j == len(al) - 1) or (i == len(al) - 1 and j == 0):
                continue
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    setf(ax + dx, ay + dy, max(abs(dx), abs(dy)) != 1)

    def format_bits(mask):
        data = (0 << 3) | mask        # level M = 00
        rem = data
        for _ in range(10):
            rem = (rem << 1) ^ ((rem >> 9) * 0x537)
        return ((data << 10) | rem) ^ 0x5412

    def draw_format(mask):
        b = format_bits(mask)
        g = lambda i: (b >> i) & 1 == 1
        for i in range(6):
            setf(8, i, g(i))
        setf(8, 7, g(6)); setf(8, 8, g(7)); setf(7, 8, g(8))
        for i in range(9, 15):
            setf(14 - i, 8, g(i))
        for i in range(8):
            setf(size - 1 - i, 8, g(i))
        for i in range(8, 15):
            setf(8, size - 15 + i, g(i))
        setf(8, size - 8, True)

    draw_format(0)   # reserve the format area
    i, right = 0, size - 1
    while right >= 1:
        if right == 6:
            right = 5
        for vert in range(size):
            for j in range(2):
                x = right - j
                up = ((right + 1) & 2) == 0
                y = size - 1 - vert if up else vert
                if not fn[y][x] and i < len(cw) * 8:
                    m[y][x] = (cw[i >> 3] >> (7 - (i & 7))) & 1 == 1
                    i += 1
        right -= 2

    masks = [lambda x, y: (x + y) % 2 == 0, lambda x, y: y % 2 == 0, lambda x, y: x % 3 == 0,
             lambda x, y: (x + y) % 3 == 0, lambda x, y: (x // 3 + y // 2) % 2 == 0,
             lambda x, y: x * y % 2 + x * y % 3 == 0, lambda x, y: (x * y % 2 + x * y % 3) % 2 == 0,
             lambda x, y: ((x + y) % 2 + x * y % 3) % 2 == 0]

    def apply(k):
        for y in range(size):
            for x in range(size):
                if not fn[y][x] and masks[k](x, y):
                    m[y][x] = not m[y][x]

    def penalty():
        p = 0
        for grid in (m, [list(r) for r in zip(*m)]):
            for row in grid:
                run, last = 0, None
                for v in row:
                    run = run + 1 if v == last else 1; last = v
                    if run == 5: p += 3
                    elif run > 5: p += 1
                s = ''.join('1' if v else '0' for v in row)
                p += 40 * (s.count('10111010000') + s.count('00001011101'))
        for y in range(size - 1):
            for x in range(size - 1):
                if m[y][x] == m[y][x + 1] == m[y + 1][x] == m[y + 1][x + 1]:
                    p += 3
        dark = sum(v for r in m for v in r)
        p += abs(dark * 20 - size * size * 10) // (size * size) * 10
        return p

    best = None
    for k in range(8):
        apply(k); draw_format(k)
        pen = penalty()
        if best is None or pen < best[0]:
            best = (pen, k)
        apply(k)
    apply(best[1]); draw_format(best[1])
    return size, m, best[1]


def selftest():
    # thonky.com "HELLO WORLD" 1-M: data codewords and their 10 EC codewords
    data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17]
    want = [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]
    assert rs_remainder(data, rs_divisor(10)) == want, 'Reed-Solomon self-test failed'


if __name__ == '__main__':
    selftest()
    ver, cw = encode(URL)
    size, m, mask = build(ver, cw)
    q = 4
    path = ''.join(f'M{x + q} {y + q}h1v1h-1z' for y in range(size) for x in range(size) if m[y][x])
    n = size + 2 * q
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}" shape-rendering="crispEdges">'
           f'<rect width="{n}" height="{n}" fill="#e4ebec"/><path d="{path}" fill="#0b1420"/></svg>\n')
    out = pathlib.Path(__file__).resolve().parents[1] / 'img' / 'qr.svg'
    out.write_text(svg, encoding='utf-8')
    print(f'QR version {ver}-M, mask {mask}, {size}x{size} modules -> {out}  ({URL})')
