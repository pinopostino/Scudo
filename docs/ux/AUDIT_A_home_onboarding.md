# Audit A1 · Home, primi 10 minuti, introduzione delle regole, navigazione

Branch `ux/clarity`. Giocato con Playwright (Chrome) a 1280x800 e a 360x740 (`is_mobile`, `has_touch`), profilo vuoto e profilo avanzato (salvataggio a metà missione 1 + Atto II sbloccato). Gli screenshot citati stanno nello scratchpad della sessione (`auditA/`), non nel repo. Deckbuilding, negozio, archivio e gergo in generale sono in `AUDIT_B_deck_loop.md`: qui compaiono solo dove bloccano i primi 10 minuti.

## Perché la gente non ci gioca

1. Sul laptop 1280x800 la home non mostra nessuno dei suoi 8 pulsanti senza scorrere. Su telefono ne mostra 8-11 tutti uguali, e Marta non sa quale toccare.
2. Prima di poter giocare una carta servono circa 96 secondi di scene e 4 "Salta" diversi. Poi arriva un briefing di circa 245 parole con 7 termini di gioco mai spiegati e 10 carte su 14 da scegliere a mano.
3. Al primo turno sul laptop la mano è fuori dallo schermo, e l'unico pulsante giallo visibile è "Avanza". Avanza fa perdere 3 fasi senza chiedere conferma.
4. In tutta la campagna non c'è un "Menu", un "Indietro" o un "Home": si esce solo ricaricando la pagina, e il tasto Indietro del browser chiude il gioco.
5. Le regole arrivano come muri di testo: 475 parole in "Come si gioca", 167 nel popup della missione 2. Il Turno di prova con Nico è il modello giusto (una frase, un gesto) e va esteso, non rifatto.

## Numeri misurati

| Schermata | Pulsanti | Parole visibili | Termini nuovi | Note |
|---|---|---|---|---|
| BIOS (solo primo avvio) | 1 (Salta) | ~40 | kill-chain, mitre-attack, soc, ATDT | `p_01_boot_4s.png`, "Tocca per saltare" ok |
| Home, profilo vuoto, 1280x800 | 8 + badge profilo | ~35 | Quartier generale, Archivio MITRE | **0 pulsanti sopra la piega**, `d_02_title.png` (startBtn a y=807) |
| Home, profilo vuoto, 360x740 | 8 + badge | ~35 | idem | `p_02_title.png` |
| Home, profilo avanzato, 360x740 | 10 + badge | ~40 | Atto II | 2 pulsanti gialli + Atto II bordato giallo; ultima riga tagliata (y 714-773 > 740), `p_80b_title_progressed.png` |
| Offerta "Prima volta?" | 2 | 17 | - | buona, `d_10_tutoffer.png` |
| Intro + chiamata + cutscene missione | 1 (Salta) per scena | ~120 | Scudo, risposta agli incidenti | 6 s → 54 s intro, 3 tocchi per la chiamata, ~36 s cutscene missione: **briefing a 96 s** |
| Briefing missione 1, 1280x800 | 10 chip + 14 carte + 2 | ~245 | Resilienza, Fondi, Collezione, Soglia, Riserve, Fasi note, mazzo + 7 fasi + 10 tecniche | "Inizia l'attacco" a y=1083 (desktop) e y=2218 (telefono, 3 schermate) |
| Primo turno d'attacco, 1280x800 | 6 + 7 caselle + 7 carte coperte | ~221 | Copertura, Molt, Difesa, Crediti, SOC, Scarta, Joker, ATT&CK, T-id | **nessuna carta della mano nel viewport**, `d_44_attack_turn1.png` |
| Debrief (sconfitta) | 1 (Vai al negozio) + 7 "Guarda l'attacco" | ~310 | T-id, backdoor, esfiltrati | coperto prima dalla Gazzetta, `d_60_debrief.png` |
| Come si gioca | 2 | **475** | ~20 | ~4 schermate su telefono, `p_90_rules.png` |
| Popup missione 2 | 1 | **167** | riserve, ripiego, SOC | `d_91_rulepopup_m2.png` |
| Scheda boss | 1 | 64-68 | MITRE T1070 | buona, `p_95_boss_gru.png` |

Tempo alla prima carta giocata: senza saltare, circa 96 s fino al briefing, poi almeno 10 tocchi per il mazzo, "Inizia" e 2 tocchi per schierare: oltre i 110 s e più di 20 tocchi. Saltando tutto: 6 tocchi e 6 s fino al briefing, 19 tocchi fino alla prima carta schierata. L'obiettivo di `onboarding-virality` è sotto i 60 s su telefono.

## Problemi

