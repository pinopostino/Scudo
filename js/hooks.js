/* Scudo, punti di aggancio condivisi (Scudo 3.0).
   Le funzioni nuove (eventi tra missioni, Archivio, Operazione del giorno, Atto II, boss...) vivono in file propri
   e si agganciano al gioco solo da qui, senza modificare a vicenda gli stessi file.

   G.bus      eventi sincroni, solo notifica:      G.bus.on('mission:end', fn); G.bus.emit('mission:end', info)
   G.hooks    passaggi asincroni nel flusso:       G.hooks.add('beforeShop', async ctx => {...})
              run(name, ctx)   esegue tutti i gestori in ordine (await);
              first(name, ctx) si ferma al primo che restituisce un valore vero e lo restituisce.
   G.campaign campagne intercambiabili:            G.campaign.register('act2', { foes, city, story }); G.campaign.use('act2')
              use() sostituisce G.FOES, G.CITY e le parti di G.STORY indicizzate per missione (calls, room, news, channel...).
   G.autoStops fermate extra di ?autotest:         G.autoStops.event = async t => { ... t.log('...') }
   G.titleButton(id, label, fn, o) aggiunge un pulsante alla schermata del titolo (riga #titleExtra).

   Eventi emessi dal gioco (vedi i commenti "hook Scudo 3.0" nei file):
     'title'          {}                                        schermata del titolo mostrata
     'run:start'      { camp, run }                             nuova campagna avviata (anche Atto II e Operazione del giorno)
     'tech:seen'      { k, p, how: 'scout'|'flip'|'resolve' }  una tecnica è scoperta in partita
     'def:placed'     { k, p }                                  una difesa è schierata su una fase
     'scout'          { p, k }                                  analisi del SOC
     'mission:start'  { foe, enc, camp, st: S.enc, run, intel: [fasi note], notes: [testi] }  prima del primo turno; si può modificare st
     'phase'          { p, ok, techs: [k...], byK: [k...], fallback: bool, fallbackStopped: bool, placedK, total, goal }
     'mission:end'    { win, total, goal, reached, enc, camp, foe, result, log, blocked, scouts, credits, jokers, ephemeral }
     'campaign:end'   { win, camp, run }                        dopo il finale, quando appare il riepilogo
     'rank:up', 'achievement', 'xp'                           emessi da profile.js / codex.js (Scudo 3.0), ascoltati da audio.js
   Passaggi (G.hooks):
     'beforeShop'     { enc, win, camp }                        dopo la sala operativa, prima del negozio
     'afterDebrief'   { enc, win, closing, camp }               al clic su "Vai al negozio/Fine"; un gestore che restituisce true prende il controllo
     'ending'         { win, camp }                             finale di campagna; true = finale gestito altrove (es. Atto II)
     'runIntro'       { camp, o }                               intro di una nuova campagna; true = intro gestita (salta quella dell'Atto I) */
     'newCampaign'    { start }                                 clic su Nuova campagna; true = gestito (chiamare ctx.start() dopo), es. tutorial
(function (G) {
  const L = {};
  G.bus = {
    on(n, fn) { (L[n] = L[n] || []).push(fn); },
    emit(n, d) { (L[n] || []).forEach(fn => { try { fn(d || {}); } catch (e) { console.error('[bus ' + n + ']', e); } }); },
  };
  const H = {};
  G.hooks = {
    add(n, fn) { (H[n] = H[n] || []).push(fn); },
    async run(n, ctx) { for (const fn of H[n] || []) { try { await fn(ctx || {}); } catch (e) { console.error('[hook ' + n + ']', e); } } },
    async first(n, ctx) {
      for (const fn of H[n] || []) { try { const r = await fn(ctx || {}); if (r) return r; } catch (e) { console.error('[hook ' + n + ']', e); } }
      return false;
    },
  };

  // Campagne: 'act1' è quella originale, fotografata al primo uso (G.CITY arriva da js/scenes.js).
  const C = {}, PER = ['calls', 'room', 'news', 'channel'];
  let cur = 'act1';
  function snap1() {
    if (C.act1) return;
    const story = {};
    PER.forEach(k => { story[k] = G.STORY[k]; });
    C.act1 = { foes: G.FOES, city: G.CITY, story };
  }
  G.campaign = {
    register(k, def) { snap1(); C[k] = def; },
    has: k => { snap1(); return !!C[k]; },
    get: k => { snap1(); return C[k || cur]; },
    get current() { return cur; },
    use(k) {
      snap1();
      const c = C[k] || C.act1;
      cur = C[k] ? k : 'act1';
      G.FOES = c.foes;
      if (c.city) G.CITY = c.city;
      PER.forEach(p => { G.STORY[p] = (c.story && c.story[p]) || (cur === 'act1' ? C.act1.story[p] : []); });
      return cur;
    },
  };

  G.autoStops = {};

  G.titleButton = (id, label, fn, o) => {
    const row = document.getElementById('titleExtra');
    if (!row || document.getElementById(id)) return null;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn' + (o && o.cls ? ' ' + o.cls : ''); b.id = id; b.textContent = label;
    if (o && o.hidden) b.hidden = true;
    b.addEventListener('click', fn);
    row.appendChild(b);
    return b;
  };
})(window.SLC);
