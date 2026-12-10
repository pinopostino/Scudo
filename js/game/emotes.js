/* Scudo, emote della Sfida online: 8 sprite in pixel 24x24 animate a fotogrammi, nello stile del gioco.
   Bit (il monitor con le antenne) in sei espressioni, più il teschio «pwned» e il firewall in fiamme.
   G.EMOTES = [{ k, n, f (fotogrammi), fps }]; G.drawEmote(ctx, k, frame) disegna un fotogramma su un canvas 24x24.
   Le usa js/game/online.js (tavolozza delle emote, emote che volano sullo schermo, registro della chat). */
(function (G) {
  const C = { k: '#0b1420', w: '#e4ebec', W: '#ffffff', y: '#ffb000', o: '#ff7a1a', r: '#ee4f3a', R: '#a82c1c', b: '#2468c4', c: '#5fd0e0', g: '#6bff8a',
    s: '#123247', m: '#93aab8', d: '#5d7384', p: '#ff6fae' };
  let X = null, DX = 0, DY = 0;   // contesto e spostamento del fotogramma (Bit che salta o trema)
  const px = (x, y, c) => { X.fillStyle = C[c] || c; X.fillRect(x + DX, y + DY, 1, 1); };
  const rect = (x, y, w, h, c) => { X.fillStyle = C[c] || c; X.fillRect(x + DX, y + DY, w, h); };
  const map = (rows, x0, y0) => rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') px(x0 + x, y0 + y, r[x]); });

  // Bit: monitor con il viso sullo schermo, antenna gialla, piedistallo. screen = colore dello schermo.
  function bit(screen, glow) {
    rect(11, 1, 2, 1, glow ? 'W' : 'y'); rect(11, 2, 2, 2, 'k');          // antenna
    rect(3, 4, 18, 15, 'k'); rect(4, 5, 16, 13, 'w'); rect(4, 16, 16, 1, 'm');  // cassa con ombra
    rect(5, 6, 14, 10, 'k'); rect(6, 7, 12, 8, screen || 's');              // schermo
    px(17, 16, 'g');                                                          // spia accesa
    rect(9, 19, 6, 1, 'k'); rect(7, 20, 10, 2, 'k'); rect(8, 20, 8, 1, 'm'); // piedistallo
  }
  // Righe di scansione sullo schermo: lo rendono un monitor CRT come il resto del gioco.
  const scan = () => { X.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 8; y < 15; y += 2) X.fillRect(6 + DX, y + DY, 12, 1); };

  const SKULL = [
    '.....kkkkkkkkkkkk.....',
    '...kkwwwwwwwwwwwwkk...',
    '..kwwwwwwwwwwwwwwwwk..',
    '.kwwwwwwwwwwwwwwwwwwk.',
    '.kwwwwwwwwwwwwwwwwwwk.',
    '.kwwkkkkkwwwwkkkkkwwk.',
    '.kwkkkkkkkwwkkkkkkkwk.',
    '.kwkkrrkkkwwkkkrrkkwk.',
    '.kwkkrrkkkwwkkkrrkkwk.',
    '.kwwkkkkkwwwwkkkkkwwk.',
    '..kwwwwwwwkkwwwwwwwk..',
    '...kwwwwwkkkkwwwwwk...',
    '....kwwwwwwwwwwwwk....',
    '....kwkwkwkwkwkwkk....',
    '....kwwkwwkwwkwwwk....',
    '.....kkkkkkkkkkkk.....',
  ];
  const BRICKS = [
    'kkkkkkkkkkkkkkkkkkkkkkkk',
    'kRRRrRkRRRRRkRRRrRkRRRRk',
    'kRRRRRkRRRRRkRRRRRkRRRRk',
    'kkkkkkkkkkkkkkkkkkkkkkkk',
    'kRRkRRRrRkRRRRRkRRRrRkRk',
    'kRRkRRRRRkRRRRRkRRRRRkRk',
    'kkkkkkkkkkkkkkkkkkkkkkkk',
    'kRRRRRkRRRrRkRRRRRkRRRrk',
    'kRRRRRkRRRRRkRRRRRkRRRRk',
    'kkkkkkkkkkkkkkkkkkkkkkkk',
  ];
  const FLAMES = [
    ['.......y........y.......', '......yy.......yo.......', '.....yoy......yoo...y...', '..y..yooy....yoryy..yy..', '..yy.yoroy..yorroy.yoy..', '.yoy.yorrooyyorrroyyoy..', '.yoyyorrrrooyorrrooyory.', 'yoryoorrrrroorrrrrooorry', 'yorrorrrRrrrrrrRrrrorrry', 'orrrrrRRRrrrrrRRRrrrrrro'],
    ['..........y.............', '....y.....yy.......y....', '....yy...yoy......yy....', '...yoy...yooy....yoy..y.', '.y.yooy.yoroy...yooy.yy.', '.yyyoroyyorroy.yorroyyoy', 'yooyorrooorrroyyorrooyoy', 'yorroorrrrrrrooyorrrrorry', 'orrrrrrRrrrrrrrorrRrrrrr', 'rrrrrRRRRrrrrrrrRRRRrrrr'],
    ['....y..............y....', '...yo.......y......yy...', '...yoy.....yy.....yoy...', '..yooy....yoy....yooy...', '..yoroy..yooy.y..yoroy..', '.yorroy..yoroyy.yorrroy.', '.yorrrooyorrooy.yorrrooy', 'yorrrrrooorrrroyorrrrroo', 'orrRrrrrrrrRrrrrrrrRrrrr', 'rrRRRrrrrrRRRrrrrrRRRrrr'],
  ];

  const E = [
    { k: 'gg', n: "GG!", f: 2, fps: 4, d(f) {
      DY = f ? -1 : 0; bit('s'); scan();
      [[8, 10], [9, 9], [10, 10], [13, 10], [14, 9], [15, 10]].forEach(([x, y]) => px(x, y, 'g'));   // occhi felici
      [[9, 12], [10, 13], [11, 13], [12, 13], [13, 13], [14, 12]].forEach(([x, y]) => px(x, y, 'g'));  // sorriso
      DY = 0;
      // pollice in su che sale e scende
      const t = f ? -1 : 0;
      rect(19, 11 + t, 5, 6, 'k'); rect(20, 12 + t, 3, 4, 'y'); rect(20, 7 + t, 3, 5, 'k'); rect(21, 8 + t, 1, 4, 'y'); px(22, 13 + t, 'o'); px(22, 15 + t, 'o');
      if (f) { px(2, 2, 'W'); px(1, 2, 'y'); px(3, 2, 'y'); px(2, 1, 'y'); px(2, 3, 'y'); } else { px(21, 3, 'W'); px(20, 3, 'y'); px(22, 3, 'y'); }
    } },
    { k: 'lol', n: "HEHEHE", f: 2, fps: 8, d(f) {
      DX = f ? 1 : -1; bit('s'); scan();
      [[8, 9], [9, 10], [8, 11], [15, 9], [14, 10], [15, 11]].forEach(([x, y]) => px(x, y, 'c'));       // occhi stretti
      rect(9, 12, 6, 3, 'c'); rect(10, 13, 4, 2, 'k'); rect(11, 14, 2, 1, 'p');                         // bocca spalancata
      px(7, 12 + f, 'c'); px(16, 12 + (1 - f), 'c');                                                     // lacrime dal ridere
      DX = 0;
      const hx = f ? 0 : 17, hy = f ? 0 : 1;                                                              // «HA» che salta da un lato all'altro
      map(['y.y.yyy', 'yyy.y.y', 'y.y.yyy', 'y.y.y.y'], hx, hy);
    } },
    { k: 'cry', n: "Nooo!", f: 3, fps: 6, d(f) {
      bit('b');                                                                                              // schermata blu
      map(['w..w', '....', '.ww.', 'w..w'], 10, 9);                                                          // la faccina :( ruotata
      X.fillStyle = C.w; X.fillRect(7, 8, 1, 1); X.fillRect(7, 10, 1, 1);                                     // due punti
      for (let i = 0; i < 2; i++) { const y = 15 + ((f + i * 2) % 4) * 2; px(6, y, 'c'); px(6, y + 1, 'b'); px(17, y - 1, 'c'); px(17, y, 'b'); }   // lacrime che colano dalla cassa
      const p = [[3, 22], [19, 22], [11, 22]][f]; rect(p[0], p[1], 2, 1, 'c');                              // pozza
    } },
    { k: 'rage', n: "Grrr!", f: 2, fps: 10, d(f) {
      DX = f ? 1 : 0; bit('R'); scan();
      [[7, 8], [8, 9], [9, 10], [16, 8], [15, 9], [14, 10]].forEach(([x, y]) => px(x, y, 'y'));        // sopracciglia a V
      rect(8, 11, 2, 1, 'y'); rect(14, 11, 2, 1, 'y');
      rect(9, 13, 6, 2, 'w'); px(11, 13, 'k'); px(13, 14, 'k'); px(10, 14, 'k');                          // denti stretti
      DX = 0;
      const s = f ? 0 : 1;                                                                                   // sbuffi di vapore
      map(['.mm.', 'mwwm', '.mm.'], 0, s); map(['.mm.', 'mwwm', '.mm.'], 20, 1 - s);
      px(1, 5 + s, 'w'); px(22, 5 + (1 - s), 'w');
    } },
    { k: 'pwned', n: "Pwned!", f: 3, fps: 7, d(f) {
      map(SKULL, 1, 3);
      if (f === 1) {   // glitch: una fascia scivola a destra con un'ombra ciano
        const img = X.getImageData(0, 8, 24, 3); X.clearRect(0, 8, 24, 3); X.putImageData(img, 2, 8);
        X.fillStyle = 'rgba(95,208,224,.75)'; X.fillRect(1, 8, 2, 3);
      } else if (f === 2) {
        const img = X.getImageData(0, 14, 24, 2); X.clearRect(0, 14, 24, 2); X.putImageData(img, -2, 14);
        X.fillStyle = 'rgba(238,79,58,.8)'; X.fillRect(20, 14, 2, 2);
      }
      map(['yyy.y.y.y.yy..y', 'y.y.y.y.y.y.y.y', 'yyy.y.y.y.y..yy', 'y....y.y..y...y'], 4, 20);   // «PWN»
    } },
    { k: 'cool', n: "Facile.", f: 4, fps: 5, d(f) {
      bit('c');                                                                                              // schermo acceso, occhiali neri ben visibili
      rect(7, 9, 10, 1, 'k'); rect(7, 10, 4, 1, 'k'); rect(13, 10, 4, 1, 'k'); rect(8, 11, 2, 1, 'k'); rect(14, 11, 2, 1, 'k');   // occhiali da sole
      const g = [[8, 10], [9, 10], [14, 10], [15, 10]][f]; px(g[0], g[1], 'W'); px(g[0] + 1, g[1] - 1, 'd');                      // riflesso che scorre
      [[10, 13], [11, 13], [12, 13], [13, 12]].forEach(([x, y]) => px(x, y, 'k'));                          // sorrisetto
      X.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 8; y < 15; y += 2) X.fillRect(6, y, 12, 1);
    } },
    { k: 'think', n: "Buffering…", f: 3, fps: 3, d(f) {
      bit('s'); scan();
      rect(8, 9, 2, 2, 'c'); rect(14, 9, 2, 2, 'c'); px(9, 9, 'k'); px(15, 9, 'k');                       // occhi all'insù
      rect(10, 13, 3, 1, 'c');
      [9, 11, 13].forEach((x, i) => px(x + 1, 15, i === f ? 'y' : 'd'));                                   // caricamento
      if (f !== 2) map(['.yyy.', 'y...y', '...y.', '..y..', '.....', '..y..'], 19, 0);                   // punto di domanda
    } },
    { k: 'fire', n: "Tutto ok.", f: 3, fps: 9, d(f) {
      map(FLAMES[f], 0, 4); map(BRICKS, 0, 14);
      if (f === 1) { px(4, 1, 'y'); px(18, 2, 'o'); } else if (f === 2) { px(10, 0, 'y'); px(21, 1, 'y'); } else { px(6, 2, 'o'); }   // scintille
    } },
  ];
  G.EMOTES = E;
  G.drawEmote = (ctx, k, frame) => {
    const e = E.find(x => x.k === k); if (!e) return;
    X = ctx; DX = 0; DY = 0;
    ctx.clearRect(0, 0, 24, 24);
    e.d(((frame | 0) % e.f + e.f) % e.f);
    DX = 0; DY = 0;
  };
})(window.SLC = window.SLC || {});