### [S1] H1 - Sul laptop la home non mostra nessun pulsante
Dove: home / `css/cutscene.css:3` (`.cutbox` usa `calc((100vh - 230px) * 16 / 9)`), `index.html:103-112`
Cosa vede Marta: a 1280x800 vede l'illustrazione 960x540, il logo, la frase e la barra XP. Tutti gli 8 pulsanti stanno sotto la piega: `Nuova campagna` a y=807, la seconda riga a y=848 (`d_02_title.png`). Per vederli deve scorrere dentro l'overlay (`d_03_title_scrolled.png`).
Perché è un problema: se all'apertura non c'è niente da cliccare, molti non pensano a scorrere e chiudono la scheda.
Fix proposto: quando il titolo è aperto, calcolare la larghezza del box con `calc((100vh - 430px) * 16 / 9)` (una classe `.cut.titlemode`), così l'illustrazione si rimpicciolisce e i pulsanti salgono. Test: a 1280x800 e a 1366x768, `#startBtn.getBoundingClientRect().bottom <= innerHeight`.
Da non rompere: l'animazione della città e della luna sul titolo.

### [S1] H2 - Troppi pulsanti nella home, nessuno davvero primario
Dove: home / `index.html:107-112`, `js/hooks.js:74` (`G.titleButton`), `js/game/profileui.js:795-796`, `js/story.js:520-526`, `js/game/codex.js:326`, `js/game/daily.js:293`, `js/i18n/lang-ui.js:19`, `js/game/act2.js:51`
Cosa vede Marta: su profilo vuoto i pulsanti sono 8 più il badge del profilo (Nuova campagna, Come si gioca, Quartier generale, Profilo, Crediti, Archivio MITRE, Operazione del giorno, English). Su profilo avanzato diventano 10 più il badge, e ci sono tre evidenziazioni gialle in concorrenza (Continua, Nuova campagna, Atto II). Su 360x740 l'ultima riga è tagliata (`p_80b_title_progressed.png`). Su profilo vuoto compaiono già Quartier generale, Profilo e la barra "Stagista 0/100 XP", che non hanno senso prima di aver giocato (`p_02_title.png`).
Perché è un problema: con 9-11 scelte di pari peso la home non dice "tocca qui", e Marta esita o tocca a caso.
Fix proposto: un solo pulsante primario: "Continua · missione N" se c'è un salvataggio, altrimenti "Nuova campagna". Sotto, due secondari: "Come si gioca" e "Altro". "Altro" apre un foglio con Quartier generale, Profilo, Archivio MITRE, Operazione del giorno, Atto II, Riconoscimenti ed English. Con un salvataggio, "Nuova campagna" passa in "Altro" (la conferma di sovrascrittura resta). Sul profilo vuoto, nascondere barra XP, QG, Profilo, Archivio e Operazione del giorno finché la missione 1 non è finita (opzione `G.titleButton(..., { after: 'm1' })`). Test: al massimo 3 pulsanti visibili sul titolo a 360x740 e a 1280x800, e un solo `.btn.primary`.
Da non rompere: la conferma "Ricominciare da capo?" (`js/game/boot.js:78`) e il popup "Atto II sbloccato".

### [S2] H10 - Il tavolo di gioco vive sotto il titolo: Tab e scroll lo raggiungono
Dove: home / `index.html:36-91` (il `main#table` resta nel DOM sotto `.cut`, fixed); `js/game/boot.js:61-71`
Cosa vede Marta: a 360x740 il documento è alto 1024 px sotto un overlay alto 740. Nella cattura a pagina intera, sotto il titolo compare il pannello di gioco "Crediti 0 · Avanza · Scarta · Come funziona · Effetti attivi · Musica · CRT" (`p_05_title_fullpage.png`). Nell'emulazione Playwright, con lo swipe touch e con lo scroll del documento, l'overlay restava coperto; il problema è confermato dalla cattura a pagina intera e dall'ordine del Tab. Da tastiera, i primi 13 Tab passano su controlli invisibili (Regole, 7 "+", 2 "!", Effetti, Musica, CRT) prima di arrivare ai pulsanti del titolo (verifica `s12.py`).
Perché è un problema: interfaccia di un'altra schermata che trapela e focus perso; per screen reader e tastiera la home è inutilizzabile.
Fix proposto: in `title()` impostare `el.table.inert = true` e `document.body.classList.add('ontitle')` con `body.ontitle { overflow: hidden }`, da togliere in `begin()` e `closeTitle()`. Test: sul titolo il primo Tab va su Continua o Nuova campagna, e `document.documentElement.scrollHeight === innerHeight`.
Da non rompere: nulla.

### [S3] H8 - "Crediti" vuol dire due cose
Dove: home `js/story.js:523` (titoli di coda) contro tavolo `index.html:71` (valuta del turno)
Cosa vede Marta: sul titolo "Crediti" apre i titoli di coda; al primo turno "Crediti 4" è la valuta per schierare.
Perché è un problema: stessa parola per due cose diverse, proprio nel primo minuto.
Fix proposto: rinominare il pulsante del titolo in "Riconoscimenti" e spostarlo in "Altro". Test: `G.t("Crediti")` usato solo per la valuta.
Da non rompere: la scena dei titoli di coda.

