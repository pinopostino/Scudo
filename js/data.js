/* Dati di gioco: fasi, tecniche dell'attaccante, difese, joker, missioni della campagna, icone.
   Per aggiungere contenuti basta modificare questo file: la logica sta in js/game/. */
window.SLC = window.SLC || {};
(function (G) {
  G.PHASES = ['Ricognizione', 'Armamento', 'Consegna', 'Exploit', 'Installazione', 'Comando (C2)', 'Obiettivo'];

  // Un attacco si risolve in tre turni: ogni turno copre alcune fasi della kill chain.
  G.TURNS = [
    { n: 'Preparazione', ph: [0, 1, 2] },
    { n: 'Intrusione', ph: [3, 4] },
    { n: 'Impatto', ph: [5, 6] },
  ];

  // Tecniche possibili per ogni fase. k = chiave interna, id = codice MITRE ATT&CK, i = icona.
  G.TECH = [
    [ { k: 'scan', id: 'T1595', i: 'cross', n: 'Scansione attiva', d: 'Sonda la rete dall\'esterno per trovare porte e servizi esposti.' },
      { k: 'osint', id: 'T1589', i: 'eye', n: 'Raccolta identità', d: 'Raccoglie nomi, ruoli ed email dei dipendenti da fonti pubbliche.' },
      { k: 'infophish', id: 'T1598', i: 'mail', n: 'Phishing esplorativo', d: 'Scrive ai dipendenti fingendosi un collega per farsi dare informazioni.' } ],
    [ { k: 'maldev', id: 'T1587.001', i: 'bug', n: 'Malware su misura', d: 'Sviluppa un malware costruito apposta per questo bersaglio.' },
      { k: 'domain', id: 'T1583.001', i: 'globe', n: 'Dominio sosia', d: 'Registra un dominio quasi identico a quello dell\'organizzazione.' },
      { k: 'tool', id: 'T1588.002', i: 'crate', n: 'Strumenti comprati', d: 'Compra sul mercato nero strumenti d\'attacco già pronti.' } ],
    [ { k: 'phish', id: 'T1566.001', i: 'hook', n: 'Spear phishing', d: 'Invia una email mirata con un allegato malevolo.' },
      { k: 'usb', id: 'T1091', i: 'usb', n: 'Chiavetta infetta', d: 'Lascia un supporto USB dove un dipendente lo troverà.' },
      { k: 'remote', id: 'T1133', i: 'door', n: 'Accesso remoto esposto', d: 'Entra da una VPN o da un desktop remoto raggiungibile da Internet.' },
      { k: 'supply', id: 'T1195.002', i: 'boxin', n: 'Aggiornamento avvelenato', d: 'Infetta l\'aggiornamento di un software di cui l\'organizzazione si fida.' } ],
    [ { k: 'pubexp', id: 'T1190', i: 'bolt', n: 'Exploit web', d: 'Sfrutta una vulnerabilità nota di un servizio raggiungibile da Internet.' },
      { k: 'macro', id: 'T1204.002', i: 'file', n: 'Macro malevola', d: 'L\'utente apre il file e ne esegue il codice.' },
      { k: 'valid', id: 'T1078', i: 'idcard', n: 'Credenziali rubate', d: 'Usa nome utente e password veri, comprati o rubati altrove.' } ],
    [ { k: 'autorun', id: 'T1547', i: 'power', n: 'Avvio automatico', d: 'Il malware si registra per ripartire a ogni accensione.' },
      { k: 'acct', id: 'T1136', i: 'ghost', n: 'Account fantasma', d: 'Crea un nuovo account per rientrare quando vuole.' },
      { k: 'service', id: 'T1543.003', i: 'gear', n: 'Servizio di sistema', d: 'Si installa come servizio di Windows, con i privilegi più alti.' } ],
    [ { k: 'c2web', id: 'T1071.001', i: 'antenna', n: 'C2 su HTTPS', d: 'Riceve ordini nascosto nel normale traffico web.' },
      { k: 'c2dns', id: 'T1071.004', i: 'arrows', n: 'Tunnel DNS', d: 'Riceve ordini nascosto nelle richieste DNS.' },
      { k: 'rat', id: 'T1219', i: 'screen', n: 'Assistenza remota', d: 'Usa un normale programma di assistenza remota per comandare la macchina.' } ],
    [ { k: 'ransom', id: 'T1486', i: 'dollar', n: 'Ransomware', d: 'Cifra i dati e chiede un riscatto.' },
      { k: 'exfil', id: 'T1041', i: 'boxout', n: 'Esfiltrazione', d: 'Copia i dati fuori dalla rete attraverso il canale di comando.' },
      { k: 'wipe', id: 'T1485', i: 'flame', n: 'Distruzione dati', d: 'Cancella o sovrascrive i dati per fermare l\'organizzazione.' } ],
  ];

  // c = costo in crediti, p = punti Copertura, x = tecniche che la carta ferma.
  // start: true = fa parte della collezione iniziale; le altre si comprano durante la campagna.
  G.DEFS = [
    { k: 'hard', start: true, n: 'Hardening perimetro', c: 2, p: 30, i: 'shield', x: ['scan', 'remote'], d: 'Chiude porte e servizi inutili: da fuori si vede e si raggiunge poco.' },
    { k: 'social', start: true, n: 'Igiene social', c: 1, p: 20, i: 'bubble', x: ['osint'], d: 'Regole su cosa si pubblica online: meno informazioni da raccogliere.' },
    { k: 'ti', start: true, n: 'Threat intelligence', c: 2, p: 30, i: 'lens', x: ['tool'], d: 'Conosci in anticipo gli strumenti già usati dall\'avversario e sai riconoscerli.' },
    { k: 'mailf', start: true, n: 'Filtro email', c: 2, p: 40, i: 'mail', x: ['phish', 'infophish'], d: 'Blocca i messaggi malevoli prima che arrivino nella casella.' },
    { k: 'usbb', start: true, n: 'Blocco porte USB', c: 1, p: 25, i: 'usb', x: ['usb'], d: 'I computer aziendali rifiutano i supporti non autorizzati.' },
    { k: 'train', start: true, n: 'Formazione', c: 2, p: 30, i: 'person', x: ['phish', 'infophish', 'usb'], d: 'I dipendenti riconoscono l\'inganno e non ci cascano.' },
    { k: 'patch', start: true, n: 'Patch management', c: 2, p: 40, i: 'plus', x: ['pubexp'], d: 'Le vulnerabilità note vengono corrette prima che qualcuno le sfrutti.' },
    { k: 'nomacro', start: true, n: 'Macro disattivate', c: 1, p: 25, i: 'doc', x: ['macro'], d: 'I documenti arrivati da Internet non possono eseguire macro.' },
    { k: 'edr', start: true, n: 'EDR', c: 3, p: 45, i: 'radar', x: ['maldev', 'autorun', 'service', 'ransom'], d: 'Endpoint Detection and Response: sorveglia i computer e ferma i comportamenti anomali, anche quelli di un malware mai visto.' },
    { k: 'audit', start: true, n: 'Audit account', c: 1, p: 25, i: 'key', x: ['acct'], d: 'Controlli periodici trovano gli account che nessuno ha richiesto.' },
    { k: 'proxy', start: true, n: 'Proxy con ispezione', c: 2, p: 35, i: 'lock', x: ['c2web', 'exfil'], d: 'Apre e controlla il traffico web cifrato in uscita.' },
    { k: 'dnsmon', start: true, n: 'Monitoraggio DNS', c: 2, p: 30, i: 'antenna', x: ['c2dns'], d: 'Nota le richieste DNS anomale per volume e forma.' },
    { k: 'backup', start: true, n: 'Backup offline', c: 2, p: 40, i: 'disk', x: ['ransom', 'wipe'], d: 'Una copia dei dati che l\'attaccante non può raggiungere: si ripristina invece di pagare.' },
    { k: 'dlp', start: true, n: 'DLP', c: 1, p: 35, i: 'wall', x: ['exfil'], d: 'Data Loss Prevention: impedisce ai dati riservati di lasciare la rete.' },
    { k: 'mfa', n: 'MFA', c: 2, p: 40, i: 'phone', x: ['remote', 'valid'], d: 'Per entrare serve un secondo fattore: una password rubata, da sola, non basta più.' },
    { k: 'domwatch', n: 'Sorveglianza domini', c: 1, p: 25, i: 'flag', x: ['domain'], d: 'Ti avvisa quando qualcuno registra un dominio simile al tuo.' },
    { k: 'vendor', n: 'Verifica fornitori', c: 2, p: 35, i: 'check', x: ['supply'], d: 'Controlli di sicurezza su chi ti fornisce software e servizi, e sui loro aggiornamenti.' },
    { k: 'least', n: 'Privilegi minimi', c: 2, p: 35, i: 'steps', x: ['service', 'acct'], d: 'Ogni utente ha solo i permessi che gli servono: senza diritti di amministratore non si installa nulla.' },
    { k: 'allow', n: 'Lista applicazioni', c: 2, p: 35, i: 'list', x: ['rat', 'macro', 'usb'], d: 'Sui computer girano solo i programmi approvati: né un programma di assistenza remota non autorizzato, né quello nascosto in una chiavetta.' },
    { k: 'segm', n: 'Segmentazione di rete', c: 2, p: 45, i: 'grid', x: ['wipe', 'ransom'], d: 'La rete è divisa in zone: un danno in una zona non raggiunge le altre.' },
  ];

  G.EDITIONS = {
    foil: { n: 'Foil', e: 'vale 20 Copertura in più' },
    holo: { n: 'Olografica', e: 'ogni blocco dà 1 Molt in più' },
    cert: { n: 'Certificata', e: 'costa 1 credito in meno' },
  };

  // e = effetto nel gioco, l = cosa significa nella realtà. Gli effetti sono implementati in js/game/.
  // debt: true = un debito tecnico. Non si compra: si accetta in cambio di fondi (gain) e si estingue pagando price.
  G.JOKERS = [
    { k: 'honey', i: 'bug', n: 'Honeypot', price: 4, s: 'Una fase passa: si gira la prossima carta coperta.', e: 'Quando una fase non viene bloccata, la prima carta ancora coperta dei turni successivi si gira.', l: 'Un honeypot è un sistema esca: l\'attaccante ci perde tempo e si fa notare.' },
    { k: 'depth', i: 'wall', n: 'Difesa in profondità', price: 6, s: '3 fasi bloccate con 2 difese ognuna: Molt ×2.', e: 'A fine attacco, se almeno 3 fasi sono state bloccate e in ognuna avevi schierato 2 difese, il Molt raddoppia (x2).', l: 'Nessuna difesa è perfetta: più strati indipendenti rendono improbabile che cedano tutti.' },
    { k: 'shadow', i: 'ghost', n: 'Shadow IT', debt: true, gain: 4, price: 6, s: 'Ogni attacco una fase non accetta difese.', e: 'Debito. A ogni attacco una fase a caso tra la 1 e la 6 non può ricevere difese.', l: 'Lo shadow IT sono i sistemi usati senza che il reparto IT lo sappia: comodi, ma nessuno li protegge.' },
    { k: 'intern', i: 'person', n: 'Stagista', price: 4, s: 'Ogni turno: una carta gratis, un\'altra scartata.', e: 'All\'inizio di ogni turno una carta a caso in mano costa 0 crediti per quel turno e un\'altra carta a caso viene scartata.', l: 'Chi non è formato può aiutare molto o fare danni: l\'errore umano è tra le cause più frequenti di incidente.' },
    { k: 'bounty', i: 'dollar', n: 'Bug bounty', price: 5, s: 'Fase 4 già nota, per 1 fondo.', e: 'A inizio attacco la fase 4 (Exploit) è già nota. Paghi 1 fondo, tranne se era già nota. Senza fondi non si attiva.', l: 'Un programma di bug bounty paga ricercatori esterni perché segnalino le tue falle prima che le sfruttino i criminali.' },
    { k: 'legacy', i: 'disk', n: 'Sistema legacy', debt: true, gain: 4, price: 6, s: 'Un credito in meno a ogni turno.', e: 'Debito. Ricevi 1 credito in meno a ogni turno (3 invece di 4).', l: 'I sistemi vecchi fanno ancora lavoro prezioso, ma mantenerli sicuri costa sempre di più.' },
    { k: 'purple', i: 'arrows', n: 'Purple team', price: 6, s: 'Fermi tecnica e ripiego: +3 Molt.', e: 'Quando in una fase blocchi sia la tecnica dell\'attaccante sia il suo ripiego: +3 Molt.', l: 'Nel purple teaming chi simula l\'attacco e chi difende lavorano insieme, così la difesa conosce in anticipo le mosse.' },
    { k: 'zerotrust', i: 'lock', n: 'Zero Trust', price: 6, s: 'Blocchi nelle fasi 4-7: +2 Molt.', e: 'Ogni blocco nelle fasi 4-7 dà +2 Molt invece di +1.', l: 'Zero Trust: non fidarsi di nessuno solo perché è già dentro la rete, e verificare ogni accesso.' },
    { k: 'insurance', i: 'shield', n: 'Polizza cyber', price: 4, s: 'Un attacco perso non costa Resilienza, una volta.', e: 'Se perdi un attacco non perdi 1 Resilienza, ma il joker si distrugge. Non vale nell\'ultima missione.', l: 'Un\'assicurazione copre i danni economici, ma non impedisce l\'incidente.' },
    { k: 'soc247', i: 'radar', n: 'SOC 24/7', price: 5, s: 'Primo turno: analisi del SOC gratis.', e: 'Nel primo turno di ogni attacco tutte le analisi del SOC costano 0 crediti. Non vale contro il boss Silenzioso.', l: 'Un Security Operations Center sorveglia la rete a ogni ora: prima vedi, prima reagisci.' },
    { k: 'tabletop', i: 'doc', n: 'Esercitazione', price: 5, s: 'Una carta in più in mano.', e: 'Hai 1 carta in più in mano a ogni turno (6 invece di 5).', l: 'Nelle esercitazioni tabletop si simula un incidente a tavolino per arrivare preparati a quello vero.' },
  ];

  // Premessa della campagna, mostrata nella schermata iniziale e in quella finale.
  G.STORY = {
    intro: [
      ["Calvera è un paese piccolo e molto connesso.","Acqua, ospedali, energia, banche: tutto passa dalla rete.","E tutto ciò che passa dalla rete può essere raggiunto da fuori."],
      ["A Rocca Ardenza, la capitale, si vota tra sei settimane.","In città nessuno ha notato l'ombra che ha cominciato a mordere la luna."],
      ["Da oggi guidi Scudo, la squadra nazionale di risposta agli incidenti.","Poche persone, una sala operativa, un telefono che squilla quasi sempre di notte.","Quando un'infrastruttura viene attaccata, chiamano voi."],
      ["Nelle prossime settimane sei città verranno colpite, una dopo l'altra.","Sembrano attacchi senza legame.","Non lo sono."],
    ],
    win: 'All\'alba i risultati delle elezioni sono pubblicati e i sistemi di Calvera hanno retto. Eclissi non è sconfitta per sempre, ma stanotte la catena si è spezzata.',
    lose: 'Scudo non ha più le risorse per reggere un altro incidente e il governo scioglie la squadra. Ogni resoconto mostra dove la catena è passata: la prossima volta parti da lì.',
    // Capitolo 6: personaggi e scene tra le missioni (js/story.js le riproduce).
    // Battuta = [chi, testo, espressione]; espressione: n neutra (se manca), w tesa o preoccupata, s sorriso. Massimo due righe a battuta.
    cast: {
      alba: { n: "Alba Ferri", r: "Direttrice di Scudo" },
      nico: { n: "Nico Sarti", r: "Analista, prima settimana" },
      lince: { n: "Lince", r: "Cacciatore di minacce" },
      eclissi: { n: "Eclissi", r: "Canale non autorizzato" },
    },
    // La chiamata: Alba al telefono, all'inizio di ogni missione (la prima fa anche da prologo).
    calls: [
      [["alba", "Valdoria. Qualcuno sta bussando al portale dell'acquedotto."], ["alba", "Nico, è il tuo primo giorno: guarda e impara. Lince, con noi.", "s"]],
      [["alba", "San Brivio. All'ospedale girano email con finti referti in allegato."], ["alba", "In corsia nessuno può permettersi uno schermo nero. Muoviamoci.", "w"]],
      [["alba", "Altamare. Il terminal rifornisce mezza Calvera: se si ferma, si ferma il paese."], ["alba", "Accessi remoti dimenticati e password riciclate. Chiudiamo prima che entrino."]],
      [["alba", "Lumera. La banca è blindata: nessuno la attacca di fronte."], ["alba", "Guardate chi ha le chiavi: fornitori, manutentori. Stavolta si entra dal retro."]],
      [["alba", "Monteluce. Qualcuno è nella rete della centrale da mesi e non ha toccato nulla."], ["alba", "Un ospite silenzioso è il peggiore. Cerchiamolo.", "w"]],
      [["alba", "Rocca Ardenza. Notte delle elezioni, venerdì sera, uffici vuoti."], ["alba", "Hanno provato tutto sulle altre città. Stasera usano quello che hanno imparato.", "w"]],
    ],
    // Sala operativa: una scena per missione, con la variante per la vittoria e quella per la sconfitta.
    room: [
      { win: [
        ["nico", "Hacktivisti con uno strumento fatto così bene? Strano.", "w"],
        ["lince", "Non l'hanno scritto loro. Guarda la firma."],
        ["alba", "Un cerchio nero nel codice. Lo appuntiamo alla bacheca."],
        ["nico", "Un cerchio. Solo un cerchio. Perché mi mette i brividi?", "w"],
      ], loss: [
        ["alba", "I dati sono stati pubblicati. Valdoria lo sa, e lo sa anche la stampa."],
        ["nico", "Ho guardato i log troppo tardi. Se me ne fossi accorto prima...", "w"],
        ["lince", "Non è colpa tua. Tra i file rubati c'è una firma che non è loro: un cerchio nero."],
        ["alba", "Ripartiamo da lì. Appuntalo, Nico."],
      ] },
      { win: [
        ["nico", "I reparti sono tornati online. Un'infermiera mi ha anche ringraziato.", "s"],
        ["lince", "Il malware della Ryvex è troppo raffinato per una banda di estorsori."],
        ["lince", "Dentro c'è lo stesso cerchio nero di Valdoria."],
        ["alba", "Qualcuno li rifornisce. Anche questo va sulla bacheca."],
        ["nico", "Quindi non è rumore. Sono attacchi collegati.", "w"],
      ], loss: [
        ["alba", "Reparti fermi, procedure su carta, ambulanze deviate."],
        ["nico", "Tutti quegli schermi neri. Non riesco a smettere di pensare ai pazienti.", "w"],
        ["lince", "Guarda il codice: c'è lo stesso cerchio nero di Valdoria."],
        ["alba", "Allora dietro non c'è una banda sola. Prima l'ospedale, poi il resto."],
      ] },
      { win: [
        ["nico", "Il terminal è salvo. Ma una cosa mi sfugge: chi ha le password?", "w"],
        ["lince", "Comprate tutte dallo stesso venditore. Pagato in anticipo."],
        ["nico", "Pagato da chi?", "w"],
        ["lince", "Un committente anonimo. Qualcuno finanzia i Vorago."],
        ["alba", "Soldi, strumenti, una firma. C'è una regia."],
      ], loss: [
        ["alba", "Altamare è ferma. Code ai distributori fino a Lumera."],
        ["nico", "Hanno comprato password in giro: ne bastava una buona.", "w"],
        ["lince", "Tutte dallo stesso venditore, pagato in anticipo da un committente anonimo."],
        ["alba", "Qualcuno finanzia gli attacchi. Pensiamo a chi, non solo a come."],
      ] },
      { win: [
        ["nico", "La banca ha retto. Il rischio vero erano i fornitori, non la banca.", "s"],
        ["lince", "La Mano Terza non voleva soldi. Cercava l'elenco dei fornitori dello Stato."],
        ["alba", "Qualcuno studia come si entra nei ministeri."],
        ["nico", "Ministeri. Allora il bersaglio è molto più grosso di una banca.", "w"],
      ], loss: [
        ["alba", "Lumera ha subito una violazione. La banca era solida: sono passati dalla filiera."],
        ["lince", "Non volevano soldi. Hanno cercato l'elenco dei fornitori dello Stato."],
        ["nico", "Perché? Lo Stato non ha casseforti.", "w"],
        ["alba", "Perché in fondo a quell'elenco ci sono i ministeri. Teniamolo d'occhio."],
      ] },
      { win: [
        ["nico", "La centrale è salva. Eppure erano dentro da mesi, e nessuno lo sapeva.", "w"],
        ["lince", "Hanno aspettato. Chi aspetta ha una data in mente."],
        ["alba", "Nei loro sistemi c'è un calendario. Una sola data cerchiata in nero."],
        ["lince", "La notte delle elezioni. E il nome dell'operazione: Eclissi."],
        ["nico", "Eclissi. Come la luna.", "w"],
      ], loss: [
        ["alba", "Monteluce è rimasta senza corrente. Gli ospedali vanno a generatori."],
        ["nico", "Erano lì da mesi. Mesi! E non abbiamo visto niente.", "w"],
        ["lince", "Nei loro sistemi c'è un calendario. Una sola data cerchiata in nero."],
        ["lince", "La notte delle elezioni. L'operazione si chiama Eclissi."],
        ["alba", "Allora abbiamo una data. Una sola notte per rimediare."],
      ] },
      { win: [
        ["alba", "I voti sono al sicuro. I sistemi hanno retto fino all'ultimo."],
        ["nico", "Ho smesso di respirare alle undici. Ora riprendo.", "s"],
        ["lince", "Eclissi non è sparita per sempre. Ma stanotte la catena si è spezzata."],
        ["alba", "Torniamo a casa. Poi si torna al lavoro."],
      ], loss: [
        ["alba", "Gli scrutini sono fermi. Il governo ci convoca."],
        ["nico", "Abbiamo fatto tutto quello che potevamo, vero?", "w"],
        ["lince", "No. Ma adesso sappiamo dove è passata la catena."],
        ["alba", "Allora sappiamo da dove ripartire."],
      ] },
    ],
    // Gazzetta di Calvera: titolo e sottotitolo con la lezione, per missione e per esito.
    newsName: "Gazzetta di Calvera",
    news: [
      { win: ["Valdoria, l'acqua scorre: respinto l'attacco al portale", "Una patch installata in tempo chiude la porta prima che qualcuno bussi."],
        loss: ["Valdoria, dati pubblicati: il portale era esposto", "Una correzione disponibile e non installata è una porta aperta con il cartello sopra."] },
      { win: ["San Brivio, ospedale operativo: bloccata la finta email dei referti", "Tra il primo clic e il danno passano settimane: c'è tempo per fermare l'attacco."],
        loss: ["San Brivio, ospedale al buio: reparti in emergenza", "Un solo allegato aperto per sbaglio può fermare un intero ospedale."] },
      { win: ["Altamare, il terminal non si ferma: carburante regolare", "Con un secondo fattore, una password rubata da sola non basta."],
        loss: ["Altamare, terminal fermo: code ai distributori", "Un account VPN senza secondo fattore ha aperto la porta."] },
      { win: ["Lumera, la banca regge: fermato l'attacco dai fornitori", "La tua sicurezza vale quanto quella del fornitore più debole."],
        loss: ["Lumera, banca violata dalla porta di servizio", "Chi ha un accesso alla tua rete è anche la tua superficie d'attacco."] },
      { win: ["Monteluce, la luce non si spegne: scoperti gli intrusi", "Chi punta a un'infrastruttura non ha fretta: va trovato quando è ancora silenzioso."],
        loss: ["Monteluce al buio: la centrale ferma per ore", "Gli intrusi erano in rete da mesi, e nessuno li stava cercando."] },
      { win: ["Notte elettorale: i voti sono al sicuro, Calvera ha retto", "Patch, privilegi minimi, reti separate e backup offline limitano il danno."],
        loss: ["Notte elettorale al buio: scrutinio sospeso a Rocca Ardenza", "Anche il software di cui ti fidi può portare l'attacco: servono reti separate e backup."] },
    ],
    // Canale cifrato: Eclissi scrive dopo la missione 2, la 4 e la 5 (chiave = indice della missione). Il ● è la firma.
    channel: {
      1: ["Bel lavoro a San Brivio. Gli ospedali sono fragili, vero?", "Ci vediamo alla prossima luna. ●"],
      3: ["Avete trovato il filo.", "Peccato che il gomitolo sia così grande. ●"],
      4: ["Avete una data cerchiata.", "Anche noi. ●"],
    },
    // Finale: titolo e riga sotto, per vittoria e sconfitta.
    finale: {
      win: ["La luna torna.", "Rocca Ardenza riaccende le luci, una finestra alla volta."],
      lose: ["Buio.", "Rocca Ardenza si spegne, un isolato alla volta."],
    },
    // Titoli di coda.
    credits: {
      title: "Scudo",
      sub: "Serious game sulla cybersecurity",
      blocks: [
        ["Un gioco di", ["Giuseppe Cannone", "Pietro De Giglio", "Tiziano Gadaleta", "Antonio Marco Giglietto", "Riccardo Zagaria"]],
        ["Corso", ["Serious Games for Cyber-Security"]],
        ["Docente", ["Prof. Veronica Rossano"]],
        ["Università", ["Università degli Studi di Bari Aldo Moro"]],
        ["Con", ["Alba Ferri", "Nico Sarti", "Lince", "e un'ombra sulla luna"]],
      ],
      end: "Calvera è un paese di fantasia. Gli incidenti raccontati sono veri.",
    },
    // Dopo i titoli di coda, solo dopo una vittoria.
    postcredits: {
      lines: ["Avete spento un'eclissi.", "Ne arriveranno altre. ●"],
      hint: "[scudo-os] Livelli di minaccia disponibili: la prossima campagna può essere più dura.",
    },
    // Avvio di SCUDO-OS (solo al primo lancio).
    boot: [
      "SCUDO-BIOS v1.0  Repubblica di Calvera",
      "Controllo memoria .......... 640K OK",
      "Sala operativa ............. OK",
      "scudo-os v1.0 .............. OK",
      "Moduli: kill-chain, mitre-attack, soc .. OK",
      "Modem: ATDT 0-800-SCUDO",
      "CONNECT 9600/V.42",
      "Accesso: squadra nazionale di risposta agli incidenti",
      "Pronto.",
    ],
  };

  // Missioni della campagna, in ordine.
  // scene = scena della cutscene (vedi scenes.js); cut = le righe di testo delle tre inquadrature
  // (dove siamo, cosa c'è in gioco, chi attacca). L'emblema dell'avversario sta in EMBLEMS, con la stessa chiave k.
  // pool = tecniche possibili per fase: quella usata davvero viene estratta a ogni attacco.
  // hide = fasi su cui il briefing non dà informazioni. intel = carte già scoperte a inizio attacco.
  // reserves = quante volte l'attaccante può cambiare tecnica. wants = carte che il negozio propone prima di questa missione.
  // real = l'incidente vero a cui la missione si ispira.
  G.FOES = [
    { k: 'nottola', scene: 'valdoria',
      cut: [
        ["Valdoria, nell'entroterra del nord.","Trentamila abitanti e un acquedotto antico che porta l'acqua a tutta la valle."],
        ["Oggi pompe e valvole si comandano da un portale web.","Il comune ha appena alzato le tariffe, e in città c'è chi non l'ha presa bene.","Stanotte qualcuno sta bussando a tutte le porte di quel portale."],
        ["Il Collettivo Nottola. Hacktivisti.","Hanno promesso di «aprire i rubinetti dei dati».","Sono rumorosi e impazienti: cercano un servizio esposto ed entrano da lì."],
      ],
      city: 'Valdoria', site: 'Acquedotto municipale', n: 'Collettivo Nottola', tag: 'Hacktivisti', goal: 350, reserves: 0, intel: 3, hide: [],
      pool: [['scan', 'osint'], ['tool', 'maldev'], ['phish'], ['pubexp'], ['acct', 'autorun'], ['c2web'], ['exfil']],
      brief: 'L\'acquedotto di Valdoria ha alzato le tariffe e il Collettivo Nottola ha promesso di «aprire i rubinetti dei dati». Sono rumorosi e poco pazienti: cercano un servizio esposto, entrano e pubblicano quello che trovano.',
      after: 'Tra i file che i Nottola volevano pubblicare c\'è uno strumento che non hanno scritto loro. Nel codice qualcuno ha lasciato una firma: un piccolo cerchio nero.',
      real: { t: 'Equifax, 2017', d: 'Una vulnerabilità nota di Apache Struts, su un portale web, rimase senza patch per circa due mesi dopo la pubblicazione della correzione. Gli attaccanti rubarono i dati di circa 147 milioni di persone.', l: 'Una patch disponibile e non installata è una porta aperta con il cartello sopra.' } },
    { k: 'ryvex', scene: 'sanbrivio',
      cut: [
        ["San Brivio, la città universitaria.","Il suo ospedale civile è il più grande di Calvera."],
        ["Cartelle cliniche, sale operatorie, farmacia: ogni reparto dipende dai computer.","Da qualche giorno arrivano email con finti referti in allegato.","Basta che una persona, una sola, apra quello sbagliato."],
        ["La Banda Ryvex. Estorsori.","Entrano sempre dalle persone, cifrano tutto e chiedono un riscatto.","In corsia nessuno può permettersi uno schermo nero."],
      ],
      city: 'San Brivio', site: 'Ospedale civile', n: 'Banda Ryvex', tag: 'Ransomware', goal: 300, reserves: 1, intel: 2, hide: [5], wants: ['allow'],
      pool: [['osint', 'infophish'], ['maldev', 'tool'], ['phish', 'usb'], ['macro'], ['autorun', 'service'], ['c2web', 'c2dns'], ['ransom']],
      hint: 'All\'ospedale di San Brivio girano email con finti referti in allegato.',
      brief: 'All\'ospedale di San Brivio arrivano email con finti referti. La Banda Ryvex entra sempre dalle persone, cifra tutto e chiede un riscatto. In corsia nessuno può permettersi uno schermo nero.',
      after: 'Il malware della Ryvex è troppo raffinato per una banda di estorsori. Dentro c\'è lo stesso cerchio nero di Valdoria: qualcuno li sta rifornendo.',
      real: { t: 'Servizio sanitario irlandese, 2021', d: 'Un dipendente aprì un file Excel malevolo arrivato via email. Circa otto settimane dopo il ransomware Conti fermò i sistemi informatici del servizio sanitario nazionale.', l: 'Tra il primo clic e il danno passano settimane: è tempo in cui l\'attacco si può ancora fermare.' } },
    { k: 'vorago', scene: 'altamare',
      cut: [
        ["Altamare, sulla costa orientale.","Dal suo terminal passa il carburante di mezza Calvera."],
        ["I tecnici controllano serbatoi e pompe da casa.","Usano accessi remoti aperti anni fa e mai più ricontrollati.","Qualcuno ha appena comprato le chiavi di uno di quegli accessi."],
        ["Il Sindacato Vorago. Crimine organizzato.","Non scrivono malware: comprano password rubate e strumenti pronti.","Entrano, colpiscono in fretta e spariscono."],
      ],
      city: 'Altamare', site: 'Terminal petrolifero', n: 'Sindacato Vorago', tag: 'Crimine organizzato', goal: 450, reserves: 2, intel: 1, hide: [4], wants: ['mfa', 'least'],
      pool: [['scan', 'osint'], ['tool'], ['remote'], ['valid', 'pubexp'], ['acct', 'service'], ['rat', 'c2web'], ['ransom', 'exfil']],
      hint: 'Ad Altamare si parla di accessi remoti lasciati aperti e di password riutilizzate.',
      brief: 'Il terminal di Altamare rifornisce di carburante mezza Calvera. Il Sindacato Vorago non scrive malware: compra password rubate e strumenti pronti, entra dagli accessi remoti e colpisce in fretta.',
      after: 'Le password usate dal Vorago venivano tutte dallo stesso venditore, pagato in anticipo da un committente anonimo. Qualcuno sta finanziando questi attacchi.',
      real: { t: 'Colonial Pipeline, 2021', d: 'Gli attaccanti entrarono da un account VPN non più in uso, protetto solo da una password già finita in una fuga di dati e senza autenticazione a più fattori. Il ransomware colpì i sistemi informatici dell\'azienda, che per precauzione fermò per giorni l\'oleodotto che riforniva buona parte della costa est degli Stati Uniti.', l: 'Un solo account dimenticato e senza secondo fattore basta a fermare un\'infrastruttura.' } },
    { k: 'terza', scene: 'lumera',
      cut: [
        ["Lumera, la capitale finanziaria.","Sotto la pioggia, la sede della Banca di Lumera."],
        ["La banca ha difese solide.","I suoi fornitori molto meno: manutentori, software house, ditte con un accesso di cui nessuno si ricorda.","Una catena è forte quanto il suo anello più debole."],
        ["Il Consorzio Mano Terza.","Non attaccano mai di fronte.","Entrano da chi lavora per te."],
      ],
      city: 'Lumera', site: 'Banca di Lumera', n: 'Consorzio Mano Terza', tag: 'Attacco alla filiera', goal: 450, reserves: 1, intel: 2, hide: [1, 5], wants: ['vendor', 'domwatch'],
      pool: [['osint', 'infophish'], ['domain', 'tool'], ['supply', 'remote'], ['valid'], ['service', 'acct'], ['c2dns', 'rat'], ['exfil']],
      hint: 'A Lumera nessuno attacca la banca di fronte: i sospetti cadono su fornitori e manutentori.',
      brief: 'La Banca di Lumera ha difese solide, e infatti nessuno la attacca di fronte. La Mano Terza passa dai fornitori: chi fa manutenzione, chi vende software, chi ha un accesso di cui nessuno si ricorda.',
      after: 'La Mano Terza non voleva soldi: ha cercato l\'elenco dei fornitori dello Stato. Qualcuno sta studiando come si entra nei ministeri.',
      real: { t: 'Target, 2013', d: 'Gli attaccanti rubarono le credenziali di un fornitore di impianti di climatizzazione e da lì raggiunsero la rete dei negozi. Furono sottratti i dati di circa 40 milioni di carte di pagamento.', l: 'La tua sicurezza vale quanto quella del fornitore più debole che ha accesso alla tua rete.' } },
    { k: 'gru', scene: 'monteluce',
      cut: [
        ["Monteluce, tra le montagne dell'ovest.","La sua centrale alimenta la capitale."],
        ["Da mesi qualcuno è dentro la rete della centrale.","Non ha toccato nulla: sta guardando e imparando.","Aspetta soltanto il momento in cui spegnere fa più male."],
        ["La Gru Cenerina. Un gruppo al servizio di uno Stato.","Il suo scopo è spegnere la centrale.","E sa come nascondersi al tuo SOC."],
      ],
      city: 'Monteluce', site: 'Centrale elettrica', n: 'Gru Cenerina', tag: 'Boss · gruppo statale', goal: 550, reserves: 2, intel: 1, hide: [2, 3, 5], wants: ['segm'],
      pool: [['osint', 'infophish'], ['maldev'], ['phish', 'supply'], ['macro', 'valid'], ['service', 'autorun'], ['c2dns', 'c2web'], ['wipe']],
      hint: 'A Monteluce qualcuno è nella rete della centrale da mesi, senza toccare nulla.',
      brief: 'La centrale di Monteluce alimenta la capitale. La Gru Cenerina lavora per uno Stato: è paziente, silenziosa, capace di restare mesi in una rete prima di muoversi. Il suo scopo è spegnere la centrale.',
      after: 'Nei sistemi della Gru Cenerina trovi un calendario. Una sola data è cerchiata in nero: la notte delle elezioni. L\'operazione ha un nome: Eclissi.',
      boss: { k: 'silent', n: 'Silenzioso', e: 'Niente analisi gratuita: ogni analisi del SOC costa 1 credito.' },
      real: { t: 'Rete elettrica ucraina, 2015', d: 'Email di phishing portarono il malware BlackEnergy nelle società elettriche. Mesi dopo gli attaccanti aprirono a distanza gli interruttori: circa 225.000 utenze rimasero senza corrente per ore.', l: 'Chi punta a un\'infrastruttura non ha fretta: va cercato quando è ancora silenzioso.' } },
    { k: 'eclissi', scene: 'rocca',
      cut: [
        ["Rocca Ardenza, la capitale.","È la notte delle elezioni."],
        ["Nei palazzi dello Stato si contano i voti.","Gli uffici sono vuoti: è venerdì sera, e il SOC lavora a ranghi ridotti.","Sopra la città, la luna è sparita."],
        ["Operazione Eclissi.","Gli attacchi delle scorse settimane erano prove generali.","Ora usa tutto quello che ha imparato su Calvera."],
      ],
      city: 'Rocca Ardenza', site: 'Notte delle elezioni', n: 'Operazione Eclissi', tag: 'Boss finale', goal: 250, reserves: 3, intel: 1, hide: [0, 2, 3, 4, 5],
      pool: [['scan', 'osint', 'infophish'], ['maldev', 'domain'], ['supply', 'phish', 'remote'], ['valid', 'pubexp', 'macro'], ['autorun', 'acct', 'service'], ['c2web', 'c2dns', 'rat'], ['wipe', 'ransom']],
      hint: 'A Rocca Ardenza è la notte delle elezioni. Eclissi sa già tutto di Calvera.',
      brief: 'È la notte delle elezioni e a Rocca Ardenza i sistemi dello Stato contano i voti. Gli attacchi delle settimane scorse erano prove generali. Eclissi usa tutto quello che ha imparato su Calvera e colpisce di venerdì sera, a uffici vuoti.',
      after: 'I sistemi hanno retto fino all\'ultimo voto.',
      boss: { k: 'friday', n: 'Venerdì sera', e: 'Peschi una carta in meno e ricevi 1 credito in meno a ogni turno.' },
      real: { t: 'NotPetya, 2017', d: 'Il malware entrò con l\'aggiornamento di M.E.Doc, un software di contabilità molto usato in Ucraina, poi si propagò da solo nelle reti rubando credenziali Windows e sfruttando falle note di SMB come EternalBlue. Sembrava un ransomware, ma i dati non erano recuperabili. I danni nel mondo sono stimati intorno ai 10 miliardi di dollari.', l: 'Anche il software di cui ti fidi può diventare il veicolo dell\'attacco: patch, privilegi minimi, reti separate e backup offline limitano il danno.' } },
  ];

  // Icone 8x8: '#' è un pixel pieno.
  G.ICONS = {
    cloud:   ['........', '...##...', '.##..##.', '#......#', '#......#', '.######.', '........', '........'],
    term:    ['########', '#......#', '#.#....#', '#..#...#', '#.#..###', '#......#', '########', '........'],
    shield:  ['.######.', '########', '########', '########', '.######.', '.######.', '..####..', '...##...'],
    bubble:  ['.######.', '########', '########', '########', '.######.', '..##....', '.##.....', '........'],
    eye:     ['........', '..####..', '.#....#.', '#..##..#', '#..##..#', '.#....#.', '..####..', '........'],
    mail:    ['........', '########', '##....##', '#.#..#.#', '#..##..#', '#......#', '########', '........'],
    usb:     ['..####..', '..#..#..', '..####..', '.######.', '.######.', '.######.', '.######.', '..####..'],
    person:  ['...##...', '..####..', '..####..', '...##...', '.######.', '########', '########', '########'],
    plus:    ['...##...', '...##...', '...##...', '########', '########', '...##...', '...##...', '...##...'],
    doc:     ['#####...', '#....#..', '#.#.#.#.', '#..#..#.', '#.#.#.#.', '#.....#.', '#######.', '........'],
    radar:   ['...##...', '..#..#..', '.#.##.#.', '#.####.#', '#.####.#', '.#.##.#.', '..#..#..', '...##...'],
    key:     ['........', '.###....', '#...#...', '#...####', '#...#.#.', '.###..#.', '........', '........'],
    lock:    ['..####..', '.#....#.', '.#....#.', '########', '###..###', '###..###', '########', '########'],
    lens:    ['.####...', '#....#..', '#....#..', '#....#..', '.####...', '....##..', '.....##.', '......##'],
    disk:    ['.######.', '#......#', '########', '#......#', '########', '#......#', '########', '.######.'],
    wall:    ['########', '#..#..#.', '########', '.#..#..#', '########', '#..#..#.', '########', '........'],
    skull:   ['.######.', '########', '#..##..#', '#..##..#', '########', '.##..##.', '.######.', '.#.##.#.'],
    cross:   ['...##...', '...##...', '..#..#..', '##....##', '##....##', '..#..#..', '...##...', '...##...'],
    idcard:  ['########', '#......#', '#.##...#', '#.##.###', '#......#', '#.####.#', '#......#', '########'],
    bug:     ['.#....#.', '..#..#..', '.######.', '########', '.######.', '########', '.######.', '#......#'],
    globe:   ['..####..', '.#.##.#.', '#..##..#', '########', '########', '#..##..#', '.#.##.#.', '..####..'],
    hook:    ['....##..', '....##..', '....##..', '....##..', '.#..##..', '.#..##..', '.##.##..', '..###...'],
    bolt:    ['....###.', '...###..', '..###...', '.######.', '...###..', '..###...', '.###....', '.#......'],
    file:    ['#####...', '#....#..', '#..#..#.', '#..#..#.', '#.....#.', '#..#..#.', '#.....#.', '#######.'],
    power:   ['...##...', '.#.##.#.', '#..##..#', '#..##..#', '#......#', '#......#', '.#....#.', '..####..'],
    ghost:   ['..####..', '.######.', '##.##.##', '##.##.##', '########', '########', '########', '#.##.##.'],
    antenna: ['#..##..#', '.#.##.#.', '..####..', '...##...', '...##...', '..####..', '.######.', '########'],
    arrows:  ['..#.....', '.#######', '..#.....', '........', '.....#..', '#######.', '.....#..', '........'],
    dollar:  ['...##...', '.######.', '##.##...', '.#####..', '...####.', '...##.##', '.######.', '...##...'],
    boxout:  ['...##...', '..####..', '.######.', '...##...', '#..##..#', '#..##..#', '#......#', '########'],
    crate:   ['########', '#.####.#', '##.##.##', '###..###', '###..###', '##.##.##', '#.####.#', '########'],
    door:    ['.######.', '.#....#.', '.#....#.', '.#...##.', '.#...##.', '.#....#.', '.#....#.', '########'],
    boxin:   ['########', '#..##..#', '#..##..#', '########', '#.#..#.#', '#..##..#', '#.#..#.#', '########'],
    gear:    ['#..##..#', '.######.', '.##..##.', '##....##', '##....##', '.##..##.', '.######.', '#..##..#'],
    screen:  ['########', '#......#', '#......#', '#......#', '########', '...##...', '..####..', '........'],
    flame:   ['...#....', '..##....', '..###.#.', '.####.##', '.#######', '########', '.######.', '..####..'],
    phone:   ['.######.', '.#....#.', '.#....#.', '.#....#.', '.#....#.', '.######.', '.##..##.', '.######.'],
    flag:    ['.#####..', '.######.', '.######.', '.#####..', '.#......', '.#......', '.#......', '###.....'],
    check:   ['........', '.......#', '......##', '#....##.', '##..##..', '.####...', '..##....', '........'],
    steps:   ['#.......', '##......', '###.....', '####....', '#####...', '######..', '#######.', '########'],
    list:    ['##.#####', '........', '##.#####', '........', '##.#####', '........', '##.#####', '........'],
    grid:    ['###..###', '###..###', '###..###', '........', '........', '###..###', '###..###', '###..###'],
  };



  // Emblemi 16x16 degli avversari e di Scudo: '#' colore principale, '+' colore d'accento, 'o' nero, '.' vuoto.
  G.EMBLEMS = {
    scudo: { main: '#2468c4', accent: '#e4ebec', rows: [
      '.##############.', '################', '###..........###', '###..........###', '###...++++...###', '###..++..++..###', '###..++......###', '###...++++...###',
      '###......++..###', '.###.++..++.###.', '.###..++++..###.', '..###......###..', '...###....###...', '....########....', '.....######.....', '.......##.......'] },
    nottola: { main: '#ee4f3a', accent: '#ffb000', rows: [
      '#..............#', '##............##', '###..........###', '################', '################', '##+++######+++##', '#+++++####+++++#', '#++oo++##++oo++#',
      '#++oo++##++oo++#', '#+++++####+++++#', '##+++##++##+++##', '######++++######', '.######++######.', '..############..', '...##########...', '.....######.....'] },
    ryvex: { main: '#ee4f3a', accent: '#ffb000', rows: [
      '.....######.....', '....########....', '...###....###...', '...##......##...', '...##......##...', '...##......##...', '.##############.', '################',
      '######++++######', '#####++++++#####', '#####++++++#####', '######++++######', '#######++#######', '#######++#######', '################', '.##############.'] },
    vorago: { main: '#ee4f3a', accent: '#ffb000', rows: [
      '....########....', '..############..', '.###........###.', '###..######..###', '##..########..##', '##.###....###.##', '##.##..++..##.##', '##.##.++++.##.##',
      '##.##.++++.##.##', '##.##..++.###.##', '##.###...###..##', '##..#######..###', '###..#####..###.', '.###.......###..', '..###########...', '....#######.....'] },
    terza: { main: '#ee4f3a', accent: '#ffb000', rows: [
      '....##.##.##....', '....##.##.##.##.', '....##.##.##.##.', '....##.##.##.##.', '....##.##.##.##.', '.##.##.##.##.##.', '.##.###########.', '.##.###########.',
      '.##############.', '.######++++####.', '..#####++++####.', '..#####++++####.', '...###########..', '....#########...', '....#########...', '.....#######....'] },
    gru: { main: '#ee4f3a', accent: '#ffb000', rows: [
      '#......##......#', '##.....##.....##', '###...####...###', '####..####..####', '#####.####.#####', '################', '.##############.', '..############..',
      '...##########...', '....###++###....', '....###++###....', '.....######.....', '.....######.....', '....##.##.##....', '...##..##..##...', '...#...##...#...'] },
    eclissi: { main: '#ee4f3a', accent: '#ffb000', rows: [
      '.......##.......', '..#....##....#..', '...#........#...', '.....++++++.....', '....++oooo++....', '...++oooooo++...', '...+oooooooo+...', '##.+oooooooo+.##',
      '##.+oooooooo+.##', '...+oooooooo+...', '...++oooooo++...', '....++oooo++....', '.....++++++.....', '...#........#...', '..#....##....#..', '.......##.......'] },
  };

  // Simulazione di ogni tecnica, mostrata cliccando la carta: due passaggi [da, a, testo, nodo che viene compromesso].
  // I nodi dello schema sono: atk (attaccante), c2 (suo server), sup (fornitore), web (servizio esposto), user (dipendente), srv (server), data (dati).
  // h = nodi già compromessi quando la tecnica comincia.
  const SIM = {
    scan: { s: [['atk', 'web', 'L\'attaccante invia migliaia di richieste ai tuoi indirizzi pubblici per vedere chi risponde.'],
      ['web', 'atk', 'Ogni servizio che risponde rivela nome e versione: è la mappa di ciò che si può attaccare.']] },
    osint: { s: [['atk', 'user', 'Senza toccare la rete, l\'attaccante cerca i dipendenti su social, sito aziendale e vecchie fughe di dati.'],
      ['user', 'atk', 'Ne ricava nomi, ruoli e indirizzi email: gli servono per scrivere messaggi credibili.']] },
    infophish: { s: [['atk', 'user', 'Arriva un\'email che sembra di un collega: chiede un numero interno, un nome, una procedura.'],
      ['user', 'atk', 'Chi risponde in buona fede consegna informazioni che renderanno credibile l\'attacco vero.']] },
    maldev: { s: [['atk', 'c2', 'L\'attaccante scrive un malware apposta per te, mai visto prima dagli antivirus.'],
      ['c2', 'atk', 'Lo prova contro i prodotti di sicurezza più diffusi finché non passa inosservato.']] },
    domain: { s: [['atk', 'c2', 'L\'attaccante registra un dominio quasi uguale al tuo: una lettera cambiata, un trattino in più.'],
      ['c2', 'user', 'Da lì partiranno email e pagine di accesso false, difficili da distinguere dalle vere.']] },
    tool: { s: [['c2', 'atk', 'Sul mercato nero si comprano strumenti d\'attacco già pronti, con tanto di istruzioni.'],
      ['atk', 'web', 'Così anche un gruppo poco esperto può usare tecniche da professionisti.']] },
    phish: { s: [['atk', 'user', 'Un dipendente riceve un\'email mirata, con un allegato che sembra un documento di lavoro.'],
      ['user', 'c2', 'Se lo apre, il codice nascosto nell\'allegato dà all\'attaccante un primo punto d\'appoggio.', 'user']] },
    usb: { s: [['atk', 'user', 'Una chiavetta viene lasciata nel parcheggio o spedita come omaggio.'],
      ['user', 'srv', 'Chi la collega per curiosità esegue il malware direttamente dentro la rete, saltando il perimetro.', 'user']] },
    remote: { s: [['atk', 'web', 'Una VPN o un desktop remoto è raggiungibile da Internet, per far lavorare i tecnici da casa.'],
      ['web', 'srv', 'Con una password indovinata o rubata l\'attaccante entra come un dipendente qualsiasi.', 'web']] },
    supply: { s: [['atk', 'sup', 'L\'attaccante viola un fornitore di software e nasconde il suo codice in un aggiornamento.', 'sup'],
      ['sup', 'srv', 'Tu installi l\'aggiornamento perché ti fidi del fornitore: il malware entra dalla porta principale.', 'srv']] },
    pubexp: { s: [['atk', 'web', 'Un servizio esposto ha una vulnerabilità nota: la correzione esiste, ma non è stata installata.'],
      ['web', 'srv', 'L\'attaccante invia una richiesta costruita apposta e il server esegue i suoi comandi.', 'web']] },
    macro: { s: [['atk', 'user', 'Il documento chiede di «abilitare il contenuto» per essere letto.'],
      ['user', 'c2', 'Con quel clic parte una macro: un piccolo programma che scarica ed esegue il malware.', 'user']] },
    valid: { s: [['c2', 'atk', 'L\'attaccante compra nomi utente e password finiti in una fuga di dati.'],
      ['atk', 'srv', 'Entra con credenziali vere: per i sistemi è un accesso normale, e nessun allarme suona.', 'srv']] },
    autorun: { h: ['user'], s: [['c2', 'user', 'Il malware si aggiunge ai programmi che partono da soli all\'accensione.'],
      ['user', 'c2', 'Spegnere e riaccendere non basta più: a ogni avvio richiama il suo padrone.']] },
    acct: { h: ['srv'], s: [['atk', 'srv', 'L\'attaccante crea un nuovo account dal nome innocuo, magari con diritti di amministratore.'],
      ['atk', 'srv', 'Anche se il malware viene rimosso, può rientrare quando vuole con quell\'account.']] },
    service: { s: [['c2', 'srv', 'Il malware si registra come servizio di sistema, in mezzo a decine di servizi legittimi.', 'srv'],
      ['srv', 'data', 'Gira con i privilegi più alti e riparte da solo: da lì può raggiungere tutto.']] },
    c2web: { h: ['user'], s: [['user', 'c2', 'Il computer infetto contatta il server dell\'attaccante con normali richieste HTTPS.'],
      ['c2', 'user', 'Gli ordini tornano indietro cifrati, mescolati al traffico web di tutti i giorni.']] },
    c2dns: { h: ['user'], s: [['user', 'c2', 'Il malware nasconde i suoi messaggi dentro richieste DNS, che quasi nessuno blocca.'],
      ['c2', 'user', 'Le risposte DNS contengono gli ordini: un canale lento, ma molto difficile da notare.']] },
    rat: { h: ['user'], s: [['c2', 'user', 'L\'attaccante installa un comune programma di assistenza remota, di quelli usati dai tecnici.'],
      ['c2', 'user', 'Comanda il computer come se fosse seduto lì, e il programma sembra del tutto legittimo.']] },
    ransom: { h: ['srv'], s: [['srv', 'data', 'Il malware cifra i file uno dopo l\'altro, sui computer e sui server condivisi.', 'data'],
      ['data', 'atk', 'Poi compare la richiesta: pagare per riavere i dati, senza garanzia di ottenerli.']] },
    exfil: { h: ['srv'], s: [['data', 'srv', 'L\'attaccante raccoglie i dati riservati e li comprime in un punto della rete.'],
      ['srv', 'c2', 'Li invia fuori poco alla volta, lungo lo stesso canale usato per ricevere ordini.']] },
    wipe: { h: ['srv'], s: [['srv', 'data', 'Il malware sovrascrive file e dischi: non c\'è nessuna chiave e nessun riscatto.', 'data'],
      ['data', 'srv', 'L\'attaccante vuole fermare l\'organizzazione il più a lungo possibile, non guadagnare.']] },
  };
  G.TECH.forEach(list => list.forEach(t => { t.sim = SIM[t.k].s; t.hit = SIM[t.k].h || []; }));

  // Per ogni tecnica, un indizio: come la si riconosce. Per ogni difesa, il suo limite: nessun controllo è infallibile.
  const IND = {
    scan: 'Nei registri del firewall: tante connessioni brevi dallo stesso indirizzo verso porte diverse.',
    osint: 'Lascia poche tracce: il segnale arriva dopo, con messaggi che citano dettagli interni presi da profili pubblici.',
    infophish: 'Richieste insolite di informazioni interne (nomi, procedure, numeri) da un indirizzo esterno o da un collega che non scrive mai.',
    maldev: 'Avviene fuori dalla tua rete: lo scopri dopo, quando un file che nessun antivirus conosce si comporta in modo anomalo.',
    domain: 'Domini appena registrati con una lettera cambiata o un trattino in più rispetto al tuo.',
    tool: 'Strumenti già noti, con firme e indirizzi descritti nei bollettini di threat intelligence.',
    phish: 'Dominio del mittente quasi giusto, fretta, allegato inatteso che chiede di «abilitare il contenuto».',
    usb: 'Chiavette di origine sconosciuta, file con doppia estensione come «.pdf.exe».',
    remote: 'Accessi VPN o desktop remoto a orari strani, da paesi insoliti o su account che nessuno usa più.',
    supply: 'Un aggiornamento firmato che fa cose non previste dalle note di rilascio, come contattare domini sconosciuti.',
    pubexp: 'Richieste web costruite in modo strano nei registri del server, seguite da comandi avviati dal servizio web.',
    macro: 'Un documento che chiede di abilitare il contenuto; Excel o Word che avviano un altro programma.',
    valid: 'Accessi riusciti con la password giusta, ma da luoghi, dispositivi o orari insoliti per quell\'utente.',
    autorun: 'Voci nuove tra i programmi che partono all\'accensione, con nomi credibili e percorsi insoliti.',
    acct: 'Account nuovi senza una richiesta approvata, spesso con diritti di amministratore e nomi da account di servizio.',
    service: 'Un servizio nuovo dal nome credibile, ma con il programma in una cartella insolita.',
    c2web: 'Connessioni regolari come un battito, ogni pochi secondi, verso domini poco noti o appena registrati.',
    c2dns: 'Tante richieste DNS verso nomi lunghi e casuali dello stesso dominio.',
    rat: 'Programmi di assistenza remota installati senza una richiesta o usati fuori orario.',
    ransom: 'Molti file modificati o rinominati in pochi minuti, copie di sicurezza cancellate, una nota di riscatto.',
    exfil: 'Grandi volumi di dati in uscita verso destinazioni nuove, spesso compressi o cifrati.',
    wipe: 'Cancellazioni di massa, servizi di backup arrestati, dischi che diventano illeggibili.',
  };
  const LIM = {
    hard: 'Riduce ciò che si vede da fuori, ma non impedisce la scansione: un servizio che deve restare esposto resta un bersaglio.',
    social: 'Riduce le informazioni pubbliche, ma non cancella quelle già online o finite in vecchie fughe di dati.',
    ti: 'Riconosce solo strumenti già visti e descritti da altri: uno strumento nuovo o modificato passa.',
    mailf: 'Un mittente vero ma violato, come un fornitore, o un allegato cifrato con password possono passare.',
    usbb: 'Vale solo sui computer gestiti dall\'azienda e non ferma un dispositivo autorizzato già infetto.',
    train: 'Riduce gli errori, non li elimina: prima o poi qualcuno clicca. Conta che lo segnali subito.',
    patch: 'Non protegge dalle falle ancora senza correzione, né nei giorni tra l\'uscita della patch e la sua installazione.',
    nomacro: 'Blocca le macro dei documenti arrivati da Internet, non i programmi, altri tipi di file o documenti «sbloccati» a mano.',
    edr: 'Riconosce comportamenti, non tutto: un attaccante paziente può muoversi piano, o spegnerlo se diventa amministratore. A volte intercetta anche macro, chiavette e programmi di accesso remoto, ma senza garanzia.',
    audit: 'Trova account creati di nascosto o dimenticati, ma solo al controllo successivo; non ferma chi entra da un account attivo con la password giusta.',
    proxy: 'Vede solo il traffico che passa da lui: un canale nel DNS gli sfugge, e alcuni siti non si possono ispezionare.',
    dnsmon: 'Nota volumi e nomi anomali; un canale DNS lento e poco rumoroso può passare inosservato.',
    backup: 'Non impedisce né la cifratura né il furto dei dati: permette di ripartire, se la copia è davvero isolata e il ripristino è stato provato.',
    dlp: 'Riconosce i dati che sa leggere: archivi cifrati o dati nascosti in canali insoliti possono uscire.',
    mfa: 'Codici e notifiche si possono carpire con una pagina falsa o insistendo con le richieste; chiavi FIDO2 e passkey resistono meglio al phishing.',
    domwatch: 'Segnala i domini sosia, ma farli chiudere richiede tempo, e quelli molto diversi dal tuo sfuggono.',
    vendor: 'Riduce il rischio, non lo azzera: un aggiornamento avvelenato con cura può superare le prove.',
    least: 'Limita ciò che un account violato può fare, ma l\'attaccante può cercare un modo per ottenere privilegi più alti.',
    allow: 'Ferma i programmi non approvati, non l\'abuso di quelli approvati, come gli strumenti di sistema.',
    segm: 'Contiene il danno dentro una zona, ma non impedisce di entrare; se le regole tra le zone sono troppo larghe serve a poco.',
  };
  G.TECH.forEach(list => list.forEach(t => { t.ind = IND[t.k]; }));
  G.DEFS.forEach(d => { d.lim = LIM[d.k]; });

  /* Progressione (docs/design/05-progression-rewards.md): TUTTI i numeri sono PROPOSTE da tarare con tests/sim.js e, poi, con i giocatori.
     Qui stanno solo i dati; la logica (profilo, server sequestrato, effetti) è in js/game/profile.js, che tests/sim.js carica nel vm.
     fx = effetti numerici sommati tra loro (mazzo + minaccia + QG); la chiave è letta dal motore (vedi G.prog.effectsFor).
       credit1 / credit2 / creditAll = crediti in più nel turno 1 / nel turno 2 / in ogni turno (negativi = meno)
       socHq = analisi SOC gratuite in più: turni 1..socHq   noFreeAfter1 = dal turno 2 nessuna analisi gratuita di base
       shield / shieldFunds = missioni perse che non costano Resilienza per campagna / fondi recuperati ogni volta   lives = Resilienza massima in più
       redraw / discards / handFirst = riesce la mano iniziale / scarti in più / carte in più nella prima mano
       reveal / showFallbacks = fasi senza informazioni svelate nel briefing / mostra il ripiego delle fasi note
       upg / upgAmt = difese iniziali potenziate / Copertura aggiunta
       shopCards / shopJokers / freeRefresh / shopFunds / price = carte e joker in più, primo rinnovo gratis, fondi in più a ogni negozio, prezzi in più
       goalPct / hideExtra / reserves / offCard = soglia +%, fasi nascoste in più, riserve dell'attaccante, una difesa in mano non disponibile nel turno 1
       startFunds / startJokers / startRemove = fondi iniziali in più, joker iniziali, difese tolte dalla collezione iniziale */
  G.PROG = {
    KEY: 'scudo-profilo-v1',
    XP_STAR: 100, XP_LOSS: 25, XP_CAMPAIGN: 300,   // XP per stella del server, per missione persa, per campagna completata (proposte)
    REP_STAR: 1, REP_LOSS: 1, REP_CAMPAIGN: 2,     // Reputazione: una per stella, una per missione persa, due per campagna completata (proposte)
    HQ_RANK_MIN_THREAT: 3,                         // indice del grado che sblocca il livello di minaccia 1 (Threat hunter)
    FX_NUM: ['credit1', 'credit2', 'creditAll', 'socHq', 'noFreeAfter1', 'shield', 'shieldFunds', 'lives', 'redraw', 'discards', 'handFirst', 'reveal', 'showFallbacks',
      'upg', 'upgAmt', 'shopCards', 'shopJokers', 'freeRefresh', 'shopFunds', 'price', 'goalPct', 'hideExtra', 'reserves', 'offCard', 'startFunds'],
    FX_LIST: ['startJokers', 'startRemove'],
    // Tetto di potenza del QG completo (controllato da tests/check-data.js).
    CAP: { credit1: 1, credit2: 1, socHq: 3, shield: 2, shieldFunds: 2, lives: 1, redraw: 1, discards: 1, handFirst: 1, reveal: 2, showFallbacks: 1,
      upg: 3, upgAmt: 20, shopCards: 1, shopJokers: 1, freeRefresh: 1, shopFunds: 2, creditsTotal: 3 },
    // unlocks: cosa sblocca il grado. kind: deck | cosmetic | threat | badge. Ogni voce ha un testo in italiano.
    RANKS: [
      { n: 'Stagista', xp: 0, unlocks: [{ kind: 'deck', id: 'standard', text: 'Mazzo Standard' }], why: 'Si comincia da qui: nessun grado richiesto.' },
      { n: 'Analista SOC', xp: 100, unlocks: [{ kind: 'cosmetic', id: 'terminale', text: 'Dorso carte «Terminale»' }], why: 'Hai guadagnato i tuoi primi 100 XP: ogni missione giocata, vinta o persa, conta.' },
      { n: 'Analista senior', xp: 400, unlocks: [{ kind: 'deck', id: 'budget', text: 'Mazzo «Budget ridotto»' }], why: 'Con 400 XP hai esperienza per lavorare con meno risorse.' },
      { n: 'Threat hunter', xp: 900, unlocks: [{ kind: 'threat', id: 1, text: 'Livelli di minaccia (livello 1)' }], why: 'Con 900 XP dai la caccia alle minacce: ora puoi alzare la difficoltà.' },
      { n: 'Incident responder', xp: 1600, unlocks: [{ kind: 'deck', id: 'zerotrust', text: 'Mazzo «Zero Trust»' }], why: 'Con 1600 XP sai rispondere a un incidente senza fidarti di nessuno.' },
      { n: 'Incident manager', xp: 2500, unlocks: [{ kind: 'cosmetic', id: 'sala', text: 'Tema tavolo «Sala server»' }], why: 'Con 2500 XP coordini la risposta: la sala server è tua.' },
      { n: 'Responsabile CSIRT', xp: 3600, unlocks: [{ kind: 'deck', id: 'purple', text: 'Mazzo «Purple team»' }], why: 'Con 3600 XP guidi il CSIRT: attacco e difesa lavorano insieme.' },
      { n: 'CISO', xp: 5000, unlocks: [{ kind: 'cosmetic', id: 'oro', text: 'Dorso carte «Oro»' }, { kind: 'badge', id: 'ciso', text: 'Distintivo CISO' }], why: 'Con 5000 XP sei al vertice della sicurezza.' },
    ],
    // Mazzi di partenza (sidegrade). rank = indice del grado che lo sblocca.
    DECKS: [
      { k: 'standard', n: 'Standard', rank: 0, cond: 'Disponibile dall\'inizio.', e: 'Le 14 difese iniziali di sempre.', lesson: 'Il punto di partenza.', fx: {} },
      { k: 'budget', n: 'Budget ridotto', rank: 2, cond: 'Raggiungi il grado Analista senior (400 XP).', e: '3 crediti per turno invece di 4, ma 6 fondi in più all\'inizio.',
        lesson: 'La sicurezza con poco budget: compra e schiera con attenzione.', fx: { creditAll: -1, startFunds: 6 } },
      { k: 'zerotrust', n: 'Zero Trust', rank: 4, cond: 'Raggiungi il grado Incident responder (1600 XP).', e: 'Parte con il joker Zero Trust (nelle fasi 4-7 ogni blocco dà +2 Molt), ma senza Hardening perimetro nella collezione iniziale.',
        lesson: 'Il perimetro non è l\'unica linea di difesa.', fx: { startJokers: ['zerotrust'], startRemove: ['hard'] } },
      { k: 'purple', n: 'Purple team', rank: 6, cond: 'Raggiungi il grado Responsabile CSIRT (3600 XP).', e: 'Parte con il joker Purple team (+3 Molt se blocchi tecnica e ripiego), ma con 2 Resilienza invece di 3.',
        lesson: 'Red e blue team imparano insieme, con più rischio.', fx: { startJokers: ['purple'], lives: -1 } },
    ],
    // Livelli di minaccia: si sommano (il livello 3 include 1 e 2).
    THREATS: [
      { lvl: 1, n: 'Patch in ritardo', e: 'Soglie delle missioni +10%.', cond: 'Raggiungi il grado Threat hunter (900 XP).', fx: { goalPct: 10 } },
      { lvl: 2, n: 'Visibilità ridotta', e: 'Una fase in più senza informazioni in ogni briefing.', cond: 'Completa la campagna al livello 1 con lo stesso mazzo.', fx: { hideExtra: 1 } },
      { lvl: 3, n: 'Budget tagliato', e: '1 credito in meno nel primo turno di ogni attacco.', cond: 'Completa la campagna al livello 2 con lo stesso mazzo.', fx: { credit1: -1 } },
      { lvl: 4, n: 'Avversario esperto', e: 'L\'attaccante ha 1 riserva in più.', cond: 'Completa la campagna al livello 3 con lo stesso mazzo.', fx: { reserves: 1 } },
      { lvl: 5, n: 'SOC sotto organico', e: 'Dal turno 2 nessuna analisi SOC gratuita di base.', cond: 'Completa la campagna al livello 4 con lo stesso mazzo.', fx: { noFreeAfter1: 1 } },
      { lvl: 6, n: 'Fornitori cari', e: 'Prezzi del negozio +1.', cond: 'Completa la campagna al livello 5 con lo stesso mazzo.', fx: { price: 1 } },
      { lvl: 7, n: 'Minaccia interna', e: 'Nel turno 1 una difesa a caso in mano non è disponibile.', cond: 'Completa la campagna al livello 6 con lo stesso mazzo.', fx: { offCard: 1 } },
      { lvl: 8, n: 'Stato d\'emergenza', e: '1 Resilienza in meno e soglie +15% in più.', cond: 'Completa la campagna al livello 7 con lo stesso mazzo.', fx: { lives: -1, goalPct: 15 } },
    ],
    // Quartier generale: 8 potenziamenti, fx di ogni livello = effetto totale a quel livello (non incrementale). Costo in Reputazione per livello.
    HQ: [
      { k: 'soc', room: 'Sala SOC', n: 'Monitoraggio 24/7', real: 'Un SOC che sorveglia sempre vede gli attacchi prima.', lv: [
        { cost: 2, e: '+1 analisi SOC gratuita nel turno 1.', fx: { socHq: 1 } },
        { cost: 4, e: '+1 analisi SOC gratuita nei turni 1 e 2.', fx: { socHq: 2 } },
        { cost: 6, e: '+1 analisi SOC gratuita in ogni turno.', fx: { socHq: 3 } }] },
      { k: 'backup', room: 'Sala server', n: 'Backup offline', real: 'Con backup offline si ripristina senza pagare.', lv: [
        { cost: 2, e: 'Una volta per campagna una missione persa non costa Resilienza.', fx: { shield: 1 } },
        { cost: 4, e: 'Due volte per campagna una missione persa non costa Resilienza.', fx: { shield: 2 } },
        { cost: 6, e: 'Come il livello 2, e ogni volta recuperi 2 fondi.', fx: { shield: 2, shieldFunds: 2 } }] },
      { k: 'budget', room: 'Ufficio budget', n: 'Budget sicurezza', real: 'La sicurezza ha bisogno di un budget.', lv: [
        { cost: 2, e: '+1 credito nel turno 1.', fx: { credit1: 1 } },
        { cost: 4, e: '+1 credito nei turni 1 e 2.', fx: { credit1: 1, credit2: 1 } },
        { cost: 6, e: '+1 credito in ogni turno e +2 fondi a ogni negozio.', fx: { creditAll: 1, shopFunds: 2 } }] },
      { k: 'train', room: 'Aula formazione', n: 'Formazione del personale', real: 'Persone formate sbagliano meno.', lv: [
        { cost: 2, e: 'Puoi ripescare la prima mano una volta.', fx: { redraw: 1 } },
        { cost: 4, e: 'Come il livello 1, e +1 scarto.', fx: { redraw: 1, discards: 1 } },
        { cost: 6, e: 'Come il livello 2, e una carta in più nella prima mano.', fx: { redraw: 1, discards: 1, handFirst: 1 } }] },
      { k: 'intel', room: 'Ufficio intelligence', n: 'Threat intelligence', real: 'Conoscere l\'avversario aiuta a prepararsi.', lv: [
        { cost: 2, e: 'Il briefing svela 1 fase senza informazioni.', fx: { reveal: 1 } },
        { cost: 4, e: 'Il briefing svela 2 fasi senza informazioni.', fx: { reveal: 2 } },
        { cost: 6, e: 'Come il livello 2, e mostra il ripiego delle fasi già note.', fx: { reveal: 2, showFallbacks: 1 } }] },
      { k: 'harden', room: 'Laboratorio', n: 'Hardening di base', real: 'Configurazioni sicure fin dall\'inizio.', lv: [
        { cost: 2, e: 'Inizi la campagna con 1 difesa potenziata di +10 Copertura.', fx: { upg: 1, upgAmt: 10 } },
        { cost: 4, e: 'Inizi la campagna con 2 difese potenziate di +10 Copertura.', fx: { upg: 2, upgAmt: 10 } },
        { cost: 6, e: 'Inizi la campagna con 3 difese potenziate di +20 Copertura.', fx: { upg: 3, upgAmt: 20 } }] },
      { k: 'crisis', room: 'Sala crisi', n: 'Piano di risposta', real: 'Un piano di risposta provato limita i danni.', lv: [
        { cost: 8, e: '+1 Resilienza massima.', fx: { lives: 1 } }] },
      { k: 'isac', room: 'Rete partner (ISAC)', n: 'Condivisione informazioni', real: 'Le organizzazioni si scambiano informazioni sulle minacce.', lv: [
        { cost: 2, e: 'Il negozio offre 1 carta in più.', fx: { shopCards: 1 } },
        { cost: 4, e: 'Il negozio offre 1 carta e 1 joker in più.', fx: { shopCards: 1, shopJokers: 1 } },
        { cost: 6, e: 'Come il livello 2, e il primo rinnovo delle offerte è gratis.', fx: { shopCards: 1, shopJokers: 1, freeRefresh: 1 } }] },
    ],
    // Cosmetici. kind: back (dorso delle carte difesa) | theme (tema del tavolo). src: start | rank | server. rare: pesca solo dai server a 3 stelle.
    // w = peso nella pesca del server (visibile nel profilo). Nessun cosmetico cambia i numeri del gioco.
    COSMETICS: [
      { k: 'classico', kind: 'back', n: 'Classico', src: 'start', cond: 'Disponibile dall\'inizio.', e: 'Il dorso di sempre.' },
      { k: 'terminale', kind: 'back', n: 'Terminale', src: 'rank', cond: 'Raggiungi il grado Analista SOC (100 XP).', e: 'Dorso a righe di terminale.' },
      { k: 'circuito', kind: 'back', n: 'Circuito', src: 'server', rare: false, w: 3, cond: 'Si trova nei server sequestrati.', e: 'Dorso a piste di circuito.' },
      { k: 'eclissi', kind: 'back', n: 'Eclissi', src: 'server', rare: true, w: 2, cond: 'Si trova nei server a 3 stelle.', e: 'Dorso con la luna nera di Eclissi.' },
      { k: 'oro', kind: 'back', n: 'Oro (CISO)', src: 'rank', cond: 'Raggiungi il grado CISO (5000 XP).', e: 'Dorso dorato del CISO.' },
      { k: 'notte', kind: 'theme', n: 'Notte', src: 'start', cond: 'Disponibile dall\'inizio.', e: 'Il tavolo scuro di sempre.' },
      { k: 'sala', kind: 'theme', n: 'Sala server', src: 'rank', cond: 'Raggiungi il grado Incident manager (2500 XP).', e: 'Tavolo con luci di rack.' },
      { k: 'verde', kind: 'theme', n: 'Terminale verde', src: 'server', rare: false, w: 3, cond: 'Si trova nei server sequestrati.', e: 'Tavolo a fosfori verdi.' },
      { k: 'carta', kind: 'theme', n: 'Carta millimetrata', src: 'server', rare: false, w: 3, cond: 'Si trova nei server sequestrati.', e: 'Tavolo a carta millimetrata.' },
      // Altri oggetti dei server (solo estetica). Il tema 'fosfori' è segreto: non è nel pool, lo concede G.prog.grant.
      { k: 'scacchi', kind: 'back', n: 'Scacchiera', src: 'server', rare: false, w: 3, cond: 'Si trova nei server sequestrati.', e: 'Dorso a scacchi blu e ossa.' },
      { k: 'radar', kind: 'back', n: 'Radar', src: 'server', rare: false, w: 3, cond: 'Si trova nei server sequestrati.', e: 'Dorso con cerchi di radar.' },
      { k: 'qr', kind: 'back', n: 'Codice QR', src: 'server', rare: false, w: 2, cond: 'Si trova nei server sequestrati.', e: 'Dorso a quadratini di codice QR.' },
      { k: 'fenice', kind: 'back', n: 'Fenice', src: 'server', rare: true, w: 2, cond: 'Si trova nei server a 3 stelle.', e: 'Dorso con la fenice che risorge dopo un incidente.' },
      { k: 'alba', kind: 'theme', n: 'Alba su Calvera', src: 'server', rare: false, w: 3, cond: 'Si trova nei server sequestrati.', e: 'Tavolo con le luci di prima mattina.' },
      { k: 'ambra', kind: 'theme', n: 'Terminale ambra', src: 'server', rare: false, w: 3, cond: 'Si trova nei server sequestrati.', e: 'Tavolo a fosfori ambra, come i vecchi monitor.' },
      { k: 'rete', kind: 'theme', n: 'Rete di nodi', src: 'server', rare: false, w: 2, cond: 'Si trova nei server sequestrati.', e: 'Tavolo con una rete di nodi collegati.' },
      { k: 'luna', kind: 'theme', n: 'Luna nera', src: 'server', rare: true, w: 2, cond: 'Si trova nei server a 3 stelle.', e: 'Tavolo con una eclissi sullo sfondo.' },
      { k: 'fosfori', kind: 'theme', n: 'Fosfori', src: 'secret', cond: 'Segreto: nessuno ti dice dove si trova.', e: 'Tavolo a fosfori verdi di un CRT acceso da trenta anni.' },
    ],
  };

  /* ===== Atto II · La Rete di Eclissi (contenuti aggiunti, act: 2) =====
     Le carte nuove si accodano in fondo alle liste esistenti e portano act: 2: il negozio le offre solo nell'Atto II (js/game/shop.js).
     Le 4 missioni sono in G.FOES2 e si attivano con G.campaign.register('act2', ...) in js/game/act2.js. Le soglie sono da tarare dopo il playtest. */
  const SIM2 = {
    mfafat: { s: [['atk', 'user', 'Con la password rubata l\'attaccante prova ad accedere: sul telefono del dipendente compare una richiesta di conferma.'],
      ['user', 'srv', 'Ne arrivano decine, a notte fonda. Stanco, il dipendente tocca «Approva»: l\'attaccante entra.', 'srv']] },
    cloud: { s: [['c2', 'atk', 'Chiavi e password di servizi cloud restano in vecchi script, archivi di codice e fughe di dati: l\'attaccante le raccoglie.'],
      ['atk', 'srv', 'Accede al portale cloud come l\'utente vero: per il fornitore è un normale accesso.', 'srv']] },
    bucket: { h: ['srv'], s: [['atk', 'data', 'Con l\'account rubato l\'attaccante elenca gli archivi cloud raggiungibili: alcuni hanno permessi troppo larghi.'],
      ['data', 'atk', 'Scarica i contenuti in blocco: per il fornitore è solo un utente che legge dei file.', 'data']] },
    quish: { s: [['atk', 'user', 'Arriva un\'email con un codice QR: «Scansiona per riattivare l\'accesso». È un\'immagine: molti filtri non leggono dove porta.'],
      ['user', 'c2', 'Dal telefono l\'utente apre la pagina falsa e inserisce utente e password: arrivano all\'attaccante.', 'user']] },
    vishing: { s: [['atk', 'user', 'Il telefono squilla: è «l\'assistenza IT», con una voce imitata da un programma a partire da pochi secondi di audio.'],
      ['user', 'atk', '«Ho bisogno del codice che ti è appena arrivato.» Con la voce giusta e la fretta, il dipendente lo legge.', 'user']] },
    deploy: { s: [['atk', 'sup', 'L\'attaccante prende il controllo della console con cui un fornitore gestisce i computer dei suoi clienti.', 'sup'],
      ['sup', 'srv', 'Dalla console ordina a tutti i computer di eseguire un programma: per ognuno è un comando del fornitore.', 'srv']] },
  };
  const IND2 = {
    mfafat: 'Decine di richieste di conferma in pochi minuti, di notte, seguite da un accesso da un luogo o da un dispositivo nuovo.',
    cloud: 'Accessi al cloud da paesi o dispositivi nuovi, chiavi di accesso o utenti creati fuori orario.',
    bucket: 'Elenchi e download in blocco da archivi cloud che quell\'utente non apre mai, spesso da indirizzi nuovi.',
    quish: 'Un messaggio con solo un codice QR e un\'urgenza; la pagina di accesso aperta dal telefono ha un dominio strano.',
    vishing: 'Telefonata inattesa, con fretta, che chiede un codice, una password o di approvare un accesso: voce e numero sembrano quelli giusti.',
    deploy: 'Comandi dalla console di gestione fuori orario, uguali su molti computer nello stesso momento.',
  };
  const LIM2 = {
    fido: 'Serve una chiave per ogni utente e un modo sicuro per recuperare l\'accesso: se il recupero è debole, l\'attaccante passa da lì.',
    sbom: 'Una firma valida non prova che la compilazione sia pulita: se è il fornitore stesso a essere violato, il controllo da solo non basta.',
    waf: 'Blocca gli schemi che conosce: un attacco nuovo o pensato per aggirare le regole può passare. Non sostituisce la patch.',
    casb: 'Vede solo i servizi cloud che gli sono collegati: quelli aperti da un reparto per conto proprio gli sfuggono.',
    honeytok: 'Scatta solo quando l\'attaccante usa l\'esca: se la ignora, non vede nulla. Nel gioco l\'allarme basta a fermarlo; nella realtà serve chi risponde.',
    mgmt: 'Se un amministratore vero viene compromesso, la console esegue ciò che le si chiede: va controllato anche cosa parte dalla console.',
  };
  const A2T = [
    [2, { k: 'quish', id: 'T1566.002', i: 'grid', n: 'QR code truffa', d: 'Un\'email con un codice QR porta a una pagina falsa dove l\'utente inserisce le credenziali.' }],
    [2, { k: 'vishing', id: 'T1566.004', i: 'bubble', n: 'Voce clonata', d: 'Telefona fingendosi l\'assistenza IT o un dirigente, anche con una voce imitata, per farsi dare un codice o un accesso.' }],
    [3, { k: 'mfafat', id: 'T1621', i: 'phone', n: 'Raffica di richieste MFA', d: 'Con la password già rubata, tempesta di richieste il telefono dell\'utente finché ne approva una.' }],
    [3, { k: 'cloud', id: 'T1078.004', i: 'cloud', n: 'Account cloud rubato', d: 'Entra in un servizio cloud con le credenziali vere di un utente o di un servizio.' }],
    [4, { k: 'deploy', id: 'T1072', i: 'term', n: 'Console di gestione abusata', d: 'Usa lo strumento con cui un fornitore gestisce molti computer per eseguire un programma su tutti.' }],
    [6, { k: 'bucket', id: 'T1530', i: 'disk', n: 'Dati nel cloud', d: 'Scarica i dati da archivi cloud aperti a tutti o raggiungibili con credenziali rubate.' }],
  ];
  A2T.forEach(([p, t]) => { t.act = 2; t.sim = SIM2[t.k].s; t.hit = SIM2[t.k].h || []; t.ind = IND2[t.k]; G.TECH[p].push(t); });

  // Difese dell'Atto II. Costi e punti nella fascia di quelle esistenti (p/c 15-25); x = cosa fermano davvero, nell'astrazione del gioco.
  [
    { k: 'fido', n: 'Login a prova di phishing (MFA)', c: 3, p: 45, i: 'key', x: ['mfafat', 'cloud', 'quish', 'vishing'], d: 'Il secondo fattore è una chiave fisica legata al sito vero: niente richieste da approvare per stanchezza, niente codici da leggere al telefono.' },
    { k: 'sbom', n: 'Verifica del codice (SBOM)', c: 2, p: 40, i: 'list', x: ['supply'], d: 'Ogni software ha l\'elenco dei suoi componenti e ogni aggiornamento è verificato (firma e provenienza) prima di installarlo.' },
    { k: 'waf', n: 'Filtro web e patch virtuale (WAF)', c: 2, p: 35, i: 'wall', x: ['pubexp'], d: 'Un filtro davanti al sito blocca le richieste costruite per sfruttare una falla, anche prima che il produttore pubblichi la correzione.' },
    { k: 'casb', n: 'Controllo del cloud (CASB)', c: 2, p: 35, i: 'lens', x: ['cloud', 'bucket'], d: 'Controlla chi accede ai servizi cloud e come sono configurati gli archivi: segnala login anomali e dati aperti a tutti.' },
    { k: 'honeytok', n: 'Credenziale esca (honeytoken)', c: 1, p: 20, i: 'flag', x: ['valid', 'cloud', 'bucket'], d: 'Credenziali e file esca che nessun utente vero usa: se qualcuno li tocca, l\'allarme scatta subito.' },
    { k: 'mgmt', n: 'Console di gestione protetta', c: 2, p: 35, i: 'door', x: ['pubexp', 'deploy'], d: 'La console che comanda molti computer non è raggiungibile da Internet: solo da rete interna o VPN, con secondo fattore.' },
  ].forEach(d => { d.act = 2; d.lim = LIM2[d.k]; G.DEFS.push(d); });
  // Collezione di partenza dell'Atto II: i 14 starter di sempre più queste (vedi js/game/act2.js).
  G.ACT2 = { start: ['fido', 'sbom', 'casb'] };

  /* ===== Sfida a due (docs/design/10-duel.md): attaccante contro difensore sullo stesso dispositivo =====
     Le difese con duel: true esistono solo nella sfida (js/game/duel.js le nasconde nelle campagne): con loro ogni tecnica
     ha almeno due difese che la fermano, così un ban non rende imbattibile una fase. Numeri nuovi, da tarare dopo il playtest. */
  const LIMD = {
    ids: 'Riconosce gli schemi che conosce: una scansione lenta o un canale di comando nascosto bene possono passare.',
    drp: 'Vede solo ciò che è pubblico o in vendita dove guarda: chiudere un dominio sosia o un profilo richiede tempo.',
    sandbox: 'Un malware che si accorge di essere osservato può restare fermo fino a quando esce dalla sandbox.',
    avsig: 'Le firme riconoscono solo ciò che è già noto: uno strumento modificato o nuovo non ha ancora una firma.',
    aware: 'Riduce gli errori, non li elimina: una persona stanca o di fretta può cadere comunque.',
    numatch: 'Ferma le conferme date per stanchezza, non chi riesce a farsi dettare il numero al telefono.',
    pam: 'Se l\'attaccante ruba proprio la sessione di un amministratore, agisce con i suoi permessi.',
    egress: 'Funziona se l\'elenco di cosa può uscire è stretto: un canale che imita un servizio permesso può passare.',
  };
  [
    { k: 'ids', n: 'Rilevamento intrusioni (IDS)', c: 2, p: 40, i: 'radar', x: ['scan', 'c2web'], d: 'Un sensore sulla rete riconosce le scansioni delle porte e il traffico regolare di un malware che chiede ordini.' },
    { k: 'drp', n: 'Monitoraggio esposizione digitale', c: 2, p: 35, i: 'eye', x: ['osint', 'domain'], d: 'Cerca in rete i dati dei dipendenti esposti e i domini sosia appena registrati, e li fa rimuovere.' },
    { k: 'sandbox', n: 'Analisi in sandbox', c: 2, p: 30, i: 'crate', x: ['maldev'], d: 'Gli allegati e i file nuovi si aprono prima in una macchina isolata: se fanno qualcosa di strano, non arrivano.' },
    { k: 'avsig', n: 'Antivirus con firme aggiornate', c: 1, p: 25, i: 'bug', x: ['tool', 'autorun'], d: 'Riconosce strumenti d\'attacco e malware già noti, anche quando si scrivono tra i programmi che partono all\'avvio.' },
    { k: 'aware', n: 'Campagne di sensibilizzazione', c: 1, p: 25, i: 'person', x: ['quish', 'vishing'], d: 'Esercitazioni periodiche: chi riceve un codice QR sospetto o una telefonata con fretta sa fermarsi e segnalarlo.' },
    { k: 'numatch', n: 'MFA con conferma del numero', c: 1, p: 20, i: 'phone', x: ['mfafat'], d: 'Per approvare l\'accesso bisogna digitare il numero mostrato sullo schermo: una richiesta non chiesta non si approva per sbaglio.' },
    { k: 'pam', n: 'Gestione accessi privilegiati (PAM)', c: 2, p: 40, i: 'key', x: ['deploy', 'acct'], d: 'Gli account da amministratore si usano solo quando servono, con approvazione e registrazione di ogni comando.' },
    { k: 'egress', n: 'Filtro del traffico in uscita', c: 2, p: 40, i: 'wall', x: ['c2dns', 'rat'], d: 'Dalla rete escono solo i collegamenti previsti: query DNS verso server ignoti e programmi di controllo remoto restano dentro.' },
  ].forEach(d => { d.duel = true; d.lim = LIMD[d.k]; G.DEFS.push(d); });
  // Regole della sfida. links: quali tecniche della fase dopo apre ogni tecnica (la fase 1 è libera).
  // cost: 3 per le tecniche che nella campagna base nessuna difesa ferma da sola (servono carte dell'Atto II), 2 per le altre.
  G.DUEL = {
    budget: 18, maxRes: 2, bans: 3, deck: 10, clockAtk: 120, clockDeck: 240, clockPhase: 30, scouts: 2, win: 3, rounds: 5,
    // round del difensore: fase 7 più winWith7 altre fasi bloccate, oppure winBlocks fasi qualsiasi; income = crediti a turno nella sfida.
    // Da tarare al playtest. 2026-12-09: winBlocks 3 -> 4 e income 4 -> 3 (tests/duel-sim.js, SIMULATED: il difensore vinceva il 95% dei round).
    winBlocks: 4, winWith7: 1, income: 3,
    links: {
      scan: ['maldev', 'tool'], osint: ['domain', 'maldev', 'tool'], infophish: ['domain', 'tool'],
      maldev: ['phish', 'usb', 'supply'], domain: ['phish', 'quish', 'vishing'], tool: ['remote', 'phish', 'usb'],
      phish: ['macro', 'valid'], remote: ['valid', 'pubexp'], supply: ['pubexp', 'valid'], quish: ['valid', 'cloud'], vishing: ['valid', 'mfafat'],
      // La chiavetta porta solo alla macro: è l'utente che apre il file. L'esecuzione automatica all'inserimento salterebbe la fase 4.
      usb: ['macro'],
      pubexp: ['service', 'autorun', 'acct'], macro: ['autorun', 'service'], valid: ['acct', 'service', 'deploy'], mfafat: ['acct', 'deploy'], cloud: ['acct', 'deploy'],
      autorun: ['c2web', 'rat'], acct: ['c2web', 'c2dns'], service: ['c2dns', 'rat'], deploy: ['c2web', 'rat'],
      c2web: ['exfil', 'ransom', 'bucket'], c2dns: ['exfil', 'wipe'], rat: ['ransom', 'wipe', 'exfil'],
    },
    cost: {
      scan: 2, osint: 2, infophish: 2, maldev: 2, domain: 2, tool: 2,
      phish: 2, usb: 2, remote: 2, supply: 2, quish: 3, vishing: 3,
      pubexp: 2, macro: 2, valid: 2, mfafat: 3, cloud: 3,
      autorun: 2, acct: 2, service: 2, deploy: 3,
      c2web: 2, c2dns: 2, rat: 2,
      ransom: 2, exfil: 2, wipe: 2, bucket: 3,
    },
  };

  // Joker dell'Atto II (effetti in js/game/act2.js). Un solo innesco e un solo effetto ciascuno.
  [
    { k: 'hunt', i: 'lens', n: 'Threat hunting', price: 6, s: 'L\'attaccante ha una riserva in meno.', e: 'A inizio attacco l\'attaccante ha 1 riserva in meno.', l: 'Il threat hunting cerca attivamente chi si nasconde in rete, invece di aspettare un allarme: meno tempo e meno margine per l\'avversario.' },
    { k: 'redteam', i: 'flag', n: 'Red team', price: 5, s: 'Una fase ignota è già nota.', e: 'A inizio attacco una fase ancora ignota è già nota.', l: 'Un red team attacca la tua organizzazione per finta, con il permesso: così scopri le falle prima dei criminali.' },
    { k: 'irplan', i: 'check', n: 'Piano di risposta agli incidenti', price: 4, s: 'La prima fase che passa: +2 crediti.', e: 'La prima volta che una fase passa, in un attacco, ricevi 2 crediti.', l: 'Un piano di risposta provato fa reagire in fretta e bene quando qualcosa va storto, invece di improvvisare.' },
    { k: 'phishsim', i: 'hook', n: 'Phishing simulato', price: 4, s: 'Ogni attacco parte con 25 Copertura.', e: 'Inizi ogni attacco con 25 Copertura.', l: 'Le campagne di phishing simulato allenano i dipendenti a riconoscere e segnalare i messaggi sospetti.' },
    { k: 'playbook', i: 'list', n: 'Playbook di risposta', price: 4, s: 'Puoi ripescare la prima mano una volta in più.', e: 'Puoi ripescare la prima mano una volta in più.', l: 'Un playbook è una procedura scritta per ogni tipo di incidente: chi la conosce parte subito con le mosse giuste.' },
  ].forEach(j => { j.act = 2; G.JOKERS.push(j); });

  // Emblemi 16x16 delle quattro minacce dell'Atto II.
  Object.assign(G.EMBLEMS, {
    orologiai: { main: '#ee4f3a', accent: '#ffb000', rows: [
      '.......##.......', '..##..####..##..', '.####.####.####.', '..############..', '..####....####..', '####..++++..####', '####.++..++.####', '..##.+....+.##..',
      '..##.+....+.##..', '####.++..++.####', '####..++++..####', '..####....####..', '..############..', '.####.####.####.', '..##..####..##..', '.......##.......'] },
    karsa: { main: '#ee4f3a', accent: '#ffb000', rows: [
      '####........####', '####........####', '####........####', '.....#....#.....', '......#..#......', '.......##.......', '.....++++++.....', '.....++++++.....',
      '.....++++++.....', '.....++++++.....', '.......##.......', '......#..#......', '.....#....#.....', '####........####', '####........####', '####........####'] },
    tenaglia: { main: '#ee4f3a', accent: '#ffb000', rows: [
      '................', '.#####..........', '.######.........', '################', '################', '#######++#######', '#######++#######', '#######++#######',
      '#####++++++#####', '######++++######', '#######++#######', '################', '################', '################', '.##############.', '................'] },
    sussurri: { main: '#ee4f3a', accent: '#ffb000', rows: [
      '................', '..############..', '.##############.', '################', '################', '#++###++###++###', '#++###++###++###', '################',
      '################', '.##############.', '..############..', '....####........', '...####.........', '..####..........', '.###............', '................'] },
  });

  // Missioni dell'Atto II. Stesso formato di G.FOES. Le soglie (goal) sono PROVVISORIE, da tarare dopo il playtest (docs/design/07-act2.md).
  G.FOES2 = [
    { k: 'orologiai', scene: 'datacenter',
      cut: [
        ["Brenna, sulle colline del nord-ovest.","Qui l'Agenzia dei servizi digitali gestisce le reti di mezzo Stato."],
        ["Ogni settimana l'Agenzia installa gli aggiornamenti del suo software di gestione.","Arrivano dal fornitore, con la firma giusta e il pacchetto giusto.","Questa settimana c'è qualcosa in più, e nessuno lo vede."],
        ["Gli Orologiai. Una squadra di specialisti pagata a contratto.","Non bussano alla tua porta: si infilano nel lavoro del tuo fornitore.","Pazienti, silenziosi. Chi li paga è la Rete."],
      ],
      city: 'Brenna', site: 'Agenzia dei servizi digitali', n: 'Gli Orologiai', tag: 'Aggiornamento avvelenato', goal: 550, reserves: 1, intel: 2, hide: [1, 5],
      pool: [['osint', 'scan'], ['maldev', 'tool'], ['supply'], ['cloud'], ['service', 'autorun'], ['c2web', 'c2dns'], ['exfil']],
      hint: 'A Brenna l\'Agenzia ha appena installato un aggiornamento: firmato, atteso, e forse non così pulito.',
      brief: 'L\'Agenzia dei servizi digitali di Brenna installa ogni settimana gli aggiornamenti del suo software di gestione. Gli Orologiai non attaccano l\'Agenzia: avvelenano il pacchetto che arriva dal fornitore. Poi aspettano, restano nascosti e leggono la posta.',
      after: 'Nel codice avvelenato c\'è un commento che nessuno ha rimosso: «contratto 07». Qualcuno tiene la contabilità dei lavori.',
      real: { t: 'SolarWinds, 2020', d: 'Gli attaccanti inserirono una backdoor nel processo di compilazione del software Orion: gli aggiornamenti, firmati dall\'azienda e distribuiti tra marzo e giugno 2020, la portarono nelle reti dei clienti. L\'azienda stimò circa 33.000 clienti raggiunti dalla versione alterata; l\'attacco fu scoperto a dicembre. Stati Uniti e Regno Unito lo attribuirono ai servizi russi.', l: 'Una firma valida dice chi ha pubblicato un software, non che dentro sia pulito: va controllato anche come viene costruito.' } },
    { k: 'karsa', scene: 'porto',
      cut: [
        ["Castelmaro, il porto a est.","Quaranta piccole aziende della costa hanno lo stesso fornitore di assistenza informatica."],
        ["Il fornitore gestisce tutti i loro computer da un'unica console.","Aggiornamenti, programmi, copie di sicurezza: un solo posto, mille porte.","Venerdì sera, alla vigilia di un ponte."],
        ["Il Franchising Karsa. Estorsori in affitto.","Non scrivono il ransomware: lo noleggiano, e pagano una quota a chi lo vende.","Se prendono la console, prendono tutti insieme."],
      ],
      city: 'Castelmaro', site: 'Porto e aziende della costa', n: 'Franchising Karsa', tag: 'Ransomware in affitto', goal: 550, reserves: 2, intel: 1, hide: [1, 5], wants: ['waf', 'mgmt'],
      pool: [['scan', 'osint'], ['tool', 'maldev'], ['supply', 'remote'], ['pubexp'], ['deploy', 'service'], ['c2web', 'c2dns'], ['ransom']],
      hint: 'A Castelmaro tutte le piccole aziende dipendono da una sola console di gestione.',
      brief: 'A Castelmaro quaranta piccole aziende affidano i loro computer a un solo fornitore, che li gestisce da una console. Il Franchising Karsa noleggia il ransomware: se entra nella console, lo lancia su tutti i clienti nello stesso momento, di venerdì sera.',
      after: 'Il ransomware del Karsa era in affitto da qualcun altro: ogni riscatto pagato ne lascia una quota a monte. In cima alla ricevuta, «contratto 12».',
      real: { t: 'Kaseya, 2021', d: 'Nel weekend del 4 luglio 2021 il gruppo REvil sfruttò una falla ancora sconosciuta nel server di gestione Kaseya VSA e diffuse il ransomware ai clienti dei fornitori di servizi gestiti. Le stime sulle aziende colpite a valle variano da qualche centinaio a circa 1.500; il riscatto richiesto fu riportato in 70 milioni di dollari.', l: 'Uno strumento che comanda molti computer vale come un bersaglio per tutti i suoi clienti: va isolato, protetto e le copie dei dati tenute fuori portata.' } },
    { k: 'tenaglia', scene: 'datacenter',
      cut: [
        ["Pontedoro, al centro del paese.","Qui c'è la piattaforma nazionale di scambio file: ci passano contratti, buste paga, pratiche."],
        ["Ministeri e aziende caricano i documenti su un unico servizio, raggiungibile da Internet.","Il produttore non sa che nel programma c'è una falla.","Qualcuno sì."],
        ["Il Gruppo Tenaglia. Ladri di dati su commissione.","Rubano senza cifrare niente: poi scrivono alle vittime e chiedono di pagare per non pubblicare.","Prima di loro, un broker ha venduto l'accesso al migliore offerente."],
      ],
      city: 'Pontedoro', site: 'Piattaforma nazionale di scambio file', n: 'Gruppo Tenaglia', tag: 'Furto di dati di massa', goal: 400, reserves: 1, intel: 1, hide: [1, 5], wants: ['waf', 'honeytok'],
      pool: [['scan', 'osint'], ['tool', 'maldev'], ['remote', 'quish'], ['pubexp'], ['acct', 'service'], ['c2web', 'c2dns'], ['bucket', 'exfil']],
      hint: 'A Pontedoro i documenti dello Stato passano da un unico servizio web, con una falla che il produttore non conosce ancora.',
      brief: 'La piattaforma di Pontedoro scambia i file di ministeri e aziende ed è raggiungibile da Internet. Il Gruppo Tenaglia conosce una falla che il produttore ancora ignora: entra dal sito, scarica tutto quello che trova e poi chiede di pagare per non pubblicarlo.',
      after: 'L\'accesso alla piattaforma era stato messo all\'asta in un mercato nero: l\'ha vinta il Tenaglia. La ricevuta del broker porta il numero «contratto 19».',
      real: { t: 'MOVEit, 2023', d: 'Dalla fine di maggio 2023 il gruppo Cl0p sfruttò una falla sconosciuta (iniezione SQL, CVE-2023-34362) nel programma di scambio file MOVEit Transfer; il produttore pubblicò la correzione il 31 maggio. Le stime parlano di oltre 2.000 organizzazioni e decine di milioni di persone coinvolte, ma sono approssimative: nascono in parte dai messaggi dello stesso gruppo.', l: 'Un prodotto di terzi esposto su Internet porta il rischio a tutti i suoi clienti: servono patch rapide, filtri davanti al sito e la mappa di dove passano i tuoi dati.' } },
    { k: 'sussurri', scene: 'torre',
      cut: [
        ["Solenza, la città dei trasporti.","La società Calvera Go muove milioni di persone al giorno, e tutto passa da un'app."],
        ["Giovedì sera, un tecnico esterno riceve sul telefono una richiesta di accesso che non ha fatto.","Poi un'altra. E un'altra ancora.","Alla trentesima, è stanco e vuole dormire."],
        ["I Sussurri. Giovani, rapidi, senza regole.","Hanno la password: gli manca solo un tocco su «Approva».","E una voce abbastanza convincente da chiederlo."],
      ],
      city: 'Solenza', site: 'Calvera Go · sistemi interni', n: 'I Sussurri', tag: 'Boss · ingegneria sociale', goal: 300, reserves: 2, intel: 1, hide: [0, 3, 5], wants: ['honeytok', 'mgmt'],
      pool: [['osint', 'infophish'], ['tool', 'maldev'], ['vishing', 'phish'], ['mfafat', 'valid', 'cloud'], ['acct', 'service'], ['c2dns', 'c2web'], ['bucket']],
      hint: 'A Solenza un tecnico esterno ha ricevuto richieste di accesso che non aveva chiesto, una dopo l\'altra.',
      brief: 'A Calvera Go un appaltatore ha una password rubata da qualche parte e un telefono che squilla di notte. I Sussurri non violano nulla: insistono, imitano la voce dell\'assistenza e aspettano che qualcuno dica sì. Scudo ha di fronte il lavoro più rapido della Rete.',
      after: 'La voce dell\'assistenza non era del tecnico, e nemmeno di un attore: era una voce sintetica costruita su registrazioni vere. Una era di Alba Ferri.',
      boss: { k: 'friday', n: 'Turno di notte', e: 'Peschi una carta in meno e ricevi 1 credito in meno a ogni turno.' },
      real: { t: 'Uber, 2022', d: 'A settembre 2022 un intruso ottenne le credenziali di un collaboratore esterno di Uber, probabilmente rubate o comprate online, poi gli inviò richieste di accesso sul telefono fino a quando ne approvò una, presentandosi come assistenza IT. Uber attribuì l\'intrusione al gruppo Lapsus$: l\'attaccante raggiunse strumenti interni e Slack. Secondo le cronache, l\'azienda non usava la verifica del numero.', l: 'Un secondo fattore che si approva con un tocco si può logorare: servono la verifica del numero o chiavi a prova di phishing, e nessuno deve approvare ciò che non ha chiesto.' } },
  ];
  G.CITY2 = [[70, 44], [142, 24], [100, 74], [120, 46]];

  G.STORY.act2 = {
    intro: [
      ["Tre mesi dopo la notte delle elezioni.","Calvera ha riacceso le luci. Scudo ha un ufficio più grande e un caffè uguale."],
      ["Eclissi non è sparita: ha cambiato modo di lavorare.","Non attacca più con una squadra sola. Compra, affitta, subappalta."],
      ["Venditori di accessi, estorsori in affitto, ladri di dati a contratto.","Lince li chiama «la Rete».","Stavolta non c'è una regia da inseguire. Ce ne sono tante."],
    ],
    calls: [
      [["alba", "Brenna. L'Agenzia dei servizi digitali ha installato l'aggiornamento di questa settimana: firmato, atteso, regolare."],
       ["alba", "Troppo regolare. Un pacchetto vero può portarsi dietro un ospite falso. Andiamo.", "w"]],
      [["alba", "Castelmaro. Quaranta aziende, un solo fornitore, una sola console."],
       ["alba", "Se la console cade, cadono tutte insieme. Ed è venerdì sera. Naturalmente.", "w"]],
      [["alba", "Pontedoro. Sulla piattaforma di scambio file passano i documenti di mezzo Stato."],
       ["alba", "C'è una falla che il produttore ancora non conosce. Qualcuno sì. Vediamo chi arriva prima."]],
      [["alba", "Solenza. Un tecnico esterno ha approvato un accesso che non aveva chiesto."],
       ["alba", "Gli hanno bussato al telefono finché ha detto di sì. Stasera bussiamo noi.", "w"]],
    ],
    room: [
      { win: [
        ["nico", "L'aggiornamento era pulito fuori e sporco dentro. Con la firma valida!", "w"],
        ["lince", "La firma dice chi ha pubblicato il pacchetto. Non cosa c'è dentro."],
        ["alba", "Nel codice c'è un commento: «contratto 07». Appuntalo, Nico."],
        ["nico", "Un contratto? Quindi qualcuno li paga, e tiene il conto.", "w"],
      ], loss: [
        ["alba", "Gli intrusi sono rimasti settimane nei sistemi dell'Agenzia, a leggere la posta."],
        ["nico", "Aggiornamento firmato, nessun allarme. Come si fa a vedere una cosa così?", "w"],
        ["lince", "Controllando come viene costruito il software, non solo chi lo firma. Nel codice c'è scritto «contratto 07»."],
        ["alba", "Allora qualcuno tiene la contabilità. Cerchiamo chi."],
      ] },
      { win: [
        ["nico", "Quaranta aziende hanno riacceso i computer lunedì come se niente fosse.", "s"],
        ["lince", "Il ransomware era in affitto: chi lo lancia paga una quota a chi lo scrive."],
        ["alba", "Sulla ricevuta c'è «contratto 12». Eclissi non scrive più niente: incassa."],
        ["nico", "Un franchising del crimine. Che brutta idea, e che bella idea.", "w"],
      ], loss: [
        ["alba", "Quaranta aziende ferme. Il fornitore ha spento tutto da solo per non peggiorare."],
        ["nico", "Una console sola. Un solo punto, e cadono tutti.", "w"],
        ["lince", "Per questo le copie dei dati devono stare dove la console non arriva. Sulla ricevuta: «contratto 12»."],
        ["alba", "Chi affitta il ransomware ha un padrone. Ripartiamo da lì."],
      ] },
      { win: [
        ["nico", "La falla non la conosceva nessuno, tranne loro. E l'abbiamo tenuta fuori lo stesso.", "w"],
        ["lince", "Non l'abbiamo tenuta fuori: l'abbiamo filtrata finché non è arrivata la patch."],
        ["alba", "L'accesso era stato venduto all'asta. «Contratto 19»: lo ha comprato il Tenaglia."],
        ["nico", "Un'asta. Come per i quadri. Ma coi documenti dello Stato.", "w"],
      ], loss: [
        ["alba", "I documenti sono finiti in mano al Tenaglia. Ora scrivono alle vittime una a una."],
        ["nico", "Non hanno cifrato niente. Hanno solo copiato tutto.", "w"],
        ["lince", "Il furto di dati non fa rumore. Chi ha venduto l'accesso ha scritto «contratto 19»."],
        ["alba", "Qualcuno vende l'ingresso a chi paga di più. Segniamolo."],
      ] },
      { win: [
        ["alba", "Il tecnico ha rifiutato l'ultima richiesta e ci ha chiamato lui. Meglio tardi che mai."],
        ["nico", "Ma la voce, Alba. La voce al telefono era la tua.", "w"],
        ["alba", "Io non ho mai chiamato nessuno.", "w"],
        ["lince", "Bastano pochi secondi di audio pulito per imitare una voce. Le registrazioni delle chiamate di Scudo stanno in un posto solo."],
      ], loss: [
        ["alba", "Hanno preso gli strumenti interni di Calvera Go. Il tecnico ha detto di sì alla trentesima richiesta."],
        ["nico", "Alba... al telefono con il tecnico c'era la tua voce.", "w"],
        ["alba", "Io non ho mai chiamato nessuno.", "w"],
        ["lince", "Per imitare una voce servono registrazioni. Quelle delle nostre chiamate le teniamo noi."],
      ] },
    ],
    newsName: "Gazzetta di Calvera",
    news: [
      { win: ["Brenna, l'Agenzia regge: bloccato l'aggiornamento avvelenato", "Una firma valida non basta: va controllato anche come il software viene costruito."],
        loss: ["Brenna, l'Agenzia spiata per settimane", "L'intruso è arrivato con un aggiornamento firmato, e nessuno lo cercava."] },
      { win: ["Castelmaro, il porto riparte: la console non è caduta", "Chi comanda tanti computer da un solo posto deve proteggere quel posto più di tutto."],
        loss: ["Castelmaro ferma: quaranta aziende senza computer", "Un solo strumento di gestione compromesso ha fermato tutti i clienti insieme."] },
      { win: ["Pontedoro, i documenti restano al sicuro", "Un filtro davanti al sito può guadagnare tempo quando la falla non ha ancora una correzione."],
        loss: ["Pontedoro, dati dello Stato in vendita", "Una falla sconosciuta al produttore: la difesa è fatta di strati, non di una patch sola."] },
      { win: ["Solenza, nessun accesso concesso: la voce non ha convinto", "Una richiamata al numero ufficiale vale più della voce più convincente."],
        loss: ["Solenza, Calvera Go violata: «approvato per sbaglio»", "Trenta richieste di accesso nella notte: la stanchezza è una vulnerabilità."] },
    ],
    channel: {
      1: ["Bel lavoro a Castelmaro. L'affiliato è stato scortese con voi, lo so.", "Non preoccupatevi: ne ho molti altri. ●"],
      2: ["Pontedoro. L'asta è chiusa e il vincitore ha pagato in anticipo.", "Il prossimo cliente chiede qualcosa di più personale. ●"],
    },
    finale: {
      win: ["La linea è pulita.", "Rocca Ardenza riaccende le luci. Ma Scudo ha qualcosa da cercare in casa."],
      lose: ["Linea interrotta.", "A Solenza è buio. A Scudo il telefono squilla, e non è chi dice di essere."],
    },
    credits: {
      title: "Scudo",
      sub: "Atto II · La Rete di Eclissi",
      blocks: [
        ["Un gioco di", ["Giuseppe Cannone", "Pietro De Giglio", "Tiziano Gadaleta", "Antonio Marco Giglietto", "Riccardo Zagaria"]],
        ["Corso", ["Serious Games for Cyber-Security"]],
        ["Docente", ["Prof. Veronica Rossano"]],
        ["Università", ["Università degli Studi di Bari Aldo Moro"]],
        ["Con", ["Alba Ferri", "Nico Sarti", "Lince", "e una voce che non è la sua"]],
      ],
      end: "Calvera è un paese di fantasia. Gli incidenti raccontati sono veri.",
    },
    postcredits: {
      lines: ["Avete chiuso l'accesso. Ma la voce era perfetta.", "Per imitare Alba servivano le sue chiamate. Le registrazioni stanno in un posto solo. ●"],
      hint: "[scudo-os] Segnale anomalo nell'archivio delle chiamate. Fine dell'Atto II.",
    },
  };

  // Indici ricavati dai dati
  G.T = {}; G.D = {}; G.J = {};
  G.TECH.forEach((list, p) => list.forEach(t => { t.p = p; G.T[t.k] = t; }));
  G.DEFS.forEach(d => { G.D[d.k] = d; });
  G.JOKERS.forEach(j => { G.J[j.k] = j; });
  G.countersOf = k => G.DEFS.filter(d => d.x.includes(k));

  // Parole semplici per ogni tecnica (prima il significato, poi il nome tecnico n e il codice id). Solo testo: nessun numero cambia.
  const PL = {
    scan: 'Cerca porte aperte', osint: 'Raccoglie nomi e ruoli', infophish: 'Finta mail per informazioni',
    maldev: 'Malware fatto su misura', domain: 'Sito falso quasi identico', tool: 'Strumenti d\'attacco comprati',
    phish: 'Finta mail con allegato', usb: 'Chiavetta infetta', remote: 'Accesso da internet lasciato aperto', supply: 'Aggiornamento infetto',
    pubexp: 'Falla in un sito', macro: 'File con macro dannosa', valid: 'Password rubata usata davvero',
    autorun: 'Riparte a ogni accensione', acct: 'Account nascosto', service: 'Falso servizio di sistema',
    c2web: 'Ordini nascosti nel traffico web', c2dns: 'Ordini nascosti nei nomi dei siti', rat: 'Controllo da remoto',
    ransom: 'Dati cifrati per un riscatto', exfil: 'Dati copiati fuori', wipe: 'Dati cancellati',
    quish: 'Finto QR code', vishing: 'Telefonata con voce clonata', mfafat: 'Raffica di richieste di conferma',
    cloud: 'Account cloud rubato', deploy: 'Console del fornitore abusata', bucket: 'Dati presi dal cloud',
  };
  G.TECH.forEach(list => list.forEach(t => { t.pl = PL[t.k] || t.n; }));
  // Cosa fa l'attaccante in ciascuna delle 7 fasi, in parole semplici.
  G.PHASE_PLAIN = ['Studia il bersaglio', 'Prepara gli strumenti', 'Fa arrivare l\'attacco', 'Sfrutta una falla per entrare', 'Si sistema per restare', 'Riceve ordini da fuori', 'Ruba, cifra o distrugge i dati'];
})(window.SLC);
