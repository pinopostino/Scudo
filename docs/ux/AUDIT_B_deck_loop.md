# Audit B: deckbuilding, ciclo di gioco e gergo cyber (A2)

Revisore: agente `usability-expert`, branch `ux/clarity`, 2026-12-05.
Metodo: Playwright (Chrome) a 1280x800 e 360x740 (`is_mobile`, `has_touch`), profilo nuovo e profilo avanzato (localStorage con 2000 XP, 9 Reputazione, QG parziale, e `?autotest=prep&deck=zerotrust&threat=3&hq=max`). Schermate singole con `?autotest=<stop>`, poi partite giocate come un giocatore (titolo, Nuova campagna, briefing, attacco, debrief persa e vinta, negozio, QG, Profilo, Archivio, Operazione del giorno, Atto II, boss).
Screenshot (fuori dal repo): `C:\Users\canno\AppData\Local\Temp\claude\s\816633152694\scratchpad\auditB\`. Prefissi: `d_` = stop autotest desktop, `p_` = giocato a mano desktop, `m_` = telefono 360x740, `p_g_` = profilo avanzato. I file `*_full.png` sono la pagina intera; i `.json` accanto contengono testo visibile, parole e pulsanti contati.
Nota sugli stop: `?autotest=shop` e `?autotest=debrief` fotografano lo stato intermedio se non si aspetta il cambio di modo; `?autotest=act2` salta il briefing (serve `SLC.game.newRun({camp:'act2'})`); `?autotest=daily` apre il risultato, non il pannello iniziale.

## Perché la gente non ci gioca

1. Al momento di decidere, Marta non vede le carte: a 1280x800 la mano dell'attacco, i mazzi del briefing e i pulsanti "Inizia l'attacco" e "Prossima missione" sono tutti sotto la piega.
2. Prima di aggiungerla o comprarla, una carta non dice cosa ferma: sulla faccia ci sono un numero senza etichetta, un "+40" e 7 puntini. La spiegazione richiede hover (impossibile su telefono) ed è lunga 56-73 parole, con 4 valute mescolate.
3. Le valute e i contatori sono troppi: 13 nella partita e 8 nel profilo. Durante l'attacco ne sono visibili 10 insieme, compresi Fondi e Collezione che lì non servono. "Crediti", "Collezione", "Difesa", "Copertura" e "Preparazione" hanno due significati ciascuno.
4. Il gergo arriva crudo: codici T sulle carte rosse, "ATT&CK", "C2", "DLP", "EDR", "SBOM", "CASB", "WAF", "ISAC" compaiono nel nome della carta, non in una spiegazione a un tocco.
5. Marta non capisce perché ha vinto o perso: il debrief sta sotto la piega, coperto da 3 notifiche XP, e non mostra il conto (Copertura x Molt contro soglia). Si può avanzare per 3 turni senza schierare nulla, con 12 crediti non spesi, e nessuno lo segnala.

## Cosa non rompere

- La simulazione pixel di ogni tecnica e difesa ("Guarda l'attacco", "Come funziona").
- La riga del debrief "In questo gioco la coprono: X (era nel mazzo) / (in collezione, non portata)". È la migliore spiegazione della sconfitta in tutto il gioco.
- Gli eventi tra missioni (`d_event.png`): 3 scelte con l'effetto scritto sul pulsante ("-2 fondi", "Carta: Patch management") prima di scegliere. È il modello da copiare per negozio e mazzo.
- Il pannello del Quartier generale (`p_g_21_hq.png`): "Nella realtà / Ora / Prossimo livello" in 3 righe brevi, un solo pulsante d'azione. È la schermata più chiara del gioco.
- La scheda del boss (`d_boss.png`): una regola in una frase, poi "Nella realtà".
- L'anteprima "se blocca: +40 Copertura, +1 Molt, totale stimato 80 / 350" quando si seleziona una carta.
- Copertura x Molt: Marta gioca a Balatro e riconosce "Chips x Mult". Lo schema va tenuto; vanno spiegati i nomi.

---

## Findings

### [S1] H1 - Nell'attacco la mano è sotto la piega
Dove: schermata attacco, turno 1 (`js/game/core.js`, layout `index.html` #hand)
Cosa vede Marta: a 1280x800, a inizio turno vede 7 colonne con slot vuoti tratteggiati ma nessuna carta da giocare. Le 5 difese in mano stanno a y 850-990 (`p_10_play_t1.png`, `d_play_full.png`). Se scorre per prenderne una, il riquadro Copertura x Molt / Difesa esce dallo schermo (`p_11_play_selected.png`). Su telefono la mano è un pannello fisso che copre gli slot delle fasi, solo 3 colonne su 7 sono visibili e "Avanza" sta in fondo a una pagina di 1525 px (`m_10_play_t1.png`, `m_10_play_t1_full.png`).
Perché è un problema: la prima azione del gioco (prendi una carta, mettila in una fase) non è visibile senza scorrere.
Fix proposto: a 1280x800 accorciare lo slot vuoto delle colonne (oggi circa 170 px di tratteggio) e agganciare la mano in basso (come su telefono), così punteggio, fasi e mano stanno in 800 px. Su telefono la mano non deve coprire gli slot: lasciarle sopra il bordo inferiore una fascia della stessa altezza, oppure ridurla a una riga di carte compatte.
Da non rompere: l'arrivo delle carte in mano e l'inclinazione al passaggio.

### [S1] H1 - Briefing: le carte del mazzo e "Inizia l'attacco" sono fuori schermo
Dove: briefing "Scegli il mazzo" (`js/game/prep.js:59-111`)
Cosa vede Marta: a 1280x800 vede briefing, 3 box (Soglia/Riserve/Fasi note) e un profilo di 7 righe con 10 etichette rosse. "Scegli il mazzo" è a y 580, la prima fila di carte è tagliata a metà a y 780, "Inizia l'attacco" sta a y 1105 (`d_prep.png`, `d_prep_full.png`). Tra il testo e le carte ci sono circa 100 px vuoti. Su telefono la pagina è alta 2303 px, la prima schermata ha 1 solo pulsante (Regole) e nessuna carta (`m_04_prep_fresh.png`). La schermata ha 245 parole e 27 pulsanti. Al primo briefing il mazzo parte da "0 su 10": servono 10 tocchi per scegliere 10 carte su 14, poi "Inizia l'attacco", poi uno scroll, poi carta e fase. Sono almeno 13 tocchi prima della prima giocata.
Perché è un problema: l'azione principale della schermata non si vede, e la scelta vera ("quali 4 carte lascio a casa") è nascosta dietro 10 tocchi meccanici.
Fix proposto: (a) barra fissa in basso "10 su 10 · Inizia l'attacco", sempre visibile; (b) dalla missione 1 il mazzo arriva già pieno con le 10 carte che fermano più tecniche del profilo (la stessa logica di `js/autotest.js:72-74`), con la riga "Mazzo consigliato: tocca una carta per toglierla"; (c) togliere lo spazio vuoto sopra le carte.
Da non rompere: l'evidenziazione delle carte al passaggio su una tecnica.

### [S1] H6 - La carta non dice cosa ferma prima di metterla nel mazzo o comprarla
Dove: faccia della carta (`js/ui.js:79-90` paintBlue), briefing, negozio, mano
Cosa vede Marta: un cerchio con "2" senza etichetta (sono crediti), "+40" (è Copertura), il nome ("DLP", "EDR", "Proxy con ispezione") e 7 puntini senza legenda (`d_prep_full.png`, `d_shop_full.png`). Cosa ferma la carta si legge solo con l'hover. Su telefono il tocco nel briefing aggiunge o toglie la carta dal mazzo (`prep.js:93-101`): per leggerla bisogna sceglierla. L'evidenziazione tecnica→carta esiste solo con l'hover ("passandoci sopra", `core.js:8`), quindi su telefono non c'è mai. Dalla missione 3 sparisce anche su desktop (`core.js:26,40`).
Perché è un problema: è il problema 4 segnalato dal proprietario. Il deckbuilding diventa a caso, perché Marta sceglie da nome e numero.
Fix proposto: sotto il nome della carta, nel briefing e nel negozio (non nella mano), una riga "Ferma: Spear phishing · fase 3" (abbreviata, massimo 2 tecniche, "+1" se di più). Nel briefing su telefono separare leggere e scegliere: il tocco mostra la descrizione con un pulsante "Metti nel mazzo / Togli". La fine dei suggerimenti dalla missione 3 è una scelta didattica e può restare, ma la riga "Ferma:" resta sempre (è riconoscimento, non un aiuto).
Da non rompere: l'arte della carta e il riflesso holo.

### [S1] H5 - Codici ATT&CK su ogni carta rossa, nel debrief e nell'Archivio
Dove: carta dell'attaccante (intestazione "ATT&CK" + "T1588.002"), debrief (`end.js:95` logLine), Archivio MITRE
Cosa vede Marta: 7 carte rosse con "ATT&CK" e codici come T1595, T1588.002, T1566.001, T1071.001 (`p_10_play_t1.png`), poi altri 7 codici nel debrief (`d_debrief_full.png`) e un codice sotto ogni voce dell'Archivio (`d_codex.png`). Il codice è la riga più evidente della carta, sopra il nome italiano.
Perché è un problema: per Marta sono numeri di serie e fanno sembrare il gioco un esame. Il nome italiano ("Spear phishing") arriva dopo.
Fix proposto: sulla carta e nel debrief mostrare solo il nome italiano. Il codice T va nel dettaglio (simulazione, "Come riconoscerla", scheda dell'Archivio) con la riga "Codice nel catalogo MITRE ATT&CK: T1566.001". Al posto di "ATT&CK" l'intestazione della carta rossa dice "ATTACCO".
Da non rompere: la correttezza dei codici (pilastro 3): si spostano, non si cancellano.

### [S1] H5 - 13 contatori nella partita, 10 visibili insieme durante l'attacco
Dove: barra di stato (`index.html:48-57`), HUD attacco, negozio, profilo
Cosa vede Marta: durante l'attacco (`p_10_play_t1.png`) vede Copertura, Molt, Difesa/soglia, Resilienza, Fondi, Collezione, Crediti (pallini), Scarta (3), Turno 1 di 3, "Molt +2/+1" su ognuna delle 7 colonne, "Analisi del SOC gratuita disponibile" e lo slot joker. Fondi e Collezione durante l'attacco non si usano. Nel negozio Fondi e Collezione sono ripetuti due volte sulla stessa schermata (barra di stato e intestazione del negozio, `d_shop.png`). Conteggio completo nella sezione "Contatori e valute".
Perché è un problema: Marta non sa quale numero guardare, e Crediti/Fondi sono due soldi diversi con nomi simili.
Fix proposto: mostrare ogni contatore solo dove si usa. Attacco: Difesa (Copertura x Molt), soglia, Crediti, Resilienza. Negozio: Fondi. Briefing: Collezione e mazzo. Togliere il doppione Fondi/Collezione nel negozio. Dare a Fondi l'icona moneta (già presente nel negozio) e ai Crediti i pallini, ovunque.
Da non rompere: l'animazione dei numeri che salgono in Copertura e Molt.

### [S1] H1 - Il debrief è sotto la piega, l'attacco resta in primo piano
Dove: fine attacco (`js/game/end.js:119-121`: il debrief diventa visibile ma la pagina non scorre)
Cosa vede Marta: a 1280x800 vede il tavolo con il timbro "VIOLAZIONE" o "CATENA SPEZZATA" sopra le carte, "Avanza: fasi 6-7" spento, "Scarta (3)", "Come funziona" e i 3 interruttori audio/CRT. Il debrief inizia a y 820 e niente invita a scorrere (`d_debrief.png`, `p_30_debrief_loss.png`). Su telefono la vista si ferma a metà tavolo con 3 notifiche "Obiettivo sbloccato" che coprono il 60% dello schermo (`m_debrief.png`).
Perché è un problema: l'unico posto dove il gioco spiega la vittoria o la sconfitta non si vede.
Fix proposto: quando appare, portare il debrief in vista (`scrollIntoView`, `behavior` calmo con reduced motion). In modo debrief nascondere Avanza, Scarta e Come funziona.
Da non rompere: il timbro e i coriandoli (restano 1-2 s prima dello scroll).

### [S2] H7 - Il debrief non mostra il conto e non dice cosa cambiare
Dove: `js/game/end.js:89-97`
Cosa vede Marta: vittoria: "Attacco respinto: 5 fasi bloccate su 7", senza la Difesa (1320 = 165 x 8 contro 350, che si vede solo in alto). Sconfitta (`p_31_debrief_loss_scrolled.png`): titolo più 3 righe di premessa, 7 voci, 3 conseguenze e il caso reale, circa 300 parole, nessuna frase del tipo "la prossima volta". Avevo 12 crediti non spesi (`p_30_debrief_loss.png`) e il debrief non lo dice.
Perché è un problema: il pilastro 2 ("il conto è visibile") non vale proprio nel momento in cui serve, e chi studia per l'esame non sa cosa correggere.
Fix proposto: in cima due spunte, una per condizione di vittoria: "Difesa 1320 (165 x 8) su 350 ✓" e "Fase 7 bloccata ✓/✗". Sotto, una sola riga "Prossima volta" calcolata dal log: la prima fase passata con una carta adatta nel mazzo ("Avevi Patch management nel mazzo ma non l'hai schierata in fase 4"), oppure i crediti non spesi. La premessa di 3 righe va in "Dettagli".
Da non rompere: la riga "era nel mazzo / in collezione, non portata" e il caso reale.

### [S2] H9 - "Avanza" senza difese schierate: nessun avviso
Dove: `js/game/attack.js:321-331`
Cosa vede Marta: ho premuto "Avanza" 3 volte senza schierare nulla e ho perso, con 12 crediti e 12 pallini accumulati, senza nessun avviso (`p_30_debrief_loss.png`).
Perché è un problema: chi non ha capito il meccanismo "seleziona la carta, poi tocca la fase" perde una missione senza sapere perché.
Fix proposto: se nelle fasi che si stanno per risolvere non c'è nessuna difesa e i crediti bastano per almeno una carta in mano, mostrare una riga di conferma: "Nessuna difesa nelle fasi 1-3. Avanzare lo stesso?" con "Schiera prima" (primario) e "Avanza". Una sola volta per missione.
Da non rompere: il ritmo dell'attacco quando il giocatore ha schierato.

### [S2] H9 - "Scarta" e "Come funziona" spenti senza motivo
Dove: `js/game/core.js:231-232`
Cosa vede Marta: due pulsanti grigi accanto ad "Avanza" (`p_10_play_t1.png`) che non dicono perché sono spenti né cosa fanno. "Scarta (3)" non spiega cosa viene scartato.
Perché è un problema: un pulsante spento senza motivo sembra rotto, e Marta smette di provarlo.
Fix proposto: finché non c'è una carta selezionata, sostituire i due pulsanti con il testo "Seleziona una carta: potrai scartarla o vedere come funziona". Oppure `title`/aria con lo stesso testo e un'etichetta "Scarta la carta (3 rimasti)".

### [S2] H8 - "PASSA" sembra un comando
Dove: badge sotto le colonne (`p_10_play_t1.png`, `d_play.png`), riga info "Fase 3, Consegna: Passa."
Cosa vede Marta: un pulsantino rosso "PASSA" sotto la fase. In un gioco di carte "Passa" vuol dire "salta il turno". Qui vuol dire "l'attacco è passato".
Perché è un problema: è un esito scritto come un'azione, e accanto a "BLOCCATA" (un participio) la coppia non è coerente.
Fix proposto: "SUPERATA" (rosso) / "BLOCCATA" (blu), oppure "NON FERMATA" / "FERMATA". Stessa parola nella riga info ("Fase 3, Consegna: superata dall'attaccante").

### [S2] H8 - Due numerazioni sovrapposte: turni 1-3 e fasi 1-7
Dove: chip dei turni "1 Preparazione / 2 Intrusione / 3 Impatto" in alto a destra, colonne 1-7, pulsante "Avanza: fasi 1-3"
Cosa vede Marta: "1 Preparazione" accanto alla colonna "1 Ricognizione". Il turno 1 si chiama "Preparazione" anche se l'attacco è già cominciato e anche se il briefing appena chiuso era la preparazione (`p_10_play_t1.png`). "2 Intrusione" vale le fasi 4-5, ma "Intrusione" non è il nome di nessuna fase.
Perché è un problema: Marta deve ricordare che "turno 2" equivale a "fasi 4-5" (H7) e confonde turni e fasi.
Fix proposto: chip "Turno 1 · fasi 1-3", "Turno 2 · fasi 4-5", "Turno 3 · fasi 6-7", senza i nomi Preparazione/Intrusione/Impatto (oppure con il nome piccolo sotto). La parola "Preparazione" resta solo al briefing.

### [S2] H5 - "Molt", "Copertura" e "Difesa" non hanno una legenda sullo schermo
Dove: HUD (`index.html:48`), pillole "Molt +2" su ogni colonna (`core.js:132`)
Cosa vede Marta: "COPERTURA 0 x MOLT 1 DIFESA 0/350". "Molt" non è mai scritto per intero sullo schermo d'attacco: c'è solo un `title` al passaggio ("Molt per ogni blocco in questa fase") e la definizione nelle Regole. Copertura e Difesa hanno anche un altro significato: nel debrief "la coprono: Filtro email" vuol dire "la blocca", e le carte si chiamano "difese".
Perché è un problema: Marta da Balatro intuisce lo schema, ma non sa che "Copertura" sono punti e "Molt +2" vuol dire "se blocchi qui, il moltiplicatore sale di 2".
Fix proposto: sotto l'HUD una riga fissa di 8 parole: "Punti = Copertura x Molt · supera 350". Pillola della colonna: "x+2" con il testo visibile "blocco qui: Molt +2" al passaggio o al tocco. Nel debrief "la fermano" al posto di "la coprono".
Da non rompere: Copertura x Molt sempre visibile (kb/02, kb/05).

### [S2] H1 - Barra in basso: azioni di gioco mescolate con le impostazioni
Dove: pannello azioni (`index.html:78-80`)
Cosa vede Marta: "Avanza", "Scarta", "Come funziona" sulla stessa riga visiva di "Effetti attivi", "Musica attiva", "Effetto CRT attivo" (`d_play.png`). Su telefono gli interruttori occupano 3 righe sotto "Avanza" (`m_10_play_t1_full.png`). "Effetti" vuol dire effetti sonori ma si legge "effetti visivi" (c'è anche "Effetto CRT"). L'etichetta mostra lo stato, non l'azione.
Perché è un problema: 6 pulsanti dello stesso stile accanto all'azione principale, e un tocco sbagliato spegne l'audio invece di avanzare.
Fix proposto: spostare i 3 interruttori in un'icona ⚙ "Impostazioni" (si lega al pulsante Menu di F2), con etichette "Suoni: sì/no", "Musica: sì/no", "Effetto schermo CRT: sì/no".

### [S3] H2 - "Joker: si comprano nel negozio" prima che esista un negozio
Dove: HUD attacco (`core.js:192`)
Cosa vede Marta: in missione 1, al centro in alto, un riquadro tratteggiato con una parola che non conosce e un negozio che non ha mai visto (`d_play.png`, `m_10_play_t1.png`: su telefono prende una riga intera).
Perché è un problema: introduce un termine prima che serva (H5: un termine alla volta).
Fix proposto: nascondere lo slot finché non si possiede un joker. Al primo acquisto apparirà da solo.

### [S2] H1 - Negozio: la mappa occupa la piega, le offerte stanno sotto
Dove: negozio (`js/game/shop.js:126-139`)
Cosa vede Marta: a 1280x800 la parte alta è occupata da mappa di Calvera, legenda e teaser. Delle 13 azioni del negozio si vedono solo 2 "Compra" (joker). "Prossima missione" sta a y 1345 (`d_shop.png`, `d_shop_full.png`). Su telefono la pagina è alta 2788 px e la prima schermata non ha nessun pulsante d'azione, ma 3 notifiche XP che coprono il titolo (`m_shop.png`). In tutto 5 sezioni (carte, joker in vendita, i tuoi joker, debiti tecnici, servizi), 247 parole, 14 pulsanti.
Perché è un problema: H1 e H2. Marta non vede cosa può comprare, né come uscire.
Fix proposto: offerte di carte per prime. Mappa ridotta a miniatura accanto al teaser. "Prossima missione" in una barra fissa in basso. "Debiti tecnici" e "Servizi" chiusi sotto "Altro" (aperti dalla missione 3, oppure sempre chiusi con un contatore).
Da non rompere: l'animazione della carta comprata che vola nella collezione.

### [S1] H6 - Negozio: niente collega l'offerta alla prossima missione
Dove: negozio, carte in vendita (`shop.js:143-149`) e teaser (`shop.js:132`)
Cosa vede Marta: "Prossima missione: San Brivio. Girano email con finti referti in allegato." Sotto: "Lista applicazioni · Compra 3", "Sorveglianza domini · Compra 3", "Hardening perimetro (Olografica) · Compra 4" (`d_shop_full.png`). Nessuna carta dice cosa ferma né se serve contro le email. L'informazione compare solo con l'hover, nella casella di testo in alto a destra a y 390, lontana 300 px dalle carte. Su telefono la casella sta ancora più in alto e il tocco sulla carta la aggiorna fuori dallo schermo.
Perché è un problema: comprare è una scommessa, e il problema 4 del proprietario resta tutto qui.
Fix proposto: sotto ogni carta in vendita la riga "Ferma: X (fase N)" (vedi il finding sulla faccia della carta) e un'etichetta "Utile a San Brivio" se ferma una tecnica del profilo della prossima missione (dato già pubblico nel briefing; nessun numero cambia). La descrizione di una carta toccata si apre accanto alla carta, non nella casella generale.
Da non rompere: il costo nel pulsante "Compra · 3".

### [S2] H5 - Joker, Debiti tecnici, edizioni: tre sistemi in più senza un'introduzione
Dove: negozio (`shop.js:151-206`), edizioni (`data.js:66-68`)
Cosa vede Marta: in un solo negozio "Joker in vendita", "I tuoi joker 0 su 4", "Debiti tecnici: fondi subito, un punto debole finché non lo estingui", "Potenziamento", "Nuove offerte · Rinnova 1", e una carta con un'etichetta "Olografica" di 6 px (`d_shop_full.png`). Cosa fa "Olografica" ("ogni blocco dà 1 Molt in più") compare solo nella descrizione al passaggio. "Debito" è spiegato con un altro concetto astratto ("punto debole").
Perché è un problema: 5 concetti nuovi su una schermata, dopo la prima missione.
Fix proposto: al primo negozio mostrare solo Carte e Joker. "Debiti tecnici" e "Servizi" compaiono dal secondo negozio, uno per volta, con una frase di 15 parole ("Joker: un potere che resta attivo per tutta la campagna."). Etichetta dell'edizione con l'effetto scritto: "Olografica: +1 Molt".

### [S2] H8 - Stessa parola, cose diverse (e viceversa)
Dove: tutto il ciclo
Cosa vede Marta:
- "Crediti": l'energia del turno nell'attacco, e il pulsante dei titoli di coda nella schermata iniziale (`p_f_20_title.png`).
- "Collezione": le tue 14 carte (barra di stato), e il sopratitolo dell'Archivio MITRE (`d_codex.png`).
- "Difesa": il punteggio (HUD) e il tipo di carta ("scegli una difesa").
- "Stagista": un joker (`data.js` JOKERS) e il primo grado del profilo.
- "Zero Trust" e "Purple team": sia joker sia mazzi di partenza.
- "Backup offline" e "Threat intelligence": sia carte difesa sia stanze del Quartier generale (con effetti diversi).
- "Preparazione": il turno 1 dell'attacco e il briefing.
Perché è un problema: Marta impara una parola e la ritrova con un altro significato. Un joker "Stagista" sembra un declassamento del grado.
Fix proposto: rinominare il secondo uso in ogni coppia. Titoli di coda: "Autori". Sopratitolo dell'Archivio: "Enciclopedia". Punteggio: "Punti difesa" oppure lasciare "Difesa" e chiamare le carte "carte blu". QG: "Sala server: backup", "Ufficio intelligence". Mazzo: "Mazzo Zero Trust" con il joker indicato come "joker incluso: Zero Trust" e il suo effetto.

### [S2] H4 - Briefing: tre box di numeri senza significato e un profilo di 7 righe
Dove: `prep.js:62-80`
Cosa vede Marta: "SOGLIA 350", "RISERVE 0", "FASI NOTE 3", poi "Profilo dell'avversario" con 7 fasi ("Exploit", "Comando (C2)") e 10 tecniche in rosso, più la frase "Quella vera la scoprirai solo durante l'attacco" (`d_prep.png`). In missione 1 "Riserve 0" non vuol dire nulla (la regola arriva in missione 2) e "Fasi note 3" non torna mai con quel nome nell'attacco.
Perché è un problema: 3 termini di gioco nuovi più 7 nomi di fase più 10 tecniche, prima di aver visto una carta. Il target onboarding (meno di 60 parole visibili) è superato di 4 volte.
Fix proposto: missione 1: un solo box "Obiettivo: almeno 350 punti e ferma la fase 7". Nascondere "Riserve" quando vale 0. "Fasi note 3" diventa "Carte dell'attaccante già scoperte: 3". Il profilo resta, ma ogni riga mostra il nome della fase in parole semplici (vedi il Glossario minimo) al passaggio o al tocco sul numero.
Da non rompere: il clic su una tecnica che apre la simulazione.

### [S2] H4 - Le regole "Riserve" e "Fasi senza informazioni" arrivano in un modale da 154 parole
Dove: `prep.js:119-131`. In Atto II tutte e due insieme alla prima missione (`p_40_act2_prep.png`)
Cosa vede Marta: "Due regole nuove": il testo delle Riserve è di 118 parole (esempio, eccezione, teoria del "punto di rottura"), più 36 parole per le fasi senza informazioni. In Atto II la finestra riappare anche a chi ha appena finito l'Atto I.
Perché è un problema: H4 fissa al massimo 15 parole per regola. Marta legge due righe e chiude.
Fix proposto: Riserve: "Se lo blocchi, l'attaccante riprova nella stessa fase: serve una seconda difesa diversa." (14 parole) + "Dettagli" con l'esempio e il "punto di rottura". Fasi senza informazioni: "Fase coperta: tocca la carta per farla analizzare al SOC, la prima è gratis." In Atto II non ripetere le regole già viste nell'Atto I (il flag è per partita, va letto dal profilo).
Da non rompere: il contenuto didattico, che resta in "Dettagli".

### [S2] H6 - La descrizione della carta è lunga 56-73 parole e mette per ultima la cosa utile
Dove: `js/ui.js:73-78` (describe) e anteprima in `core.js:57-67`
Cosa vede Marta: "Backup offline. Costa 2 crediti. Ogni blocco dà +40 Copertura. Nel gioco: ferma Ransomware (fase 7, +1 Molt), Distruzione dati (fase 7, +1 Molt). Nella realtà: ... Limite: ... Anteprima se blocca (parte dal punteggio attuale, senza altre carte): fase 7: +40 Copertura, +1 Molt, totale stimato 80 / 350." Sono 73 parole (`p_11_play_selected.png`). Nel briefing su desktop la casella sta a 200 px dalla carta (`p_05_prep_cardinfo.png`).
Perché è un problema: dentro ci sono 4 valute e 2 codici di fase. "Cosa ferma" arriva solo alla parola 12.
Fix proposto: prima riga "Ferma: Ransomware, Distruzione dati (fase 7)". Seconda riga "Costa 2 crediti · +40 Copertura · +1 Molt". "Nella realtà" e "Limite" dietro "Dettagli" (o nel pulsante "Come funziona", che c'è già). L'anteprima in forma breve: "Se blocca: Difesa 80 / 350".
Da non rompere: il testo "Limite", che è il punto più corretto sul piano della sicurezza: si sposta, non si taglia.

### [S2] H6 - Profilo avanzato: bonus attivi invisibili nel briefing
Dove: briefing con `deck=zerotrust&threat=3&hq=max` (`d_prep_prog_full.png`)
Cosa vede Marta: Resilienza con 4 quadrati invece di 3, Soglia 385 invece di 350, carte con "+65" e "+60" in verde, 13 carte invece di 14 (manca Hardening perimetro). Nessuna riga dice "Mazzo Zero Trust, Minaccia 3, QG attivo" né perché i numeri sono cambiati.
Perché è un problema: chi rigioca non collega le scelte fatte nel menu iniziale a ciò che vede, e i numeri verdi sembrano un errore.
Fix proposto: sotto la barra di stato una riga "Mazzo Zero Trust · Minaccia 3 · QG attivo", con un tocco che apre il riepilogo degli effetti. Al passaggio sul "+60" verde: "+20 dal Laboratorio del QG".

### [S2] H2 - Nuova campagna (profilo avanzato): 4 mazzi, 9 livelli, 403 parole
Dove: "Scegli mazzo e minaccia" (`p_g_26_newcampaign.png`, `js/game/profileui.js`)
Cosa vede Marta: 4 mazzi, 9 pulsanti di livello (0-8) e 8 righe di minaccia, di cui 6 "Bloccato: Completa la campagna al livello N con lo stesso mazzo". In tutto 403 parole e 15 pulsanti. "Parte con il joker Zero Trust" non dice cosa fa il joker. La riga "Il Quartier generale è attivo" è nascosta dietro la barra dei pulsanti.
Perché è un problema: H2 e H4. Questa è la vera "scelta del mazzo" e non mostra la conseguenza (H6).
Fix proposto: mostrare solo i livelli sbloccati più uno, e il resto come "altri 6 livelli da sbloccare". Sotto ogni mazzo l'effetto del joker in una riga ("Zero Trust: nelle fasi 4-7 ogni blocco dà +2 Molt"). Spostare la riga del QG sopra i pulsanti.

### [S2] H1 - Le notifiche "Obiettivo sbloccato" coprono il gioco
Dove: toast degli obiettivi (`js/game/codex.js`)
Cosa vede Marta: fino a 3 riquadri impilati (circa 240 px) che coprono le colonne 3-5 a fine attacco (`d_shop.png` stato intermedio), il titolo "SERVER SEQUESTRATO" e il server (`d_reward.png`), il titolo dell'Archivio (`d_codex.png`), e il 60% dello schermo del telefono nel debrief e nel negozio (`m_debrief.png`, `m_shop.png`). Il primo arriva già al primo turno ("Primo contatto +25 XP", `p_10_play_t1.png`).
Perché è un problema: coprono proprio i momenti che spiegano l'esito e premiano. E XP è una valuta che Marta non ha ancora incontrato.
Fix proposto: una notifica alla volta, alta una riga ("Obiettivo: Ultima linea +50 XP"), in un angolo in basso. Durante attacco e debrief si accodano e compaiono nella schermata ricompensa.
Da non rompere: il suono e il riquadro dorato dell'obiettivo.

### [S3] H5 - Ricompensa "server sequestrato": quarta valuta e una stella senza indizio
Dove: `d_reward.png`
Cosa vede Marta: stelle 1/3, "Analista SOC +100 XP 385/400", "Reputazione 1 +1", "Dorso carte Scacchiera". La terza stella è vuota e senza testo, mentre la seconda dice come ottenerla. "Reputazione" non dice a cosa serve.
Perché è un problema: XP, grado, Reputazione e stelle arrivano insieme, in una schermata da circa 60 parole.
Fix proposto: un indizio per ogni stella vuota. Sotto Reputazione: "si spende nel Quartier generale".
Da non rompere: l'apertura del server (animazione) e le 3 stelle.

### [S2] H5 - "Archivio MITRE": il nome non dice niente a Marta
Dove: pulsante del titolo e schermata dell'Archivio (`codex.js:167-175`, `d_codex.png`, `p_g_24_codex_difese.png`)
Cosa vede Marta: "COLLEZIONE / Archivio MITRE", 15 di 54 voci, ogni voce con un codice T. La scheda Difese è una griglia di 26 "??? Da scoprire" senza nome.
Perché è un problema: "MITRE" è il nome di un'organizzazione. Il pulsante del titolo non dice cosa c'è dentro.
Fix proposto: "Enciclopedia degli attacchi", con il sottotitolo "tecniche dal catalogo MITRE ATT&CK". Codici T solo nella scheda di dettaglio. Per le voci bloccate, il nome della fase o della carta se già vista nel negozio ("Lista applicazioni · non ancora usata").

### [S2] H5 - Atto II: acronimi nel nome della carta
Dove: carte Atto II (`data.js`: fido, sbom, waf, casb, honeytok), attacco Atto II (`d_act2.png`), briefing (`p_40_act2_prep.png`)
Cosa vede Marta: "SBOM e verifica del codice", "MFA a prova di phishing", "CASB e controllo cloud", "WAF e patch virtuale", "Honeytoken", tecnica "Tunnel DNS" (T1071.004). La collezione sale a 17 carte da cui sceglierne 10. Il briefing arriva a 430 parole insieme al modale delle regole.
Perché è un problema: in 4 nomi l'acronimo viene per primo. Marta legge "SBOM" e si ferma.
Fix proposto: prima la parte in italiano, poi l'acronimo, nel limite di lunghezza della carta: "Verifica del codice (SBOM)", "Login a prova di phishing (MFA)", "Controllo del cloud (CASB)", "Filtro web (WAF)", "Credenziale esca (honeytoken)".
Da non rompere: i nomi ufficiali nella descrizione "Nella realtà".

### [S3] H5 - Operazione del giorno ed eventi: gergo nei testi brevi
Dove: pannello della giornata (`p_f_23_daily.png`), evento (`d_event.png`)
Cosa vede Marta: "Un centro di scambio di indicatori (ISAC) ti avvisa", "Soglia di Difesa: 450", "Allenamento" accanto a "Gioca (1 tentativo)". Nell'evento: "una iniezione SQL sul portale clienti", "Prossimo attacco: +1 riserva".
Perché è un problema: frasi brevi e ben fatte, ma con una parola chiave non spiegata.
Fix proposto: "Un centro dove le aziende si scambiano le tracce degli attacchi (ISAC) ti avvisa". "Iniezione SQL: un comando nascosto in un modulo del sito per leggere il database". Etichetta "+1 riserva" con la spiegazione al tocco.
Da non rompere: le scelte dell'evento con la conseguenza scritta sul pulsante.

### [S3] H4 - Profilo e carriera: 600 parole
Dove: `p_f_22_profilo.png`
Cosa vede Marta: 8 gradi con XP e sblocchi, mazzi di partenza, livelli di minaccia per mazzo, cosmetici, statistiche. A 0 XP mostra tutto ciò che è bloccato.
Perché è un problema: per una schermata facoltativa è accettabile, ma a profilo vuoto è un muro.
Fix proposto: a profilo nuovo mostrare grado attuale, prossimo grado e cosa sblocca. Il resto in sezioni chiuse.

---

## Tabella riepilogativa (severità, poi sforzo)

| # | Sev | Euristica | Problema | Sforzo |
|---|---|---|---|---|
| 1 | S1 | H5 | Codici T e "ATT&CK" sulle carte e nel debrief | S |
| 2 | S1 | H1 | Debrief sotto la piega, Avanza/Scarta visibili in debrief | S |
| 3 | S1 | H5 | 10 contatori visibili nell'attacco, doppioni nel negozio | S |
| 4 | S1 | H1 | Briefing: carte e "Inizia l'attacco" sotto la piega, 10 tocchi a mazzo vuoto | M |
| 5 | S1 | H6 | La carta non dice cosa ferma (faccia, telefono senza hover) | M |
| 6 | S1 | H6 | Negozio: offerte non collegate alla prossima missione | M |
| 7 | S1 | H1 | Attacco: mano sotto la piega (desktop), slot coperti (telefono) | M |
| 8 | S2 | H8 | "PASSA" sembra un comando | S |
| 9 | S2 | H9 | Scarta/Come funziona spenti senza motivo | S |
| 10 | S2 | H8 | Turni 1-3 vs fasi 1-7, "Preparazione" doppia | S |
| 11 | S2 | H5 | Molt/Copertura/Difesa senza legenda sullo schermo | S |
| 12 | S2 | H1 | Interruttori audio/CRT accanto ad Avanza | S |
| 13 | S2 | H1 | Notifiche obiettivo impilate sopra il gioco | S |
| 14 | S2 | H6 | Profilo avanzato: bonus attivi invisibili nel briefing | S |
| 15 | S2 | H8 | Stessa parola, cose diverse (Crediti, Collezione, Stagista...) | S |
| 16 | S2 | H5 | "Archivio MITRE" e voci bloccate senza nome | S |
| 17 | S2 | H5 | Acronimi nel nome delle carte Atto II | S |
| 18 | S2 | H4 | Regole Riserve/Fasi senza informazioni: 154 parole | S |
| 19 | S2 | H9 | Avanza senza difese, nessun avviso | S |
| 20 | S2 | H7 | Debrief senza conto e senza "prossima volta" | M |
| 21 | S2 | H6 | Descrizione carta di 56-73 parole, la parte utile in fondo | M |
| 22 | S2 | H4 | Briefing: Soglia/Riserve/Fasi note + profilo di 7 righe | M |
| 23 | S2 | H1 | Negozio: mappa in piega, uscita a y 1345 | M |
| 24 | S2 | H5 | Joker, debiti, edizioni, servizi tutti al primo negozio | M |
| 25 | S2 | H2 | Nuova campagna: 9 livelli, 403 parole | M |
| 26 | S3 | H2 | Slot "Joker: si comprano nel negozio" in missione 1 | S |
| 27 | S3 | H5 | Ricompensa: stella senza indizio, Reputazione senza scopo | S |
| 28 | S3 | H5 | Giornata ed eventi: ISAC, iniezione SQL | S |
| 29 | S3 | H4 | Profilo e carriera, 600 parole | S |

## Top 10 fix

1. Riga "Ferma: <tecnica> · fase N" su ogni carta nel briefing e nel negozio; nel negozio etichetta "Utile a <prossima città>".
2. Mazzo della missione già pieno con le 10 carte consigliate, più una barra fissa "10 su 10 · Inizia l'attacco" sempre visibile.
3. Attacco in 800 px: slot più bassi e mano agganciata in basso su desktop; su telefono la mano non copre gli slot.
4. Debrief portato in vista a fine attacco, con Avanza/Scarta/Come funziona nascosti e notifiche XP in coda.
5. Debrief con due spunte ("Difesa 1320 = 165 x 8 su 350", "Fase 7 bloccata") e una riga "Prossima volta".
6. Codici T e "ATT&CK" via dalle carte e dal debrief, spostati nel dettaglio; intestazione della carta rossa "ATTACCO".
7. Ogni contatore solo dove serve: nell'attacco Difesa/soglia, Crediti e Resilienza; Fondi nel negozio; Collezione nel briefing.
8. Riga fissa sotto l'HUD "Punti = Copertura x Molt · supera 350"; "PASSA" diventa "SUPERATA"; chip "Turno 1 · fasi 1-3".
9. Conferma su "Avanza" quando le fasi da risolvere non hanno difese e i crediti bastano; testo di motivo sui pulsanti spenti.
10. Regole nuove in una frase sola (Riserve: 14 parole) + "Dettagli"; nel primo negozio solo Carte e Joker, Debiti e Servizi dopo.

---

## Contatori e valute (conteggio)

Nella partita sono 13: Resilienza, Fondi, Collezione, mazzo "N su 10", Crediti, Copertura, Molt, Difesa, Soglia, Riserve, Fasi note, Scarti (Scarta 3), analisi SOC gratuite. A questi si aggiungono i joker "N su 4", i debiti e il turno "N di 3".
Nel profilo sono 8: XP, Grado, Reputazione, stelle del server, server aperti, campagne, Serie (giornata), Archivio % (N di 54) con 25 obiettivi. Livello di minaccia e livelli del QG sono impostazioni, non valute.

Contatori visibili insieme:
- Attacco (`p_10_play_t1.png`): 10 (Copertura, Molt, Difesa/soglia, Resilienza, Fondi, Collezione, Crediti, Scarta, Turno, "Molt +N" x7). Ne servono 4.
- Negozio (`d_shop.png`): 3, ma Fondi e Collezione sono ripetuti due volte.
- Briefing (`d_prep.png`): 6 (Resilienza, Fondi, Collezione, Soglia, Riserve, Fasi note) più "N su 10".

## Parole e pulsanti per schermata (1280x800 se non indicato)

| Schermata | Parole visibili | Pulsanti (sopra la piega) | Azione principale sopra la piega? | Screenshot |
|---|---|---|---|---|
| Nuova campagna, profilo avanzato | 403 | 15 | sì | `p_g_26_newcampaign.png` |
| Briefing M1 | 245 | 27 (21) | no (y 1105) | `d_prep_full.png` |
| Briefing M1, telefono | 236 | 27 (1) | no | `m_04_prep_fresh.png` |
| Briefing Atto II M1 + modale | 430 | 28 | no | `p_40_act2_prep.png` |
| Attacco turno 1 | 220 (+52 nella riga info) | 28 (23) | Avanza sì, mano no | `p_10_play_t1.png` |
| Carta selezionata (testo info) | 73 | - | - | `p_11_play_selected.png` |
| Debrief vittoria (pagina) | 407 | 31 | no (y 820+) | `d_debrief_full.png` |
| Debrief sconfitta (solo debrief) | circa 300 | 8 (7 "Guarda l'attacco" + Vai al negozio) | no | `p_31_debrief_loss_scrolled.png` |
| Negozio | 247 | 14 (2 azioni) | no (y 1345) | `d_shop_full.png` |
| Negozio, telefono | 241 | 14 (0 azioni) | no | `m_shop.png` |
| Server sequestrato | circa 60 | 2 | sì | `d_reward.png` |
| Evento | circa 60 | 3 scelte | sì | `d_event.png` |
| Boss Eclissi (scheda) | circa 60 | 1 | sì | `d_boss.png` |
| Archivio MITRE | circa 120 | 30 voci + 4 | sì | `d_codex.png` |
| Operazione del giorno (pannello) | circa 95 | 3 | sì | `p_f_23_daily.png` |
| Quartier generale | circa 110 | 13 | sì | `p_g_21_hq.png` |
| Profilo e carriera | 598 | 6 | sì (Chiudi) | `p_f_22_profilo.png` |

## Gergo per schermata (parole che per Marta non significano nulla)

- **Nuova campagna**: Zero Trust, Purple team, joker, Hardening perimetro, Resilienza, crediti, fondi, minaccia, SOC (analisi SOC), riserva, Red e blue team, CSIRT, XP.
- **Briefing**: Hacktivisti, Soglia, Riserve, Fasi note, Collezione, Fondi, Resilienza, Profilo dell'avversario, Ricognizione, Armamento, Consegna, Exploit, Installazione, Comando (C2), Obiettivo, Scansione attiva, Raccolta identità, Strumenti comprati, Malware su misura, Spear phishing, Exploit web, Account fantasma, Avvio automatico, C2 su HTTPS, Esfiltrazione, Threat intelligence, DLP, EDR, Proxy con ispezione, Patch management, Hardening perimetro, Macro disattivate, Monitoraggio DNS, Igiene social, Audit account.
- **Attacco**: ATT&CK, T1595 / T1588.002 / T1566.001 / T1136 / T1071.001 / T1041 (codici T), Molt, Copertura, Difesa, Crediti, Scarta, Passa, Bloccata, Possibili, carta coperta, Analisi del SOC, Riserve dell'attaccante, Joker, Preparazione / Intrusione / Impatto, backdoor (nella "!" della fase 5), kill chain (Regole).
- **Debrief**: codici T, "la coprono", Conseguenze, backdoor, dati esfiltrati, fasi note, Resilienza, Apache Struts, patch, crediti risparmiati, fondi.
- **Negozio**: Joker, Debiti tecnici, Shadow IT, Sistema legacy, Polizza cyber, Esercitazione, Olografica (edizione), Potenziamento, Copertura, Rinnova, Lista applicazioni, Sorveglianza domini, Hardening perimetro, Collezione, Fondi, Resilienza.
- **Eventi**: iniezione SQL, divulgazione, riserva, fondi.
- **Server sequestrato**: XP, Analista SOC, Reputazione, dorso carte, stelle.
- **Quartier generale**: Reputazione, Sala SOC, Monitoraggio 24/7, analisi SOC, Rete partner (ISAC), Threat intelligence, Hardening di base, Piano di risposta, Resilienza massima.
- **Profilo**: Analista SOC, Threat hunter, Incident responder, Incident manager, Responsabile CSIRT, CISO, livelli di minaccia, mazzi di partenza, dorso.
- **Archivio MITRE**: MITRE, codici T, "controlli di sicurezza", Phishing esplorativo, Dominio sosia, Chiavetta infetta, Accesso remoto esposto.
- **Operazione del giorno**: ISAC, indicatori, Soglia di Difesa, Serie, Allenamento.
- **Atto II**: SBOM, MFA a prova di phishing, CASB, WAF, patch virtuale, Honeytoken, Tunnel DNS (T1071.004), Aggiornamento avvelenato, Account cloud rubato, Servizio di sistema, Threat hunting, Red team, Playbook.
- **Boss Eclissi**: MITRE T1562, Impair Defenses, "fase spenta".

## Glossario minimo

Una riga in italiano semplice per termine, da usare come etichetta o testo a un tocco. I fatti di sicurezza sono quelli del gioco (`js/data.js`) e del framework reale.

**Regole del gioco**
- **Copertura**: i punti che una difesa aggiunge quando blocca un attacco.
- **Molt**: il moltiplicatore dei punti; ogni blocco lo alza (+2 nelle fasi 1-3, +1 nelle 4-7).
- **Difesa (punteggio)**: Copertura x Molt; per vincere deve arrivare alla soglia.
- **Soglia**: il punteggio minimo per respingere l'attacco.
- **Crediti**: l'energia del turno; ogni carta ne costa alcuni, quelli non spesi passano al turno dopo.
- **Fondi**: i soldi per il negozio tra una missione e l'altra.
- **Collezione**: tutte le tue carte; il mazzo sono le 10 che porti in missione.
- **Resilienza**: le vite della campagna; perdi una missione, ne perdi una; a zero la campagna finisce.
- **Riserve**: i tentativi di scorta dell'attaccante; se lo blocchi, riprova con un'altra tecnica nella stessa fase.
- **Fasi note**: quante carte dell'attaccante sono già scoperte quando inizia l'attacco.
- **Passa / Superata**: l'attaccante ha superato quella fase perché nessuna difesa adatta l'ha fermato.
- **Scarta**: cambi una carta in mano con una nuova del mazzo.
- **Analisi del SOC**: scopri una carta coperta dell'attaccante prima di difenderti; la prima di ogni turno è gratis.
- **Joker**: un potere che resta attivo per tutta la campagna.
- **Debito tecnico**: fondi subito in cambio di uno svantaggio che resta finché non lo paghi.
- **Edizioni (Foil, Olografica, Certificata)**: versione speciale di una carta: Foil +20 Copertura, Olografica +1 Molt per blocco, Certificata costa 1 credito in meno.
- **Potenziamento**: una carta vale +15 Copertura per il resto della campagna.
- **XP / Grado**: esperienza che fa salire di grado nel profilo e sblocca mazzi e cosmetici.
- **Reputazione**: la moneta del Quartier generale, si guadagna con le stelle dei server.
- **Server sequestrato / stelle**: il premio dopo una missione; più stelle, più XP e Reputazione.
- **Livello di minaccia**: difficoltà extra per chi rigioca, una regola più dura per livello.

**Kill chain (le 7 fasi, modello Cyber Kill Chain di Lockheed Martin)**
- **Kill chain**: le 7 tappe che un attaccante percorre in ordine; fermarne una spezza la catena.
- **Ricognizione**: l'attaccante studia il bersaglio e raccoglie informazioni.
- **Armamento**: prepara gli strumenti d'attacco, per esempio un malware.
- **Consegna**: fa arrivare l'attacco alla vittima (email, chiavetta, sito).
- **Exploit**: sfrutta una falla per entrare.
- **Installazione**: si sistema dentro per poter restare.
- **Comando (C2)**: il malware riceve ordini a distanza dall'attaccante ("Command and Control").
- **Obiettivo**: ruba, cifra o distrugge i dati.

**Attacchi e tecniche**
- **MITRE ATT&CK**: catalogo pubblico delle tecniche usate dagli attaccanti reali, curato dall'ente no-profit MITRE.
- **Codice T (es. T1566.001)**: il numero della tecnica in quel catalogo; la parte dopo il punto è una variante.
- **Hacktivisti**: attivisti che attaccano per una causa politica o sociale.
- **Malware**: programma dannoso.
- **Phishing / Spear phishing**: email truffa; "spear" è quella scritta su misura per una persona.
- **Phishing esplorativo**: messaggi truffa per raccogliere informazioni, non per infettare.
- **Dominio sosia**: indirizzo web quasi identico a quello vero, per ingannare.
- **Exploit web**: attacco che sfrutta una falla di un sito o di un portale.
- **Account fantasma**: un account creato dall'attaccante per rientrare quando vuole.
- **Avvio automatico**: il malware si riavvia da solo a ogni accensione.
- **C2 su HTTPS**: il canale di comando nascosto nel normale traffico web cifrato.
- **Tunnel DNS**: dati e comandi nascosti nelle richieste dei nomi dei siti (DNS).
- **Esfiltrazione**: copiare di nascosto i dati fuori dalla rete.
- **Ransomware**: malware che cifra i dati e chiede un riscatto.
- **Backdoor**: un accesso nascosto lasciato per tornare.
- **Iniezione SQL**: un comando nascosto in un campo di un sito per leggere o cambiare il database.
- **Aggiornamento avvelenato**: malware nascosto dentro un aggiornamento vero del fornitore.
- **Shadow IT**: programmi e servizi usati senza che l'IT lo sappia.
- **Sistema legacy**: un sistema vecchio che non riceve più aggiornamenti.
- **Impair Defenses (T1562)**: l'attaccante spegne o acceca i controlli di sicurezza.

**Difese**
- **DLP**: Data Loss Prevention, blocca l'uscita di dati riservati dalla rete.
- **EDR**: sorveglia i computer e ferma i comportamenti sospetti, anche di malware mai visti.
- **MFA**: per entrare serve un secondo fattore (codice, app, chiavetta) oltre alla password.
- **MFA a prova di phishing**: secondo fattore legato al sito vero (chiave FIDO2, passkey), che una pagina falsa non può rubare.
- **Proxy con ispezione**: apre e controlla il traffico web cifrato in uscita.
- **Patch management**: installare in tempo gli aggiornamenti che chiudono le falle note.
- **Hardening perimetro**: chiudere porte e servizi inutili visibili da internet.
- **Threat intelligence**: informazioni sugli attaccanti e sui loro strumenti, raccolte prima.
- **Igiene social**: regole su cosa si pubblica online, per dare meno informazioni.
- **Formazione**: le persone imparano a riconoscere le truffe.
- **Macro disattivate**: i documenti scaricati da internet non possono eseguire macro.
- **Audit account**: controlli periodici che trovano gli account che nessuno ha chiesto.
- **Monitoraggio DNS**: guarda le richieste dei nomi dei siti per notare quelle anomale.
- **Backup offline**: copia dei dati scollegata dalla rete, per ripartire senza pagare.
- **Lista applicazioni**: sui computer girano solo i programmi approvati.
- **Sorveglianza domini**: avvisa quando qualcuno registra un indirizzo simile al tuo.
- **Privilegi minimi**: ognuno ha solo i permessi che gli servono.
- **Segmentazione di rete**: la rete è divisa in zone, un danno non passa da una all'altra.
- **SBOM**: l'elenco dei componenti dentro un software, per sapere cosa controllare e aggiornare.
- **WAF / patch virtuale**: filtro davanti al sito che blocca le richieste d'attacco; la "patch virtuale" è una sua regola che chiude una falla in attesa della correzione vera.
- **CASB**: controlla chi usa quali servizi cloud e come.
- **Honeypot / Honeytoken**: un sistema esca / un dato esca (es. una password finta): se qualcuno li usa, scatta l'allarme.
- **Zero Trust**: nessun accesso è fidato solo perché viene da dentro la rete; ogni accesso va verificato.

**Persone e organizzazioni**
- **SOC**: la squadra che sorveglia la rete giorno e notte.
- **CSIRT**: la squadra che risponde agli incidenti informatici (Scudo è quella nazionale di Calvera).
- **CISO**: il responsabile della sicurezza informatica di un'organizzazione.
- **ISAC**: centro dove le organizzazioni dello stesso settore si scambiano informazioni sugli attacchi.
- **Indicatori (IoC)**: tracce tecniche lasciate da un attacco, come indirizzi o file.
- **Red team / Blue team / Purple team**: chi simula l'attacco / chi difende / i due che lavorano insieme.
- **Threat hunting**: cercare attivamente attaccanti già nascosti nella rete.
- **Playbook**: la procedura scritta da seguire per un tipo di incidente.
- **Bug bounty**: una ricompensa a chi trova e segnala una falla.