### [S1] H1 - 96 secondi e 4 "Salta" prima del briefing
Dove: `js/story.js` (BIOS, solo al primo avvio), `js/game/boot.js:36-45` (intro, 5 inquadrature), `js/game/boot.js:22` (`G.story.call` + `missionShots`)
Cosa vede Marta: senza toccare nulla, l'intro va da 6 s a 54 s, la chiamata di Alba chiede 3 tocchi (`d_224_flow.png`), poi la cutscene della missione dura circa 36 s: il briefing arriva a 96 s (`run_d_noskip.txt`). Se vuole saltare deve trovare quattro "Salta" diversi (BIOS, intro, chiamata, missione). Sono 6 tocchi in tutto.
Perché è un problema: `onboarding-virality` chiede la prima carta entro 60 s; qui a 60 s Marta sta ancora ascoltando Alba.
Fix proposto: il primo "Salta" dopo "Nuova campagna" chiede una volta sola "Saltare tutta l'introduzione?", con i pulsanti [Solo questa scena] [Tutta, vai al briefing]. "Tutta" imposta un flag che salta chiamata e cutscene della missione 1. Le scene restano disponibili, per esempio con un "Rivedi l'introduzione" in "Altro". Test: da "Nuova campagna" al briefing con al massimo 2 tocchi sullo skip; senza tocchi la sequenza resta identica.
Da non rompere: le cutscene, la chiamata e la musica; nessuna scena viene tolta.

### [S3] H8 - "Salta" cambia posto e dimensione
Dove: `index.html:117` (cutscene, in basso a destra), `js/story.js:116` (scene, in alto a destra)
Cosa vede Marta: nella cutscene "Salta" è 54x28 px in basso a destra sotto il testo (`d_215_flow.png`); nella chiamata e nel BIOS è in alto a destra (`d_224_flow.png`, `d_01_boot_1s.png`).
Perché è un problema: deve ricercare il comando a ogni scena, e 28 px sono sotto i 44 px di bersaglio minimo.
Fix proposto: "Salta" sempre in alto a destra, alto almeno 44 px, anche in `.cutfoot`. Test: stessa `getBoundingClientRect()` del pulsante (a ±8 px) in cutscene e nelle scene della storia, altezza ≥ 44.
Da non rompere: il tocco sullo schermo che fa avanzare la riga.

### [S3] H7 - Chi sono io?
Dove: `js/data.js:107` (chiamata) contro `G.STORY.intro[2]` ("Da oggi guidi Scudo")
Cosa vede Marta: l'intro le dice "Da oggi guidi Scudo". Poi chiama "Alba Ferri · Direttrice di Scudo", che dice "Nico, è il tuo primo giorno: guarda e impara".
Perché è un problema: non capisce se è la capa, Nico o una terza persona, e quindi chi decide le carte.
Fix proposto: una sola riga: "Da oggi sei nella squadra di Scudo" invece di "guidi". In alternativa Alba si rivolge al giocatore ("Tu prendi le difese; Nico, guarda e impara"). Test: lettura del testo, IT ed EN.
Da non rompere: i personaggi e il tono.

### [S2] H3 - Turno di prova: offerto una sola volta, e alla fine non si torna alla home
Dove: `js/game/tutorial.js:235` (offerta una tantum), `:222` (modale finale con un solo pulsante), `js/game/boot.js:60` (in "Come si gioca" il pulsante sta in fondo)
Cosa vede Marta: il turno di prova è ottimo: 8 passi di una frase, anello e freccia sull'elemento vero, "Salta tutorial" sempre visibile, circa 30 s (`d_702_tut.png`, `d_704_tut.png`). Ma se al primo "Nuova campagna" sceglie "Salta, conosco il gioco", poi può ritrovarlo solo in fondo alle 475 parole di "Come si gioca" (`p_90b_rules_bottom.png`). Alla fine del turno di prova il solo pulsante è "Nuova campagna", che lancia subito tutta l'intro (`d_79_end.png`).
Perché è un problema: il tutorial è la parte che funziona, ma è nascosto, e alla sua fine non c'è scelta.
Fix proposto: nel modale finale aggiungere un secondo pulsante "Torna al titolo" (`G.game.title()`). In "Come si gioca", mettere "Turno di prova" come primo pulsante, primario su profilo vuoto. Test: dopo il turno di prova, "Torna al titolo" mostra la home senza salvataggio creato.
Da non rompere: tutto il coach di Nico; il mazzo scelto in automatico nel tutorial.

### [S3] H5 - Il primo passo del tutorial cerchia tre numeri e ne spiega uno
Dove: `js/game/tutorial.js:82` (passo `soglia`, target `.brief .facts`)
Cosa vede Marta: l'anello giallo racchiude Soglia 150, Riserve 0 e Fasi note 3, ma il testo parla solo della soglia (`d_702_tut.png`). Riserve e Fasi note non vengono mai spiegate nel tutorial.
Perché è un problema: due termini nuovi indicati e lasciati senza spiegazione.
Fix proposto: puntare l'anello solo sul primo `div` di `.facts` (la Soglia). Test: la larghezza dell'anello è pari a quella della casella Soglia.
Da non rompere: il testo del passo.

