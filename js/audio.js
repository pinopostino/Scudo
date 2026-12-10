/* Audio sintetizzato con Web Audio, senza file esterni: effetti e colonna sonora chiptune.
   Canali: pulse (square), triangolo, rumore (hat, rullante) e cassa (triangolo/seno con pitch che scende).
   Scheduler con lookahead: setTimeout ~25 ms + tempo del AudioContext, nodi creati per nota e lasciati al GC.
   Tracce: title (= 'cut'), prep, shop, attack, finale. In attack le percussioni crescono con il punteggio. */
(function (G) {
  let ac = null, master = null, arpBus = null, noiseBuf = null;
  let sfx = true, mus = false, timer = null, fast = false, cur = 'cut', unlocked = false;
  let step = 0, next = 0, intens = 0, fillNow = false;
  const AHEAD = .12, TICK = 25, LEVEL = .18;
  const mq = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)'); } catch (e) { return null; } })();
  const calm = () => !!(mq && mq.matches) || !!(G.ui && G.ui.calm);

  // ---- Un gesto dell'utente sblocca l'audio: prima non creiamo mai l'AudioContext. ----
  ['pointerdown', 'keydown', 'touchstart', 'click'].forEach(ev => { try { addEventListener(ev, () => { unlocked = true; }, { capture: true, passive: true }); } catch (e) {} });
  const gesture = () => unlocked || !!(navigator.userActivation && navigator.userActivation.hasBeenActive);

  function ctx() {
    if (!ac && !gesture()) return null;
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = mus ? level() : 0; master.connect(ac.destination);
        arpBus = ac.createGain(); arpBus.gain.value = 1; arpBus.connect(master);
        const dl = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain();   // eco unico per gli arpeggi
        dl.delayTime.value = .3; fb.gain.value = .32; wet.gain.value = .35;
        arpBus.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(master);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { ac = null; }
    return ac;
  }
  const level = () => LEVEL * (calm() ? .75 : 1);

  // ---- Effetti (invariati) ----
  function tone(freq, dur, type, vol) {
    const a = ctx(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t); o.stop(t + dur);
  }
  function blip(freq, dur, type, vol) {
    if (sfx) tone(freq || 440, dur || .09, type || 'square', vol || .05);
  }
  function boom() {
    if (!sfx) return;
    tone(62, 1.4, 'sine', .14); tone(124, .9, 'triangle', .05); tone(31, 1.6, 'sine', .1);
  }

  // ---- Strumenti chiptune (dest = nodo di uscita, t = tempo AudioContext) ----
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  function voice(type, m, t, dur, vol, dest, pluck) {
    const o = ac.createOscillator(), g = ac.createGain(), e = t + dur;
    o.type = type; o.frequency.value = hz(m);
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + .008);
    if (pluck) g.gain.exponentialRampToValueAtTime(Math.max(vol * .25, .0002), t + Math.min(dur, .22));
    else g.gain.setValueAtTime(vol * .85, t + dur * .7);
    g.gain.exponentialRampToValueAtTime(.0001, e);
    o.connect(g).connect(dest); o.start(t); o.stop(e + .02);
  }
  function noise(t, dur, vol, ftype, freq) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = ftype; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f).connect(g).connect(master); s.start(t, Math.random() * .5, dur + .02);
  }
  function sweep(type, f0, f1, t, dur, vol, dest) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * .7);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .02);
  }
  const kick = (t, v) => sweep('triangle', 150, 42, t, .17, v, master);
  const snare = (t, v) => { noise(t, .11, v, 'highpass', 1800); sweep('triangle', 220, 140, t, .08, v * .6, master); };
  const hat = (t, v, open) => noise(t, open ? .09 : .03, v, 'highpass', 7000);

  // ---- Composizione. Note come 'c#5:4' (nome, ottava, durata in sedicesimi); '.:n' = pausa; 16 sedicesimi per battuta. ----
  const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  function bar(str) {
    const out = new Array(16).fill(null); let s = 0;
    str.trim().split(/\s+/).forEach(tok => {
      const [nm, d] = tok.split(':'), n = +d || 1;
      if (nm !== '.') out[s] = { m: 12 * (+nm.slice(-1) + 1) + NOTE[nm[0]] + (nm.length > 2 ? (nm[1] === '#' ? 1 : -1) : 0), d: n };
      s += n;
    });
    return out;
  }
  const TONES = { M: [0, 4, 7], m: [0, 3, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10] };
  const chordTone = (q, k) => { const t = TONES[q]; return t[k % t.length] + 12 * ((k / t.length) | 0); };
  // Chord: [radice MIDI, qualita']. bass: 0 pausa, 1 radice, 2 ottava sopra, 3 quinta.
  function make(o) {
    o.lead = o.lead.map(bar); o.bars = o.prog.length;
    o.bassD = o.bass.map((k, i) => { if (!k) return 0; let n = 1; while (i + n < 16 && !o.bass[i + n]) n++; return n; });
    return o;
  }
  const P = (...a) => a.map(x => [x[0], x[1]]);
  const TRACKS = {
    // Notturno lunare, La minore con Sol# sull'accordo di Mi: eclissi, mistero.
    title: make({
      bpm: 78, lw: 'triangle', lv: .22, pluck: false, aw: 'triangle', av: .07, bw: 'triangle', bv: .22,
      prog: P([57, 'm'], [57, 'm'], [53, 'M'], [52, 'M'], [57, 'm'], [50, 'm'], [53, 'M'], [52, 'M'], [57, 'm'], [53, 'M'], [48, 'M'], [55, 'M'], [53, 'M'], [50, 'm'], [52, 'M'], [52, 'M']),
      lead: ['e5:6 d5:2 c5:4 .:4', 'a4:4 c5:4 e5:8', 'f5:6 e5:2 c5:4 .:4', 'b4:4 g#4:4 e5:8', 'e5:6 d5:2 c5:4 a4:4', 'd5:4 f5:4 a5:4 f5:4', 'c5:4 a4:4 f4:8', 'b4:8 g#4:4 .:4',
        'a5:6 g5:2 e5:4 c5:4', 'f5:6 e5:2 c5:8', 'e5:4 g5:4 c6:8', 'd5:6 b4:2 g4:8', 'a5:4 f5:4 c5:4 a4:4', 'f5:6 d5:2 a4:8', 'g#5:4 e5:4 b4:4 g#4:4', 'b4:12 .:4'],
      arp: [0, -1, 1, -1, 2, -1, 4, -1, 3, -1, 2, -1, 1, -1, 0, -1],
      bass: [1, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0],
    }),
    // Briefing: calma tattica, Re minore, pizzichi di quadra e hat leggero in controtempo.
    prep: make({
      bpm: 92, lw: 'square', lv: .1, pluck: true, aw: 'triangle', av: .06, bw: 'triangle', bv: .22,
      prog: P([50, 'm7'], [50, 'm7'], [46, 'M7'], [46, 'M7'], [55, 'm7'], [55, 'm7'], [57, 'M'], [57, 'M'], [50, 'm7'], [46, 'M7'], [53, 'M'], [48, 'M'], [55, 'm7'], [50, 'm7'], [57, 'M'], [57, 'M']),
      lead: ['a4:3 .:1 d5:3 .:1 f5:4 e5:4', 'd5:6 .:2 a4:8', 'd5:3 .:1 f5:3 .:1 a5:4 g5:4', 'f5:8 .:8', 'g4:3 .:1 bb4:3 .:1 d5:4 c5:4', 'bb4:6 .:2 d5:8', 'e5:3 .:1 c#5:3 .:1 a4:8', 'e5:4 d5:4 c#5:4 .:4',
        'f5:4 e5:4 d5:4 a4:4', 'd5:4 f5:4 a5:4 g5:4', 'a4:4 c5:4 f5:8', 'g5:4 e5:4 c5:8', 'bb4:4 d5:4 g5:4 f5:4', 'd5:8 a4:4 f4:4', 'c#5:4 e5:4 a5:4 g5:4', 'e5:6 c#5:2 a4:8'],
      arp: [0, -1, -1, -1, 1, -1, -1, -1, 2, -1, -1, -1, 1, -1, -1, -1],
      bass: [1, 0, 0, 0, 0, 0, 2, 0, 1, 0, 0, 0, 3, 0, 2, 0],
      dr: { h: [2, 6, 10, 14], hv: .035 },
    }),
    // Negozio: Do maggiore, piu' vivace e luminoso (ma sempre ordinato).
    shop: make({
      bpm: 104, lw: 'square', lv: .1, pluck: true, aw: 'triangle', av: .06, bw: 'triangle', bv: .22,
      prog: P([48, 'M'], [57, 'm'], [53, 'M'], [55, 'M'], [48, 'M'], [57, 'm'], [50, 'm'], [55, 'M'], [48, 'M'], [53, 'M'], [55, 'M'], [52, 'm'], [57, 'm'], [50, 'm'], [55, 'M'], [48, 'M']),
      lead: ['e5:4 g5:4 c6:4 g5:4', 'e5:4 a5:4 e5:4 c5:4', 'f5:4 a5:4 c6:4 a5:4', 'g5:8 d5:4 b4:4', 'e5:4 d5:4 c5:4 e5:4', 'c5:4 e5:4 a4:8', 'd5:4 f5:4 a5:4 f5:4', 'g5:6 f5:2 d5:8',
        'c5:3 e5:1 g5:4 e5:4 c5:4', 'a5:4 f5:4 c5:8', 'b4:4 d5:4 g5:8', 'g5:4 e5:4 b4:8', 'a4:4 c5:4 e5:4 a5:4', 'f5:4 d5:4 a4:8', 'g5:4 b5:4 d6:4 b5:4', 'c6:12 .:4'],
      arp: [0, -1, 1, -1, 2, -1, 1, -1, 0, -1, 1, -1, 2, -1, 1, -1],
      bass: [1, 0, 0, 2, 0, 0, 3, 0, 1, 0, 0, 2, 0, 0, 3, 0],
      dr: { h: [0, 2, 4, 6, 8, 10, 12, 14], hv: .03, k: [0, 8], kv: .13 },
    }),
    // Attacco: La minore a 138 bpm, ostinato di sedicesimi; le percussioni arrivano con l'intensita'.
    attack: make({
      bpm: 138, lw: 'square', lv: .11, pluck: true, aw: 'triangle', av: 0, bw: 'square', bv: .12,
      prog: P([57, 'm'], [57, 'm'], [53, 'M'], [55, 'M'], [57, 'm'], [57, 'm'], [53, 'M'], [52, 'M'], [50, 'm'], [50, 'm'], [53, 'M'], [55, 'M'], [57, 'm'], [53, 'M'], [52, 'M'], [52, 'M']),
      lead: ['a4:2 c5:2 e5:2 c5:2 a4:2 c5:2 e5:4', 'a4:2 c5:2 e5:2 a5:2 g5:4 e5:4', 'f4:2 a4:2 c5:2 a4:2 f4:2 a4:2 c5:4', 'g4:2 b4:2 d5:2 b4:2 g4:2 b4:2 d5:4',
        'a4:2 c5:2 e5:2 c5:2 a4:2 c5:2 e5:4', 'e5:2 a5:2 e5:2 c5:2 e5:4 a4:4', 'a5:2 f5:2 c5:2 f5:2 a5:4 c6:4', 'g#4:2 b4:2 e5:2 b4:2 g#4:2 b4:2 e5:2 g#5:2',
        'd5:2 f5:2 a5:2 f5:2 d5:2 f5:2 a5:4', 'd5:2 a4:2 d5:2 f5:2 e5:4 d5:4', 'c5:2 f5:2 a5:2 f5:2 c5:2 f5:2 a5:4', 'd5:2 g5:2 b5:2 g5:2 d5:2 g5:2 b5:4',
        'e5:2 c5:2 a4:2 c5:2 e5:2 a5:2 c6:4', 'a5:4 f5:4 c5:4 a4:4', 'g#5:2 e5:2 b4:2 e5:2 g#5:2 b5:2 e6:4', 'b5:8 g#5:4 e5:4'],
      arp: null,
      bass: [1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0],
    }),
    // Finale: Re maggiore con il Sol minore preso in prestito: trionfo con una nota di malinconia.
    finale: make({
      bpm: 88, lw: 'triangle', lv: .24, pluck: false, aw: 'triangle', av: .06, bw: 'triangle', bv: .24,
      prog: P([50, 'M'], [57, 'M'], [47, 'm'], [55, 'M'], [50, 'M'], [57, 'M'], [55, 'M'], [55, 'm'], [47, 'm'], [55, 'M'], [50, 'M'], [57, 'M'], [55, 'M'], [55, 'm'], [50, 'M'], [50, 'M']),
      lead: ['a5:6 f#5:2 d5:4 a4:4', 'e5:6 c#5:2 a4:8', 'd5:4 f#5:4 b5:8', 'b5:6 a5:2 g5:8', 'a5:6 f#5:2 d6:8', 'c#6:4 a5:4 e5:8', 'd5:4 g5:4 b5:4 d6:4', 'bb5:6 a5:2 g5:8',
        'b5:4 a5:4 f#5:8', 'g5:4 b5:4 d6:8', 'f#5:4 a5:4 d6:4 a5:4', 'e5:4 a5:4 c#6:8', 'b5:6 a5:2 g5:8', 'g5:4 bb5:4 d6:4 c6:4', 'd6:8 a5:4 f#5:4', 'd6:12 .:4'],
      arp: [0, -1, 1, -1, 2, -1, 4, -1, 3, -1, 2, -1, 1, -1, 0, -1],
      bass: [1, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 2, 0, 0, 0],
      dr: { k: [0, 8], kv: .14, s: [4, 12], sv: .05 },
    }),
    // Operazione Eclissi (js/game/eclissi.js): Re frigio, lento, cassa a battito di cuore e basso a dente di sega.
    dark: make({
      bpm: 66, lw: 'triangle', lv: .2, pluck: false, aw: 'square', av: .028, bw: 'sawtooth', bv: .08,
      prog: P([50, 'm'], [51, 'M'], [50, 'm'], [48, 'm'], [46, 'M'], [45, 'M'], [50, 'm'], [51, 'M']),
      lead: ['d5:8 .:4 eb5:4', 'd5:4 .:4 a4:8', 'f5:6 eb5:2 d5:8', 'c5:4 eb5:4 g4:8', 'bb4:8 a4:4 .:4', 'c#5:6 e5:2 a4:8', 'd5:4 f5:4 a5:4 g#5:4', 'a5:12 .:4'],
      arp: [0, -1, -1, 1, -1, -1, 2, -1, -1, 1, -1, -1, 0, -1, -1, -1],
      bass: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      dr: { k: [0, 3], kv: .15 },
    }),
    // Eclissi all'attacco: ostinato frigio a 132 bpm, cassa dritta.
    darkatk: make({
      bpm: 132, lw: 'square', lv: .09, pluck: true, aw: 'triangle', av: 0, bw: 'sawtooth', bv: .07,
      prog: P([50, 'm'], [50, 'm'], [48, 'm'], [46, 'M'], [50, 'm'], [51, 'M'], [48, 'm'], [45, 'M']),
      lead: ['d4:2 d4:2 eb4:2 d4:2 d4:2 d4:2 f4:2 eb4:2', 'd4:2 d4:2 eb4:2 d4:2 g4:2 f4:2 eb4:2 d4:2', 'c4:2 c4:2 d4:2 c4:2 c4:2 c4:2 eb4:2 d4:2', 'bb3:2 bb3:2 c4:2 bb3:2 a3:2 bb3:2 c#4:2 e4:2',
        'd5:2 d4:2 eb5:2 d4:2 f5:2 d4:2 eb5:2 d4:2', 'g5:2 d4:2 f5:2 d4:2 eb5:2 d4:2 d5:2 d4:2', 'c5:2 c4:2 eb5:2 c4:2 g5:2 c4:2 f5:2 eb5:2', 'e5:4 c#5:4 a4:4 g#4:2 a4:2'],
      arp: null,
      bass: [1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0],
      dr: { k: [0, 4, 8, 12], kv: .12, s: [4, 12], sv: .05, h: [2, 6, 10, 14], hv: .025 },
    }),
  };
  const ALIAS = { cut: 'title', title: 'title', prep: 'prep', shop: 'shop', attack: 'attack', finale: 'finale' };
  // hook Scudo 3.0: con l'umore 'eclissi' ogni traccia diventa la sua versione cattiva.
  const DARK = { title: 'dark', prep: 'dark', shop: 'dark', attack: 'darkatk', finale: 'dark' };
  let mood = '';
  const trackOf = name => TRACKS[mood === 'eclissi' ? DARK[ALIAS[name]] : ALIAS[name]];

  // Un passo (sedicesimo) della traccia, programmato al tempo t.
  function play(T, st, t) {
    const b = ((st / 16) | 0) % T.bars, s = st % 16, ch = T.prog[b], sd = 60 / T.bpm / 4 * (fast ? .78 : 1);
    const L = T.lead[b][s];
    if (L) voice(T.lw, L.m, t, L.d * sd * .92, T.lv, master, T.pluck);
    const k = T.bass[s];
    if (k) voice(T.bw, ch[0] - 12 + (k === 2 ? 12 : k === 3 ? 7 : 0), t, T.bassD[s] * sd * .85, T.bv, master);
    if (T.arp && T.arp[s] >= 0) voice(T.aw, ch[0] + 12 + chordTone(ch[1], T.arp[s]), t, sd * 1.8, T.av, arpBus, true);
    if (T === TRACKS.attack) return attackDrums(b, s, t);
    const d = T.dr; if (!d) return;
    if (d.h && d.h.includes(s)) hat(t, d.hv);
    if (d.k && d.k.includes(s)) kick(t, d.kv);
    if (d.s && d.s.includes(s)) snare(t, d.sv);
  }
  // Livello adattivo: 0 solo melodia e basso, >.5 hat, >.8 rullante e cassa, >=1 un fill ogni 4 battute.
  function attackDrums(b, s, t) {
    const i = calm() ? Math.min(intens, .79) : intens;
    if (i > .5 && s % 2 === 0) hat(t, .03 + .03 * i, s === 14);
    if (i > .8) { if (s % 4 === 0) kick(t, .13); if (s === 4 || s === 12) snare(t, .06); }
    if (i >= 1 && !calm() && s >= 12 && (b % 4 === 3 || fillNow)) { snare(t, .035 + (s - 12) * .012); if (s === 15) fillNow = false; }
  }

  function sched() {
    clearTimeout(timer); timer = null;
    if (!mus || !ac) return;
    const T = trackOf(cur), now = ac.currentTime;
    if (next < now - .1) next = now + .05;   // scheda in background: riallinea invece di recuperare a raffica
    while (next < now + AHEAD) {
      play(T, step, next);
      next += 60 / T.bpm / 4 * (fast ? .78 : 1); step++;
    }
    timer = setTimeout(sched, TICK);
  }
  function start() {
    const a = ctx(); if (!a) return;
    master.gain.cancelScheduledValues(a.currentTime); master.gain.setTargetAtTime(level(), a.currentTime, .05);
    step = 0; next = a.currentTime + .08; sched();
  }
  function stop() {
    clearTimeout(timer); timer = null;
    if (ac && master) { master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(0, ac.currentTime, .03); }
  }

  // ---- Stinger: brevi risposte musicali, sono effetti (rispettano l'interruttore effetti). ----
  const STING = {
    block:       (t, d) => { voice('triangle', 76, t, .14, .05, d); voice('triangle', 83, t + .09, .26, .05, d); },
    breach:      (t, d) => { voice('triangle', 52, t, .4, .06, d); voice('triangle', 46, t + .12, .6, .06, d); noise(t, .2, .03, 'lowpass', 600); },
    rankup:      (t, d) => { [72, 76, 79, 84, 88].forEach((m, i) => { voice('square', m, t + i * .09, .16, .035, d, true); voice('triangle', m - 12, t + i * .09, .2, .05, d); }); voice('triangle', 91, t + .5, .7, .05, d); },
    achievement: (t, d) => { [88, 95].forEach((m, i) => { voice('triangle', m, t + i * .12, .5, .05, d, true); voice('sine', m + 12, t + i * .12, .4, .02, d, true); }); },
    // Operazione Eclissi: il nastro che rallenta, il disturbo, il lucchetto che si chiude, la città che si spegne.
    tapestop:    (t, d) => { sweep('sawtooth', 420, 38, t, .9, .05, d); sweep('triangle', 210, 30, t, 1, .07, d); },
    glitch:      (t, d) => { for (let i = 0; i < 6; i++) voice('square', 30 + Math.random() * 60, t + i * .05, .04, .03, d); noise(t, .3, .04, 'bandpass', 2400); },
    lock:        (t, d) => { voice('square', 33, t, .08, .06, d); voice('square', 28, t + .09, .3, .06, d); noise(t, .12, .05, 'lowpass', 900); },
    blackout:    (t, d) => { sweep('triangle', 180, 36, t, 1.4, .08, d); voice('sawtooth', 38, t + .2, 1.2, .04, d); },
  };
  function stinger(name) {
    if (!sfx || !STING[name]) return;
    const a = ctx(); if (!a) return;
    try { STING[name](a.currentTime + .02, a.destination); } catch (e) {}
  }

  G.audio = {
    blip, boom, stinger,
    setSfx(v) { sfx = v; },
    isSfx() { return sfx; },
    music(v) { mus = v; if (v) start(); else stop(); },
    isMusic() { return mus; },
    tempo(isFast) { fast = isFast; },
    track(name) { if (ALIAS[name] && name !== cur) { const was = trackOf(cur); cur = name; if (trackOf(name) !== was) { step = 0; fillNow = false; } } },
    mood(m) { if (m !== undefined && m !== mood) { mood = m; step = 0; fillNow = false; } return mood; },   // hook Scudo 3.0: Operazione Eclissi
    currentTrack() { return cur; },
    intensity(x) { if (x !== undefined) intens = Math.max(0, Math.min(1, +x || 0)); return intens; },
  };

  if (G.bus && G.bus.on) {
    G.bus.on('mission:start', () => { intens = 0; fillNow = false; });
    G.bus.on('phase', e => {
      const was = intens;
      if (e.goal > 0) intens = Math.max(0, Math.min(1, e.total / e.goal));
      if (was < 1 && intens >= 1) fillNow = true;
      if (mus && sfx) stinger(e.ok ? 'block' : 'breach');
    });
    G.bus.on('rank:up', () => stinger('rankup'));
    G.bus.on('achievement', () => stinger('achievement'));
  }
  if (G.hooks && G.hooks.add) G.hooks.add('ending', async () => { G.audio.track('finale'); return false; });
})(window.SLC);
