# Brief per le slide di Scudo

Fonti lette:
- `CLAUDE.md`, `docs/DESIGN_PILLARS.md`, `docs/CONCEPT.md`;
- il GDD (`docs/manual/index.html`), `docs/design/10-duel.md`, `docs/SPRINT_01_REPORT.md`, `docs/ux/README.md`, `docs/playtest/README.md`;
- le ricerche in `docs/kb/` sulle parti che citano Balatro.

Dove documenti e codice non coincidono, per le regole vale il codice. Ogni numero di questo file è stato letto da `js/data.js` (caricato con Node) o dalle costanti in `js/game/core.js`.

## 1. Meccaniche (con il file da cui vengono)

| Meccanica | Valore nel codice | File |
|---|---|---|
| Tavolo = Cyber Kill Chain, 7 fasi | Ricognizione, Armamento, Consegna, Exploit, Installazione, Comando (C2), Obiettivo | `js/data.js` (`G.PHASES`) |
| 3 turni | Preparazione (fasi 1-3), Intrusione (4-5), Impatto (6-7) | `js/data.js` (`G.TURNS`) |
| Mano, crediti, joker, Resilienza, scarti, mazzo | Mano 5, crediti 4 per turno, joker al massimo 4, Resilienza 3, scarti 3, mazzo 10 | `js/game/core.js:5` |
| Crediti non spesi | Restano da un turno all'altro | `js/game/attack.js` |
| Blocco | Una fase è bloccata se una difesa schierata lì ferma la tecnica vera (`d.x` contiene la tecnica) | `js/game/attack.js` (`resolvePhase`) |
| Punteggio | Copertura parte da 0 e Molt parte da 1. Ogni blocco aggiunge i punti della carta alla Copertura e al Molt +2 (fasi 1-3) o +1 (fasi 4-7). Difesa = Copertura × Molt | `js/game/attack.js` (`award`), `js/game/core.js:41` (`multOf`) |
| Edizioni | Foil +20 Copertura, Olografica +1 Molt per blocco, Certificata costa 1 credito in meno | `js/ui.js` (`ptsOf`, `costOf`), `js/data.js` |
| Vittoria | Difesa ≥ soglia **e** fase 7 bloccata | `js/game/end.js:51` |
| Sconfitta | Un attacco perso costa 1 Resilienza; a 0 la campagna finisce | `js/game/end.js` |
| Riserve e ripiego | L'attaccante bloccato spende una riserva e cambia tecnica. La fase vale solo se una seconda difesa *diversa* ferma il ripiego («Doppio blocco»); in quel caso entrambe le carte danno punti | `js/game/attack.js:270-300` |
| Analisi del SOC | Gira una carta coperta; la prima di ogni turno è gratis, le altre costano 1 credito | GDD 3.1.3, `js/game/attack.js` |
| Missioni dell'Atto I (soglia / riserve) | Valdoria 350/0, San Brivio 300/1, Altamare 450/2, Lumera 450/1, Monteluce 550/2 (boss), Rocca Ardenza 250/3 (boss) | `js/data.js` (`G.FOES`) |
| Contenuti | 28 tecniche (22 nell'Atto I), 26 difese (20 nell'Atto I), 16 joker (11 + 5 dell'Atto II), 3 edizioni | `js/data.js` |
| Modalità | Campagna Atto I e Atto II, Accademia, Operazione del giorno, Sfida a due, Sfida online, Operazione Eclissi (segreta) | `js/game/*.js`, `js/hooks.js` |

### Turno di esempio (per la slide 9), verificato col codice

Missione 1, Valdoria: soglia 350, 0 riserve. Il profilo prevede in fase 1 `scan`, in fase 3 `phish`, in fase 4 `pubexp` e in fase 7 `exfil`.

| Turno | Carta (costo) | Ferma | Copertura | Molt | Difesa |
|---|---|---|---|---|---|
| start | | | 0 | 1 | 0 |
| 1 | Hardening perimetro (2) | Cerca porte aperte, fase 1 | 30 | 1+2 = 3 | 90 |
| 1 | Filtro email (2) | Finta mail con allegato, fase 3 | 70 | 5 | **350** = soglia |
| 2 | Patch management (2) | Falla in un sito, fase 4 | 110 | 6 | 660 |
| 3 | DLP (1) | Dati copiati fuori, fase 7 | 145 | 7 | **1015** |

Risultato: 1015 ≥ 350 e fase 7 bloccata, quindi vittoria. Crediti: nel turno 1 se ne spendono 4 su 4; nel turno 2 restano 2 dopo la Patch; nel turno 3 diventano 6 e se ne spende 1.

## 2. Simboli

### 2a. Elementi della carta (per le slide 7 e 8)

| Icona | Nome | Effetto | Concetto di security |
|---|---|---|---|
| Cerchio ambra con un numero | Costo | Crediti spesi per schierarla | Il budget di sicurezza è limitato |
| `+40` sulla banda blu | Copertura | Punti aggiunti a ogni blocco | Il valore del controllo |
| Tessera chiara con icona rossa | Tessera «ferma» | Tessere uguali: questa difesa ferma quell'attacco | Abbinare la tecnica al controllo (MITRE ATT&CK) |
| 7 quadratini in fondo | Fasi | Accesi dove la carta si schiera | Ogni controllo agisce in punti precisi della kill chain |
| Banda rossa «ATTACCO» con codice | Carta attacco | La tecnica vera della fase | Tecnica ATT&CK (es. T1566.001) |
| Dorso con eclissi | Carta coperta | Fase ancora ignota | Incertezza: non sai cosa userà l'attaccante |
| `Molt +2 / +1` sulla colonna | Molt | Fasi 1-3 valgono il doppio | Fermare presto conviene |
| Pallini «riserve» dell'avversario | Riserva | L'attaccante cambia tecnica | Avversario che si adatta, difesa in profondità |
| Foil / Olo / Cert | Edizione | +20 Copertura / +1 Molt / -1 credito | (solo meccanica di gioco) |
| Timbro «CATENA SPEZZATA» / «VIOLAZIONE» | Esito | Fase 7 bloccata o passata | Interrompere la catena prima dell'obiettivo |

### 2b. Tessere delle tecniche dell'Atto I (icone pixel 8x8 in `G.ICONS`, ingrandite con Scale2x)

| Icona (chiave) | Nome sulla carta | Tecnica ATT&CK | Fase | Chi la ferma |
|---|---|---|---|---|
| cross | Cerca porte aperte | T1595 | 1 | Hardening perimetro |
| eye | Raccoglie nomi e ruoli | T1589 | 1 | Igiene social |
| mail | Finta mail per informazioni | T1598 | 1 | Filtro email, Formazione |
| bug | Malware fatto su misura | T1587.001 | 2 | EDR |
| globe | Sito falso quasi identico | T1583.001 | 2 | Sorveglianza domini |
| crate | Strumenti d'attacco comprati | T1588.002 | 2 | Threat intelligence |
| hook | Finta mail con allegato | T1566.001 | 3 | Filtro email, Formazione |
| usb | Chiavetta infetta | T1091 | 3 | Blocco porte USB, Formazione, Lista applicazioni |
| door | Accesso da internet lasciato aperto | T1133 | 3 | Hardening perimetro, MFA |
| boxin | Aggiornamento infetto | T1195.002 | 3 | Verifica fornitori |
| bolt | Falla in un sito | T1190 | 4 | Patch management |
| file | File con macro dannosa | T1204.002 | 4 | Macro disattivate, Lista applicazioni |
| idcard | Password rubata usata davvero | T1078 | 4 | MFA |
| power | Riparte a ogni accensione | T1547 | 5 | EDR |
| ghost | Account nascosto | T1136 | 5 | Audit account, Privilegi minimi |
| gear | Falso servizio di sistema | T1543.003 | 5 | EDR, Privilegi minimi |
| antenna | Ordini nascosti nel traffico web | T1071.001 | 6 | Proxy con ispezione |
| arrows | Ordini nascosti nei nomi dei siti | T1071.004 | 6 | Monitoraggio DNS |
| screen | Controllo da remoto | T1219 | 6 | Lista applicazioni |
| dollar | Dati cifrati per un riscatto | T1486 | 7 | Backup offline, EDR, Segmentazione |
| boxout | Dati copiati fuori | T1041 | 7 | DLP, Proxy con ispezione |
| flame | Dati cancellati | T1485 | 7 | Backup offline, Segmentazione |

## 3. Design token

| Token | Valore | Fonte |
|---|---|---|
| `--ink` | `#0b1420` (bordi, ombre, notte) | `css/base.css` |
| `--felt` | `#10283a` (tavolo) | |
| `--red` / `--red-hi` | `#a82c1c` / `#ee4f3a` (attaccante) | |
| `--blue` | `#2468c4` (difensore) | |
| `--mustard` | `#ffb000` (attenzione, costo, vittoria) | |
| `--bone` | `#e4ebec` (fondo carta, testo) | |
| `--muted` | `#93aab8` | |
| Regola | «6 colori + 2 grigi, nessun altro colore» | commento in `css/base.css` |
| Font dei titoli | **Tiny5** (pixel) | `--display` |
| Font del testo | **Atkinson Hyperlegible** 400/700 | `--body`, caricato da Google Fonts in `index.html:10` |
| Carta | Fondo bone, bordo `.22em` ink, raggio `.7em`, ombra piena `0 .4em 0 ink`, inclinazione 3D al mouse fino a 8° | `css/carte.css` |
| Box del punteggio | Bordo 3px ink, raggio 8px, ombra `0 4px 0 ink`; Copertura blu, Molt rosso, totale ink che diventa mustard quando vince | `css/base.css`, `css/finale.css` |
| CRT | Scanline 1px ogni 4px, opacità .16 | `.crt` in `css/base.css` |
| Easing | `cubic-bezier(.2,.9,.3,1.3)` (rimbalzo, il più usato), `cubic-bezier(.2,.8,.2,1)` (`--ease-out`) | `css/*` |
| Animazioni da riusare | `deal` (carta da destra ruotata di 30°), `land` 280ms, `stamp` (scala da 2.6 a 1), `bump` 250ms, `hot` (oscillazione ±2°), `quake` 300ms, `reach` (anello mustard 600ms), `enter` 400ms, `holo-*`, `plusup` | `css/finale.css`, `css/pista.css`, `css/base.css`, `css/holo.css`, `css/progress.css` |
| Disegno di carte e scene | `U.blueEl`, `U.redEl`, `U.paintRed`, `G.scenes.*` (rocca, map…), `G.story.portrait`, `G.eclFace` | `js/ui.js`, `js/scenes.js`, `js/story.js`, `js/game/eclissi-face.js` |

## 4. Contraddizioni tra documenti e codice

1. **`DESIGN_PILLARS.md` dice «Not multiplayer»**, ma il codice ha la Sfida a due e la Sfida online. Il documento non è aggiornato.
2. **La sezione «Status» di `CONCEPT.md` dice 20 controlli e 11 joker**, ma il codice ne ha 26 e 16 (Atto II compreso). Il GDD invece è corretto.
3. **Gli screenshot del GDD (`docs/manual/img/title.png`) mostrano la vecchia home.** Per le slide userò catture nuove.
4. **Il trailer mostra «165 × 4 = 660»**: è un numero di scena, non coerente con le regole (con 6 blocchi il Molt sarebbe almeno 8). Nelle slide i conti saranno quelli veri.
5. **Il GDD alla pagina 3.1.4 usa come esempio «165 × 8 = 1320»**: è possibile con le regole, ma non viene da una partita. Nelle slide userò il turno di esempio verificato (sezione 1).

## 5. Informazioni mancanti `[DA CONFERMARE]`

1. **Sketch a mano**: non esiste `docs/sketch/` e nel repo non c'è nessun file di sketch. Nella slide 5 resta un riquadro vuoto finché non mi mandate l'originale.
2. **Numero del gruppo**: nel GDD è «Gruppo # da inserire». I nomi del team ci sono: Cannone, De Giglio, Gadaleta, Giglietto, Zagaria.
3. **CyberChallenge.IT**: non è citata da nessuna parte nei documenti. Il CONCEPT parla solo di Balatro e Locked Shields. Va detto cosa ne abbiamo preso.
4. **Limiti decisi dal team per Claude**: non esiste una sezione apposita. Si possono ricavare dalle regole che il team ha scritto in `CLAUDE.md`, ma vanno confermati:
   - nessun risultato di playtest inventato;
   - punteggi e soglie bloccati fino al test con gli studenti;
   - fatti di sicurezza verificati sulle fonti;
   - lavoro solo su branch, e il merge lo fa il team.
5. **Esempi reali «proposta di Claude → nostra decisione → esito»** trovati nei documenti:
   - `SPRINT_01_REPORT.md`: l'agente ha scritto il controllo «nessuna difesa può fermare entrambe le tecniche». Contraddiceva la regola del gioco ed è stato riscritto in «servono due difese diverse».
   - `10-duel.md`: niente joker nella Sfida a due («Pietro and Claude agree»). Pietro ha scelto l'approccio A, cioè riusare il tavolo della campagna, invece di un tavolo separato.
   - Quale usare va confermato.
6. **«Cosa abbiamo imparato»** per la chiusura non è scritto nei documenti. I prossimi passi invece ci sono: test con 5-8 studenti, poi taratura di soglie e punteggi.
7. **Risultati del playtest**: non esistono ancora. Nelle slide non compariranno numeri di apprendimento; i numeri del simulatore, se usati, saranno marcati SIMULATI.

## 6. Decisioni del team (dopo il brief)

- Sketch: il team ha mandato due disegni (percorso con dado, carte muro). Slide 8 «La prima idea» con la descrizione di Spezza la Catena.
- Claude: niente slide sull'uso di Claude.
- Numero del gruppo e «cosa abbiamo imparato»: tolti dalle slide.
- CyberChallenge.IT: programma italiano di addestramento nazionale in cui si fanno CTF.
- Trailer: una slide di preparazione («il trailer riprende le schermate reali del gioco»), un conto alla rovescia, poi il video.
- Aggiunta una slide sulla Sfida a due e la Sfida online, con i ban.