### [S2] H4 - "Come si gioca" è un muro di 475 parole
Dove: `js/game/boot.js:46-58` (`RULES`), aperto anche da "Regole" durante la partita (`boot.js:85`)
Cosa vede Marta: 9 punti e 475 parole, circa 4 schermate su telefono. Il punto "Schiera" da solo è di 70 parole; il punto "Occhio alle riserve" spiega il "single point of failure" (`p_90_rules.png`, `d_90_rules.png`).
Perché è un problema: Marta legge al massimo due righe; la regola utile (metti la carta sulla fase giusta, poi Avanza) si perde.
Fix proposto: 5 righe di al massimo 15 parole: "Scegli 10 carte difesa." / "Mettile sulle fasi dove agiscono (quadratini blu)." / "Avanza: ogni fase bloccata dà punti." / "Vinci se la Difesa arriva alla soglia e blocchi la fase 7." / "Perdi una vita se la fase 7 passa." Il testo attuale va sotto un `<details>` "Tutte le regole". Test: le parole visibili all'apertura sono ≤ 80.
Da non rompere: il contenuto completo, che resta disponibile.

### [S3] H3 - La finestra delle regole non si chiude toccando fuori
Dove: `js/ui.js:198-226` (Esc chiude, il clic sullo sfondo no)
Cosa vede Marta: tocca fuori dalla finestra e non succede nulla; su telefono deve scorrere fino a "Chiudi".
Perché è un problema: è il gesto di uscita più comune su telefono.
Fix proposto: se `o.dismiss` è vero, un clic su `#modal` con `e.target === #modal` chiama `closeModal()`. Test: aprire le regole, cliccare a (5,5), la modale è chiusa.
Da non rompere: le modali senza `dismiss` (scelte obbligatorie) restano aperte.

### [S2] H4 - Missione 2: due regole nuove in 167 parole
Dove: `js/game/prep.js:120-133` (`newRules`)
Cosa vede Marta: "Due regole nuove". Riserve sono 117 parole, con esempio, "punto unico di rottura" e casi limite; "Fasi senza informazioni" ne aggiunge altre 40 (`d_91_rulepopup_m2.png`). Nella stessa missione le Fasi note scendono da 3 a 2.
Perché è un problema: due meccaniche insieme e in forma di saggio violano la regola "una nuova azione alla volta"; Marta tocca "Ho capito" senza leggere e poi perde per il ripiego.
Fix proposto: una frase per regola. Riserve: "Questo attaccante ha 1 riserva: se lo blocchi, ritenta con un'altra tecnica della stessa fase. Serve una seconda difesa diversa." Il resto va sotto "Dettagli". "Fasi senza informazioni" si spiega solo quando appare la prima carta "Nessuna informazione" nell'attacco, con una riga nel pannello info. Test: popup ≤ 40 parole visibili, con una sola regola.
Da non rompere: l'esempio Filtro email / Blocco porte USB, spostato in "Dettagli".

### [S1] H5 - Il briefing introduce 7 termini di gioco insieme, senza spiegarli
Dove: briefing / `js/game/prep.js:63-84`, `index.html:54-60` (barra di stato)
Cosa vede Marta: in una sola schermata compaiono Resilienza (3 quadratini), Fondi 4, Collezione 14, Soglia 350, Riserve 0, Fasi note 3 e "Scegli il mazzo 0 su 10", più 7 nomi di fase (Exploit, Comando (C2)…) e 10 tecniche (Spear phishing, C2 su HTTPS…). Le parole sono circa 245 (`d_30_prep.png`, `p_40_prep_top.png`). Nessuna etichetta ha una spiegazione, né al tocco né al passaggio del mouse. Riserve 0 e Fondi (che si spendono solo nel negozio) non servono in missione 1.
Perché è un problema: è il primo schermo "di gioco", e Marta non sa quale numero conta.
Fix proposto: in missione 1 mostrare solo Soglia, con una riga: "Soglia: i punti di Difesa che ti servono per respingere l'attacco". Nascondere "Riserve" quando vale 0 e "Fondi" fuori dal negozio. Ogni `dt` diventa un pulsante che dice una frase (stesso `say()` del gioco). Test: briefing della missione 1 con ≤ 60 parole di testo sopra le carte e nessuna etichetta senza spiegazione a un tocco.
Da non rompere: i numeri (nessun valore cambia) e la rotta delle 6 città.

