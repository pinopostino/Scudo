/* Scudo slides: the game's cards, drawn with the game's own code.
   scale2x, drawArt, drawBack, mini and the card markup are copied from js/ui.js (paintBlue, paintRed, prepareFlip);
   data and pixel icons come from js/scudo-data.js (generated from js/data.js). */
(function () {
  'use strict';
  const S = window.SCUDO;
  const D = Object.fromEntries(S.DEFS.map(d => [d.k, d]));
  const T = Object.fromEntries(S.TECH.map(t => [t.k, t]));

  function scale2x(rows) {
    const g = (x, y) => x >= 0 && y >= 0 && x < 8 && y < 8 && rows[y][x] === '#';
    const out = Array.from({ length: 16 }, () => Array(16).fill(false));
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const P = g(x, y), A = g(x, y - 1), B = g(x + 1, y), C = g(x - 1, y), Dd = g(x, y + 1);
      out[2 * y][2 * x] = C === A && C !== Dd && A !== B ? A : P;
      out[2 * y][2 * x + 1] = A === B && A !== C && B !== Dd ? B : P;
      out[2 * y + 1][2 * x] = Dd === C && Dd !== B && C !== A ? C : P;
      out[2 * y + 1][2 * x + 1] = B === Dd && B !== A && Dd !== C ? Dd : P;
    }
    return out;
  }
  const TONES = {
    blue: { bg: ['#0e2f66', '#154a94', '#1c5fba'], line: 'rgba(160,210,255,.16)', base: '#e4ebec', hi: '#ffffff', lo: '#8fa9bd', out: '#081220' },
    red: { bg: ['#1a0807', '#2a0e0b', '#3b140f'], line: 'rgba(255,120,90,.13)', base: '#ee4f3a', hi: '#ffa184', lo: '#a82c1c', out: '#0d0302' },
  };
  function drawArt(cv, iconKey, tone, seed) {
    const W = 32, H = 24, Tn = TONES[tone], c = cv.getContext('2d');
    cv.width = W; cv.height = H;
    const px = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w || 1, h || 1); };
    let s = 7;
    for (const ch of seed) s = (Math.imul(s, 31) + ch.charCodeAt(0)) >>> 0;
    const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    Tn.bg.forEach((col, i) => px(col, 0, i * 8, W, 8));
    if (tone === 'blue') {
      for (let x = 3; x < W; x += 6) px(Tn.line, x, 0, 1, H);
      for (let y = 3; y < H; y += 6) px(Tn.line, 0, y, W, 1);
    } else {
      for (let i = -H; i < W; i += 6) for (let y = 0; y < H; y++) px(Tn.line, i + y, y, 2, 1);
      for (let i = 0; i < 3; i++) px('rgba(255,120,90,.28)', r() * W | 0, r() * H | 0, 3 + (r() * 8 | 0), 1);
    }
    for (let i = 0; i < 4; i++) px('#ffb000', r() * W | 0, r() * H | 0);
    const g = scale2x(S.ICONS[iconKey]), ox = 8, oy = 4;
    const at = (x, y) => x >= 0 && y >= 0 && x < 16 && y < 16 && g[y][x];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (at(x, y)) px('rgba(0,0,0,.45)', ox + x + 2, oy + y + 2);
    for (let y = -1; y <= 16; y++) for (let x = -1; x <= 16; x++) {
      if (!at(x, y) && (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1))) px(Tn.out, ox + x, oy + y);
    }
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if (at(x, y)) px(!at(x, y - 1) || !at(x - 1, y) ? Tn.hi : !at(x, y + 1) || !at(x + 1, y) ? Tn.lo : Tn.base, ox + x, oy + y);
    }
  }
  function drawBack(cv, blue) {
    const W = 30, H = 40, c = cv.getContext('2d');
    cv.width = W; cv.height = H;
    const px = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w || 1, h || 1); };
    const disc = (cx0, cy0, rad, col) => { for (let dy = -rad; dy <= rad; dy++) { const w = Math.floor(Math.sqrt(rad * rad - dy * dy)); px(col, cx0 - w, cy0 + dy, 2 * w + 1, 1); } };
    const shade = blue ? '#173a70' : '#a82c1c', light = blue ? '#2468c4' : '#ee4f3a';
    px(shade, 0, 0, W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x + y) % 6 === 0 || (x - y + 60) % 6 === 0) px(light, x, y);
    px('#ffb000', 2, 2, W - 4, 1); px('#ffb000', 2, H - 3, W - 4, 1); px('#ffb000', 2, 2, 1, H - 4); px('#ffb000', W - 3, 2, 1, H - 4);
    disc(15, 20, 10, shade); disc(15, 20, 8, '#ffb000'); disc(15, 20, 7, '#02060b'); disc(12, 18, 1, '#3b140f');
  }
  // Pixel icon as SVG (the same path the game builds in U.mini).
  function mini(key, cls) {
    const g = S.ICONS[key] ? scale2x(S.ICONS[key]) : [];
    let d = '';
    g.forEach((r, y) => r.forEach((on, x) => { if (on) d += `M${x} ${y}h1v1h-1z`; }));
    return `<svg class="mini${cls ? ' ' + cls : ''}" viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;
  }
  const tile = key => `<span class="tile">${mini(key)}</span>`;
  const nmCls = n => (n.length > 32 ? ' xlong' : n.length > 25 ? ' long' : '');
  const EDN = { foil: 'Foil', holo: 'Olografica', cert: 'Certificata' };

  function shell(cls, blueBack) {
    const s = document.createElement('div');
    s.className = 'slot ' + cls;
    s.innerHTML = '<span class="flip"><span class="card back"><canvas aria-hidden="true"></canvas></span><span class="card front"></span></span>';
    drawBack(s.querySelector('.back canvas'), blueBack);
    return s;
  }
  // Blue defense card. o: { ed: 'foil'|'holo'|'cert', down: true }
  function blue(key, o = {}) {
    const d = D[key], s = shell('blue' + (o.down ? ' down' : ''), true), f = s.querySelector('.front');
    const cost = Math.max(0, d.c - (o.ed === 'cert' ? 1 : 0)), pts = d.p + (o.ed === 'foil' ? 20 : 0);
    const ph = [...new Set(d.x.map(k => T[k] ? T[k].p : -1))].filter(p => p >= 0);
    f.className = 'card front' + (o.ed ? ' ed-' + o.ed : '');
    f.innerHTML = `<span class="band"><span class="cost">${cost}</span><span class="pts">+${pts}</span></span>
      <span class="art"><canvas></canvas>${o.ed ? `<span class="edtag">${EDN[o.ed]}</span>` : ''}</span>
      <span class="stoprow">${d.x.filter(k => T[k]).map(k => tile(T[k].i)).join('')}</span>
      <span class="name${nmCls(d.n)}">${d.n}</span>
      <span class="pips">${S.PHASES.map((_, i) => `<i class="${ph.includes(i) ? 'on' : ''}"></i>`).join('')}</span>
      ${o.ed ? '<span class="edfx"></span>' : ''}`;
    drawArt(f.querySelector('canvas'), d.i, 'blue', d.k);
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', `${d.n}: costo ${cost}, +${pts} Copertura`);
    return s;
  }
  // Red attack card. o: { down: true }
  function red(key, o = {}) {
    const t = T[key], s = shell('red' + (o.down ? ' down' : ''), false), f = s.querySelector('.front');
    f.innerHTML = `<span class="band"><span>ATTACCO</span></span>
      <span class="art"><canvas></canvas>${tile(t.i)}</span>
      <span class="name${nmCls(t.pl)}">${t.pl}</span>
      <span class="tidline">${t.n}</span>`;
    drawArt(f.querySelector('canvas'), t.i, 'red', t.k);
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', `Attacco: ${t.pl} (${t.id})`);
    return s;
  }
  // Card back only (face-down attacker card).
  function back(blueBack) {
    const s = shell('red down', blueBack);
    s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Carta coperta');
    return s;
  }
  window.CARDS = { blue, red, back, mini, tile, D, T };
})();