### [S1] H1 - Missione 1: 10 carte su 14 da scegliere a mano, e "Inizia" non dice perché è spento
Dove: briefing / `js/game/prep.js:45` (mazzo vuoto alla prima missione), `:111-116` e `:140` (`prepGo` disabilitato senza testo)
Cosa vede Marta: "Scegli il mazzo 0 su 10" e 14 carte. "Inizia l'attacco" è grigio senza spiegazione, a y=1083 sul laptop e a y=2218 su telefono (3 schermate sotto, `d_41_prep_bottom.png`), lontano dal contatore. Nel turno di prova il gioco sceglie le carte al posto suo (`tutorial.js:82-88`), nella missione vera no.
Perché è un problema: servono 10 tocchi alla cieca prima di giocare, e il pulsante spento sembra un gioco rotto.
Fix proposto: alla prima missione (mazzo vuoto) preselezionare 10 carte con la stessa logica del tutorial, cioè quelle che fermano più tecniche del profilo, con bordo giallo, e scrivere "Ho preparato un mazzo consigliato: cambialo se vuoi". Quando il pulsante è disabilitato, l'etichetta diventa "Scegli ancora N carte". Su telefono il piè di pagina con il pulsante resta fisso in basso. Test: in missione 1, "Inizia l'attacco" è cliccabile con 0 tocchi sulle carte; con 7 carte l'etichetta dice "Scegli ancora 3 carte".
Da non rompere: la libertà di cambiare il mazzo; il limite di 10 (numero invariato).

### [S1] H1 - Primo turno: la mano è fuori schermo e l'unico pulsante giallo è "Avanza"
Dove: attacco / `js/game/attack.js:122` (`startTurn`), `css/mobile.css` (mano fissa)
Cosa vede Marta: a 1280x800, dopo "Inizia l'attacco", vede la pista e il pannello info che dice "Scegli una difesa dalla mano", ma nessuna carta della mano: la pagina è alta 1016 px e la mano sta sotto (`d_44_attack_turn1.png`). Su telefono la mano fissa copre le caselle "+" delle fasi, e le fasi 4-7 sono fuori a destra (`p_44_attack_turn1.png`). Per vedere le caselle deve scorrere (`p_44b_attack_scroll400.png`), e "Avanza" è a y=997 (`p_44c_attack_bottom.png`).
Perché è un problema: il testo chiede di usare la mano, ma la mano non si vede.
Fix proposto: in `startTurn(0)`, se `#hand` non è interamente nel viewport, fare uno scroll per mostrarlo insieme alle caselle delle fasi del turno, sul desktop con `window.scrollTo` fino al fondo di `#hand`. Su telefono, al primo turno della missione 1, portare in vista le colonne 1-3 sopra la mano (la logica di `layout()` del tutorial calcola già lo spazio libero). Test: a 1280x800 e a 360x740, dopo "Inizia" almeno una `#hand .slot` e la `.bslot` della fase 1 sono interamente nel viewport.
Da non rompere: l'animazione di distribuzione delle carte.

### [S1] H3 - "Avanza" senza difese schierate: nessuna conferma, 3 fasi perse
Dove: `js/game/attack.js:321-331` (`advance`), `js/game/boot.js:107`
Cosa vede Marta: al primo turno tocca il pulsante giallo grande "Avanza: fasi 1-3" senza aver schierato nulla. Le fasi 1-3 si risolvono subito come passate (`result = ko, ko, ko`, `d_97_after_empty_advance.png`) e non si può annullare.
Perché è un problema: un tocco sbagliato sul pulsante più visibile costa metà missione.
Fix proposto: se nessuna fase del turno corrente ha una difesa, `advance()` apre una modale: "Nessuna difesa sulle fasi 1-3: passeranno tutte. Avanzare?" con [Annulla] (primario) e [Avanza comunque]. Fuori dal caso "zero difese" non chiede nulla. Test: con 0 carte, Avanza apre la modale e "Annulla" lascia `S.mode === 'plan'`, turno 0.
Da non rompere: il ritmo; nessuna conferma quando c'è almeno una difesa.

### [S2] H6 - Con i suggerimenti attivi, il tavolo evidenzia fasi dove la carta non serve
Dove: `js/game/cards.js:63-87` (`dropOn` controlla solo `_ph`), `js/game/core.js:226` (classe `target` sulle fasi evidenziate)
Cosa vede Marta: seleziona Hardening perimetro e si accendono in giallo le fasi 1 e 3 (`d_45_card_selected.png`). Ma in fase 3 il profilo prevede solo Spear phishing, che Hardening non ferma. Allo stesso modo mette Blocco porte USB in fase 3 e il risultato è "AGGIRATA" (`d_61_debrief_full.png`).
Perché è un problema: l'evidenziazione gialla dice "giusto" dove la mossa è sbagliata, nelle due missioni in cui il gioco promette di dirle quali difese fermano ogni tecnica (`boot.js:57`).
Fix proposto: quando `hints()` è vero, in giallo solo le fasi dove `card.d.x` contiene almeno una delle tecniche "Possibili"; le altre fasi in cui la carta agisce restano grigie tratteggiate. Schierando lì, `say("Qui funziona, ma contro questo attaccante non ferma nulla di previsto")`. Test: in missione 1 con Hardening selezionato, solo la `.bslot` della fase 1 ha la classe `target`.
Da non rompere: la libertà di schierare ovunque; il comportamento dalla missione 3 in poi.

### [S2] H9 - Si può riprendere una carta, ma nessuno lo dice
Dove: `js/game/cards.js:50` e `:88-97` (`unplace` al tocco sulla carta schierata)
Cosa vede Marta: dopo aver schierato, il pannello mostra di nuovo la descrizione della carta (`d_46_card_placed.png`). Che toccando la carta la si riprende si legge solo a metà del punto "Schiera" delle 475 parole. Il tutorial non lo insegna.
Perché è un problema: l'annullamento c'è ma non si trova, e Marta crede che ogni piazzamento sia definitivo. È esattamente il "non posso mai tornare indietro" del proprietario.
Fix proposto: dopo `dropOn`, `say()` in prima riga: "Schierata. Tocca la carta per riprenderla finché non premi Avanza." Le carte schierate su fasi non ancora risolte mostrano una piccola "↩". Test: dopo uno schieramento, il testo del pannello info contiene "riprenderla".
Da non rompere: l'animazione `fly` di ritorno in mano.

### [S2] H7 - Il pannello info toglie l'istruzione proprio quando serve
Dove: `js/game/cards.js:56` (`say(handInfo(s))`), pannello `#info`
Cosa vede Marta: al turno 1 legge 58 parole di istruzioni (`d_44_attack_turn1.png`). Quando seleziona una carta, le istruzioni spariscono e al loro posto arrivano circa 75 parole di scheda: "Nel gioco", "Nella realtà", "Limite", "Anteprima se blocca" (`d_45_card_selected.png`). Il passo successivo ("ora tocca una fase") non è scritto da nessuna parte.
Perché è un problema: deve ricordarsi l'istruzione letta prima (recall) invece di vederla, e il testo utile si perde in un paragrafo lungo.
Fix proposto: la prima riga del pannello dice sempre l'azione successiva in grassetto ("Ora tocca una fase gialla"). Sotto, solo "Ferma: X (fase N)"; "Nella realtà" e "Limite" vanno sotto "Dettagli". Il messaggio di inizio turno scende a una frase: "Turno 1: metti le difese sulle fasi 1-3, poi Avanza". Test: con una carta selezionata, la prima riga di `#info` contiene "tocca una fase" e il resto visibile è ≤ 25 parole.
Da non rompere: il contenuto didattico (Nella realtà, Limite), che resta a un tocco.

### [S2] H5 - Copertura, Molt e Difesa: chi salta il tutorial non li vede mai spiegati
Dove: `index.html:44-51` (punteggio), `js/game/core.js:131` (spiegazione del Molt solo nell'attributo `title`)
Cosa vede Marta: in alto vede "Copertura 0 × Molt 1 = Difesa 0/350" e su ogni colonna un'etichetta rossa "Molt +2". La spiegazione sta nell'attributo `title` (che sul telefono non si vede), nel tutorial ("Difesa = Copertura × Molt") e nel punto 4 delle regole.
Perché è un problema: il punteggio è il cuore del gioco (pilastro 2) e la metà dei giocatori salta il tutorial.
Fix proposto: in missione 1, una riga fissa sotto il punteggio: "Difesa = Copertura × Molt · ti servono 350". Al primo blocco, un fumetto di una frase: "+30 Copertura, Molt ×3: Difesa 90". Toccando le caselle del punteggio si legge una frase di spiegazione. Test: in missione 1 il testo "Copertura × Molt" è visibile senza hover a 360x740.
Da non rompere: l'animazione di conteggio del punteggio.

### [S3] H10 - I popup "Obiettivo sbloccato" coprono il primo turno e la scheda del boss
Dove: `js/game/codex.js:85-95` (toast obiettivi)
Cosa vede Marta: all'inizio del primo turno compare "Obiettivo sbloccato · Primo contatto · +25 XP" sopra il nome dell'avversario (`d_44_attack_turn1.png`, `p_44_attack_turn1.png`). Lo stesso toast si sovrappone alla scheda del boss (`p_95_boss_gru.png`).
Perché è un problema: è una ricompensa per non aver fatto niente, e copre l'interfaccia nel momento della prima decisione.
Fix proposto: mettere in coda i toast degli obiettivi finché `S.mode` non è `debrief` o `shop`, e non mostrarli mai mentre è aperta una modale o la `.bossintro`. Test: al turno 1 della missione 1 nessun `.cxtoast` è visibile; nel debrief sì.
Da non rompere: gli obiettivi e l'XP (vengono solo spostati).

### [S2] H4 - Il debrief è un report di 310 parole, nascosto dietro la Gazzetta, con una sola uscita
Dove: `js/game/end.js:99` (`nextBtn` unico), news della Gazzetta prima del debrief
Cosa vede Marta: dopo l'ultima fase compare la "Gazzetta di Calvera" a tutto schermo (`d_60_debrief.png`), "Clicca per continuare". Sotto ci sono 7 righe fase per fase con il codice T, "Conseguenze", "Caso reale" e "Lezione", 310 parole in tutto (`d_61_debrief_full.png`). L'unico pulsante è "Vai al negozio".
Perché è un problema: la studentessa vuole sapere in una riga perché ha perso, e la trova solo leggendo 7 blocchi.
Fix proposto: in cima, una riga in grassetto: "Hai perso: la fase 7 (Esfiltrazione) è passata. La fermavano: DLP, Proxy con ispezione." Le righe delle fasi bloccate vanno chiuse in un `<details>` "Fasi fermate (2)"; restano aperte solo quelle passate. Test: la prima riga del debrief è ≤ 20 parole e nomina la fase decisiva.
Da non rompere: la Gazzetta, il caso reale, "Guarda l'attacco", "Come riconoscerla".

### [S1] H3 - Dalla campagna non si torna mai alla home
Dove: briefing, attacco, debrief, negozio / `index.html:59` (accanto c'è solo "Regole"); `js/ui.js:224-226` (Esc agisce solo sulle modali); `G.game.title()` esiste (`js/game/boot.js:114`) ma la usano solo tutorial e Operazione del giorno
Cosa vede Marta: su briefing, attacco, debrief e negozio non c'è nessun pulsante Menu, Home, Indietro o Pausa. Sul briefing ripreso i pulsanti sono 27 e nessuno porta fuori (verifica `s9.py`). Esc in briefing e in attacco non fa nulla. L'unica uscita è ricaricare la pagina.
Perché è un problema: è la lamentela principale del proprietario ("vado sempre avanti"), e Marta non sa nemmeno che il gioco salva.
Fix proposto: un pulsante "Menu" accanto a "Regole" nella barra di stato. Apre una modale (`dismiss: true`) con [Riprendi] (primario), [Regole], [Audio], [Torna al titolo] e la riga "La partita è salvata: la riprendi con Continua". Esc apre la stessa modale in briefing, attacco, negozio e debrief. "Torna al titolo" salva (`save()` / `saveAttack()` esistono già) e chiama `G.game.title()`. Nella modale ci sono anche i tre pulsanti audio/CRT, che così escono dal pannello di gioco. Test: dall'attacco con una carta schierata, Menu → Torna al titolo → Continua riporta allo stesso turno con la stessa carta.
Da non rompere: il salvataggio automatico e le chiavi di salvataggio (invariate).

### [S1] H3 - Il tasto Indietro del browser chiude il gioco
Dove: tutto il gioco / nessun `history.pushState` né `popstate` nel codice (grep: 0 risultati)
Cosa vede Marta: sul telefono fa il gesto "indietro" per chiudere un pannello. Il gioco sparisce e torna alla pagina precedente (nel test: `about:blank` dal debrief). Se rientra, la home propone "Continua · missione 2", quindi il progresso c'è, ma il debrief che stava leggendo è perso.
Perché è un problema: su Android il tasto indietro è il gesto di uscita standard, e qui butta fuori dal gioco.
Fix proposto: all'avvio di una campagna, e all'apertura di una modale o schermata sopra il titolo, chiamare `history.pushState({ scudo: 1 }, '')`. Su `popstate`: se c'è una modale la si chiude, se si è in partita si apre il "Menu" del punto precedente; poi si chiama di nuovo `pushState`. Dal titolo il tasto indietro esce normalmente. Test: in attacco, `page.go_back()` lascia l'URL invariato e apre la modale Menu.
Da non rompere: il funzionamento da `file://` (pushState con stesso URL funziona).

### [S3] H8 - Le schermate della home hanno quattro modi diversi per uscire
Dove: `js/game/profileui.js:540` (QG), `:696` (Profilo), `js/game/codex.js` (Archivio), `js/game/daily.js:124` (Operazione del giorno), `js/story.js` (titoli di coda)
Cosa vede Marta: il Quartier generale ha "← Indietro" in alto a sinistra; il Profilo ha "← Indietro" in alto e "Chiudi" in basso; l'Archivio ha "Chiudi" in alto a destra; l'Operazione del giorno ha "Chiudi" in basso a sinistra; i titoli di coda non hanno pulsanti (bisogna toccare) (`p_98_hqBtn.png`, `p_98_pfBtn.png`, `p_98_codexBtn.png`, `p_98_dailyBtn.png`, `p_98_credBtn.png`). Esc funziona ovunque, ed è un bene.
Perché è un problema: deve cercare l'uscita ogni volta.
Fix proposto: "← Indietro" in alto a sinistra, almeno 44 px, su tutte le schermate a pagina intera. Le modali tengono "Chiudi" come primo pulsante a sinistra. I titoli di coda ricevono un "← Indietro". Test: su ogni schermata della home, un pulsante con testo "Indietro" sta nel quadrante in alto a sinistra.
Da non rompere: Esc che chiude tutto.

## Cosa NON rompere (funziona già)

- Il coach del Turno di prova (`js/game/tutorial.js`): una frase per passo, anello sull'elemento vero, "Salta tutorial" sempre presente, mazzo preparato in automatico. È il modello da copiare per la missione 1.
- La scheda del boss: 64-68 parole, una regola, un pulsante, Esc funziona (`p_95_boss_gru.png`).
- La conferma "Ricominciare da capo?" prima di sovrascrivere il salvataggio, e il salvataggio automatico al briefing, durante l'attacco e dopo il debrief (dopo Indietro + Avanti del browser compare "Continua").
- "Salta" disponibile in ogni scena; Esc che chiude modali, scene e cutscene; i testi "Tocca"/"Clicca" giusti per dispositivo.
- Il popup "Prima volta?": 17 parole, due scelte chiare.
- Tutte le animazioni (città del titolo, cutscene, Gazzetta, VIOLAZIONE, distribuzione delle carte).

## Tabella per gravità e sforzo

| # | Grav. | Euristica | Problema | Sforzo |
|---|---|---|---|---|
| 1 | S1 | H1 | Home: pulsanti sotto la piega a 1280x800 | S |
| 2 | S1 | H3 | "Avanza" senza difese: conferma | S |
| 3 | S1 | H1 | Primo turno: mano fuori schermo | S |
| 4 | S1 | H1 | Missione 1: mazzo consigliato e pulsante che dice perché è spento | S |
| 5 | S1 | H3 | Tasto Indietro del browser → Menu | S (dopo il #6) |
| 6 | S1 | H3 | Pulsante "Menu" con Torna al titolo, Esc in partita | M |
| 7 | S1 | H2 | Home: 1 primario, "Come si gioca", "Altro" | M |
| 8 | S1 | H1 | Un solo "Salta" per tutta l'introduzione | M |
| 9 | S1 | H5 | Briefing missione 1: solo Soglia spiegata, nascondere Riserve 0 e Fondi | M |
| 10 | S2 | H10 | Tavolo sotto il titolo: `inert` e niente scroll | S |
| 11 | S2 | H3 | Turno di prova: "Torna al titolo" alla fine, primo nelle regole | S |
| 12 | S2 | H9 | Dire che una carta si può riprendere | S |
| 13 | S2 | H5 | "Difesa = Copertura × Molt" visibile in missione 1 | S |
| 14 | S2 | H4 | Popup missione 2: una regola, una frase | M |
| 15 | S2 | H4 | "Come si gioca" in 5 righe + "Tutte le regole" | M |
| 16 | S2 | H6 | Evidenziare solo le fasi utili con i suggerimenti attivi | M |
| 17 | S2 | H7 | Pannello info: prima riga = azione successiva | M |
| 18 | S2 | H4 | Debrief: riga di sintesi in cima, fasi fermate chiuse | M |
| 19 | S3 | H8 | "Crediti" → "Riconoscimenti" | S |
| 20 | S3 | H8 | "Salta" sempre nello stesso posto, 44 px | S |
| 21 | S3 | H7 | "Chi sono io": una riga di testo | S |
| 22 | S3 | H5 | Anello del tutorial solo sulla Soglia | S |
| 23 | S3 | H3 | Modale regole: chiusura con tocco fuori | S |
| 24 | S3 | H10 | Toast degli obiettivi in coda fino al debrief | S |
| 25 | S3 | H8 | "← Indietro" uguale su tutte le schermate della home | S |

## Top 10 fix

1. Pulsante "Menu" in partita (e Esc) con Riprendi / Regole / Audio / Torna al titolo, usando il salvataggio che già esiste.
2. Indietro del browser e gesto Android: `pushState` + `popstate` aprono il Menu invece di uscire.
3. Home: un solo pulsante primario (Continua o Nuova campagna), "Come si gioca", "Altro" con tutto il resto; su profilo vuoto niente QG, Profilo, XP, Archivio, Operazione del giorno.
4. Home a 1280x800: l'illustrazione si riduce (`100vh - 430px`) così i pulsanti stanno sopra la piega.
5. "Avanza" con zero difese sulle fasi del turno chiede conferma, con "Annulla" come scelta primaria.
6. Primo turno: scroll automatico per mostrare mano e caselle insieme (laptop e telefono).
7. Missione 1: mazzo consigliato già scelto come nel tutorial; il pulsante spento dice "Scegli ancora N carte".
8. Un solo "Salta" dopo "Nuova campagna" porta dritto al briefing (le scene restano per chi non salta).
9. Briefing della missione 1: solo la Soglia con una riga di spiegazione; Riserve nascoste quando sono 0, Fondi solo nel negozio; ogni etichetta spiegata con un tocco.
10. Testo a dieta: "Come si gioca" in 5 righe + "Tutte le regole"; popup della missione 2 con una regola in una frase; dopo uno schieramento la riga "Tocca la carta per riprenderla".
