/* Esempi concreti mostrati nelle simulazioni: finte finestre (terminale, posta, elenchi) che si riempiono riga per riga.
   Per ogni tecnica due finestre, una per passaggio dell'attacco; per ogni difesa una finestra che la mostra al lavoro.
   Nomi, domini e indirizzi sono inventati: i domini finiscono in .example e gli IP sono quelli riservati alla documentazione.

   Tipi di riga: cmd (comando battuto), out (testo), bad (rosso), good (blu), kv ("Etichetta|valore"), p (paragrafo),
   file (allegato), btn (pulsante che viene premuto), swap (testo che si trasforma nel terzo valore), warn (indizio), stop (esito della difesa).

   SCENE IN PIXEL (formato nuovo, per ora 4 carte pilota: phish, ransom, mailf, backup). Una finestra può avere anche
     pix: { scene: 'nome-scena', beats: [{ cap: 'Una riga di didascalia.' }, ...] }
   e allora cutscene.js, al posto della finestra di testo, anima la scena 'nome-scena' (definita in js/pixscenes.js, S['nome-scena'] = (battuta, secondi) => ...)
   su un canvas 192x108. Una battuta per didascalia (3-5 in tutto): il clic passa alla successiva; con le animazioni ridotte si vede
   un fotogramma fisso per battuta. Per convertire una carta: aggiungere pix alla finestra con P(finestra, {...}) e scrivere la scena;
   le righe di testo restano come ripiego e documentazione. Le finestre senza pix funzionano come prima. */
window.SLC = window.SLC || {};
(function (G) {
  const T = (app, side, rows) => ({ app, kind: 't', side, rows });   // finestra tipo terminale
  const A = (app, side, rows) => ({ app, kind: 'a', side, rows });   // finestra tipo applicazione

  const tech = {
    scan: [
      T(G.t("Terminale dell'attaccante"), 'atk', [
        ['cmd', 'nmap -sV 203.0.113.0/28'],
        ['out', G.t("Scansione di 16 indirizzi…")],
        ['out', G.t("203.0.113.10   80/tcp    aperta   http")],
        ['out', G.t("203.0.113.10   443/tcp   aperta   https")],
        ['out', G.t("203.0.113.12   3389/tcp  aperta   desktop remoto")],
      ]),
      T(G.t("Terminale dell'attaccante"), 'atk', [
        ['out', G.t("203.0.113.10   443/tcp   Apache Struts 2.3.31")],
        ['bad', G.t("→ versione con una vulnerabilità nota")],
        ['out', G.t("203.0.113.12   3389/tcp  accesso con sola password")],
        ['bad', G.t("→ buono per provare password rubate")],
      ]),
    ],
    osint: [
      A(G.t("Browser · rete professionale"), 'atk', [
        ['kv', G.t("Cerca|dipendenti «Acquedotto di Valdoria»")],
        ['out', G.t("Marta Ferri · Contabilità fornitori")],
        ['out', G.t("Luca Brandi · Tecnico sistemi di controllo")],
        ['out', G.t("Paolo Sarti · Direttore generale")],
        ['bad', G.t("Dal profilo di Luca: «gestisco l'accesso remoto alle pompe»")],
      ]),
      T(G.t("Appunti dell'attaccante"), 'atk', [
        ['out', G.t("Formato email: iniziale.cognome@acquedotto-valdoria.example")],
        ['out', G.t("m.ferri   paga le fatture   → finta fattura")],
        ['out', G.t("l.brandi  ha accesso remoto → rubargli le credenziali")],
        ['bad', G.t("Tutto raccolto senza toccare la rete del bersaglio.")],
      ]),
    ],
    infophish: [
      A(G.t("Posta in arrivo · Marta Ferri"), 'org', [
        ['kv', `${G.t("Da|Luca Brandi")} <l.brandi@acquedotto-valdorla.example>`],
        ['kv', G.t("Oggetto|Mi serve una mano veloce")],
        ['p', G.t("Ciao Marta, sono fuori sede e non trovo l'interno del fornitore delle pompe. Mi scrivi anche chi approva i pagamenti? Grazie!")],
      ]),
      A(G.t("Posta in arrivo · Marta Ferri"), 'org', [
        ['btn', G.t("Rispondi")],
        ['p', G.t("«Certo! Il fornitore è Idrotec, interno 214. I pagamenti li approva Paolo Sarti.»")],
        ['bad', G.t("Marta ha confermato fornitore, interno e chi firma.")],
        ['bad', G.t("Il mittente non era Luca: nel dominio c'è una «l» al posto della «i».")],
      ]),
    ],
    maldev: [
      T(G.t("Laboratorio dell'attaccante"), 'atk', [
        ['out', G.t("Bersaglio: postazioni di controllo pompe, Windows 10")],
        ['cmd', G.t("compila --bersaglio valdoria --offusca")],
        ['out', G.t("Creato: aggiornamento_pompe.exe")],
        ['bad', G.t("File unico, mai visto prima da nessun antivirus.")],
      ]),
      T(G.t("Laboratorio dell'attaccante"), 'atk', [
        ['cmd', G.t("prova-antivirus aggiornamento_pompe.exe")],
        ['out', G.t("Antivirus A …… non rilevato")],
        ['out', G.t("Antivirus B …… RILEVATO → modifico e riprovo")],
        ['out', G.t("Antivirus B …… non rilevato")],
        ['bad', G.t("Pronto: le firme note non lo riconoscono.")],
      ]),
    ],
    domain: [
      A(G.t("Registrazione domini"), 'atk', [
        ['kv', 'Vero|acquedotto-valdoria.example'],
        ['kv', 'Libero|acquedotto-valdorla.example'],
        ['btn', 'Registra · 9 €'],
        ['bad', G.t("Una «l» al posto della «i»: a colpo d'occhio sono uguali.")],
      ]),
      A(G.t("Browser"), 'org', [
        ['kv', 'Indirizzo|https://posta.acquedotto-valdorla.example/accedi'],
        ['p', G.t("Accedi alla posta aziendale")],
        ['out', G.t("[ nome utente ]   [ password ]")],
        ['bad', G.t("Pagina copiata dall'originale, con tanto di lucchetto HTTPS.")],
      ]),
    ],
    tool: [
      A(G.t("Mercato nero"), 'atk', [
        ['out', G.t("Kit di phishing completo …………… 80 €")],
        ['out', G.t("Ransomware in affitto ………… 30% del riscatto")],
        ['out', G.t("Accessi VPN aziendali ………… da 200 €")],
        ['btn', G.t("Aggiungi al carrello")],
      ]),
      T(G.t("Terminale dell'attaccante"), 'atk', [
        ['out', G.t("Scaricato: kit con manuale e assistenza clienti")],
        ['cmd', G.t("avvia-campagna --bersagli elenco.txt")],
        ['bad', G.t("Non serve saper scrivere malware: basta comprarlo.")],
      ]),
    ],
    phish: [
      A(G.t("Posta in arrivo · Marta Ferri"), 'org', [
        ['kv', `${G.t("Da|Idrotec Fatture")} <fatture@idrotec-pagamenti.example>`],
        ['kv', G.t("Oggetto|Sollecito: fattura 2291 scaduta")],
        ['p', G.t("Gentile Marta, in allegato la fattura non saldata. La preghiamo di verificare entro oggi per evitare la sospensione del servizio.")],
        ['file', 'Fattura_2291.xlsm'],
      ]),
      A(G.t("Posta in arrivo · Marta Ferri"), 'org', [
        ['btn', G.t("Apri allegato")],
        ['out', G.t("Excel apre Fattura_2291.xlsm: «Per vedere la fattura abilita il contenuto»")],
        ['bad', G.t("Se Marta accetta, la macro scarica un programma da 198.51.100.77.")],
        ['bad', G.t("Basta un clic: l'attaccante ha un piede nel computer di Marta.")],
      ]),
    ],
    usb: [
      A(G.t("Parcheggio dei dipendenti"), 'org', [
        ['p', G.t("Vicino all'ingresso c'è una chiavetta con un'etichetta scritta a mano:")],
        ['file', 'STIPENDI 2026 · RISERVATO'],
        ['p', G.t("Luca la raccoglie e la collega al computer per capire di chi è.")],
      ]),
      A(G.t("Esplora file · unità USB"), 'org', [
        ['out', 'Stipendi_2026.pdf.exe'],
        ['btn', G.t("Apri")],
        ['bad', G.t("Sembrava un PDF: era un programma.")],
        ['bad', G.t("È partito dentro la rete, senza passare da firewall né filtri email.")],
      ]),
    ],
    remote: [
      T(G.t("Terminale dell'attaccante"), 'atk', [
        ['cmd', G.t("cerca-servizi desktop-remoto valdoria")],
        ['out', G.t("203.0.113.12:3389 desktop remoto esposto su Internet")],
        ['bad', G.t("Nessun secondo fattore richiesto.")],
      ]),
      A(G.t("Desktop remoto · accesso"), 'org', [
        ['kv', 'Utente|l.brandi'],
        ['kv', 'Password|••••••••••'],
        ['btn', G.t("Accedi")],
        ['bad', G.t("Accesso riuscito: l'attaccante vede il desktop di Luca.")],
      ]),
    ],
    supply: [
      T(G.t("Server del fornitore Idrotec"), 'atk', [
        ['out', G.t("Accesso al server che pubblica gli aggiornamenti")],
        ['cmd', G.t("inserisci backdoor in ControlloPompe_4.2.msi")],
        ['out', G.t("Il pacchetto resta firmato da Idrotec.")],
        ['bad', G.t("Per chi lo scarica è un aggiornamento autentico.")],
      ]),
      A(G.t("Aggiornamento software"), 'org', [
        ['p', G.t("È disponibile ControlloPompe 4.2")],
        ['kv', G.t("Editore|Idrotec S.r.l. (firma valida)")],
        ['btn', G.t("Installa")],
        ['bad', G.t("Insieme all'aggiornamento è entrata la backdoor.")],
      ]),
    ],
    pubexp: [
      T(G.t("Terminale dell'attaccante"), 'atk', [
        ['out', G.t("Bersaglio: portale clienti, Apache Struts 2.3.31")],
        ['out', G.t("CVE-2017-5638: correzione pubblicata, qui mai installata")],
        ['cmd', G.t("invia richiesta con intestazione manipolata")],
      ]),
      T(G.t("Registro del server web"), 'org', [
        ['out', '10:42:07  GET  /portale/accedi   200'],
        ['bad', G.t("10:42:09  POST /portale/carica   intestazione anomala (2,1 KB)")],
        ['bad', G.t("10:42:09  il server esegue un comando ricevuto da fuori")],
        ['bad', G.t("L'attaccante ora dà ordini al server.")],
      ]),
    ],
    macro: [
      A('Excel · Fattura_2291.xlsm', 'org', [
        ['warn', G.t("AVVISO DI SICUREZZA · Le macro sono state disattivate.")],
        ['p', G.t("«Per visualizzare la fattura clicca su Abilita contenuto»")],
        ['btn', G.t("Abilita contenuto")],
      ]),
      A('Excel · Fattura_2291.xlsm', 'org', [
        ['out', G.t("Macro in esecuzione…")],
        ['bad', G.t("Scarica https://cdn-update.example/a.bin")],
        ['bad', G.t("Avvia il programma scaricato")],
        ['p', G.t("Sullo schermo intanto compare una fattura qualsiasi: Marta non nota nulla.")],
      ]),
    ],
    valid: [
      A(G.t("Mercato nero"), 'atk', [
        ['out', G.t("Fuga di dati «Forum Idraulica 2024» · 40.000 account")],
        ['out', G.t("l.brandi@acquedotto-valdoria.example : Pompe2019!")],
        ['bad', G.t("Luca usava la stessa password anche al lavoro.")],
      ]),
      A(G.t("VPN aziendale"), 'org', [
        ['kv', 'Utente|l.brandi'],
        ['kv', 'Password|Pompe2019!'],
        ['btn', G.t("Connetti")],
        ['out', G.t("Accesso consentito · ore 02:14 · da un paese mai visto")],
        ['bad', G.t("Credenziali giuste: nessun allarme.")],
      ]),
    ],
    autorun: [
      T(G.t("Malware sul computer di Marta"), 'atk', [
        ['cmd', G.t("aggiungi voce di avvio «AggiornamentoGrafica»")],
        ['out', G.t("Registro …\\CurrentVersion\\Run → AppData\\gfxupd.exe")],
        ['bad', G.t("Il nome è scelto per sembrare innocuo.")],
      ]),
      A(G.t("Programmi all'avvio di Windows"), 'org', [
        ['out', G.t("Antivirus")],
        ['out', G.t("Driver della stampante")],
        ['bad', 'AggiornamentoGrafica'],
        ['bad', G.t("A ogni accensione il malware riparte e richiama l'attaccante.")],
      ]),
    ],
    acct: [
      T(G.t("Terminale dell'attaccante, sul server"), 'atk', [
        ['cmd', G.t("crea utente svc_backup2 --gruppo Amministratori")],
        ['out', G.t("Utente creato.")],
        ['bad', G.t("Sembra un account di servizio come tanti.")],
      ]),
      A(G.t("Utenti del server"), 'org', [
        ['out', G.t("Administrator")],
        ['out', 'svc_backup'],
        ['bad', G.t("svc_backup2 · creato stanotte alle 03:12")],
        ['out', 'l.brandi'],
        ['bad', G.t("Anche tolto il malware, l'attaccante rientra con questo account.")],
      ]),
    ],
    service: [
      T(G.t("Terminale dell'attaccante, sul server"), 'atk', [
        ['cmd', G.t("installa servizio «Windows Telemetry Helper» --avvio automatico")],
        ['out', G.t("Servizio installato. Esegue come: SYSTEM")],
        ['bad', G.t("SYSTEM è il livello di privilegio più alto.")],
      ]),
      A(G.t("Servizi di Windows"), 'org', [
        ['out', G.t("Windows Update …………… in esecuzione")],
        ['out', G.t("Spooler di stampa ………… in esecuzione")],
        ['bad', G.t("Windows Telemetry Helper … in esecuzione")],
        ['bad', G.t("Uno tra duecento: chi lo nota?")],
      ]),
    ],
    c2web: [
      T(G.t("Traffico in uscita dal computer di Marta"), 'org', [
        ['out', G.t("09:00:12  HTTPS → posta.acquedotto-valdoria.example")],
        ['out', G.t("09:00:40  HTTPS → notizie.example")],
        ['bad', G.t("09:01:00  HTTPS → cdn-update.example")],
        ['bad', G.t("09:02:00  HTTPS → cdn-update.example")],
        ['bad', G.t("09:03:00  HTTPS → cdn-update.example")],
      ]),
      T(G.t("Pannello di comando dell'attaccante"), 'atk', [
        ['out', G.t("PC-FERRI collegato · ultimo contatto 4 secondi fa")],
        ['cmd', G.t("esegui: elenca cartelle condivise")],
        ['out', '\\\\server\\contabilita   \\\\server\\impianti'],
        ['bad', G.t("Ogni 60 secondi il computer chiede ordini, nascosto nel traffico web.")],
      ]),
    ],
    c2dns: [
      T(G.t("Richieste DNS dal computer di Marta"), 'org', [
        ['out', 'posta.acquedotto-valdoria.example'],
        ['out', 'notizie.example'],
        ['bad', '50432d4645.t.cdn-update.example'],
        ['bad', '5252492070.t.cdn-update.example'],
        ['bad', '726f6e746f.t.cdn-update.example'],
      ]),
      T(G.t("Pannello di comando dell'attaccante"), 'atk', [
        ['cmd', 'decodifica 50432d4645 5252492070 726f6e746f'],
        ['out', G.t("→ «PC-FERRI pronto»: il messaggio era nascosto, in esadecimale, nei nomi richiesti")],
        ['out', G.t("Gli ordini tornano indietro dentro le risposte DNS.")],
        ['bad', G.t("Il DNS serve a tutto: quasi nessuno lo blocca o lo guarda.")],
      ]),
    ],
    rat: [
      A(G.t("Programmi installati sul computer di Marta"), 'org', [
        ['out', G.t("Suite per ufficio")],
        ['out', G.t("Lettore PDF")],
        ['bad', G.t("AssistenzaRemota Pro · installato ieri alle 23:50")],
        ['p', G.t("È un programma commerciale vero, lo stesso che usano i tecnici.")],
      ]),
      A(G.t("AssistenzaRemota Pro · sessione attiva"), 'atk', [
        ['out', G.t("Collegato a PC-FERRI · controllo completo")],
        ['out', G.t("Il puntatore si muove da solo, le finestre si aprono.")],
        ['bad', G.t("L'antivirus non protesta: il programma è legittimo.")],
      ]),
    ],
    ransom: [
      A(G.t("Cartella condivisa · Contabilità"), 'org', [
        ['swap', 'Bilancio_2025.xlsx', 'Bilancio_2025.xlsx.locked'],
        ['swap', 'Fatture_marzo.pdf', 'Fatture_marzo.pdf.locked'],
        ['swap', 'Turni_impianto.docx', 'Turni_impianto.docx.locked'],
        ['swap', 'Planimetrie_rete.dwg', 'Planimetrie_rete.dwg.locked'],
        ['swap', 'Stipendi_aprile.xlsx', 'Stipendi_aprile.xlsx.locked'],
      ]),
      T('LEGGIMI.txt', 'atk', [
        ['bad', G.t("I TUOI FILE SONO CIFRATI.")],
        ['out', G.t("Per riaverli: 40 bitcoin entro 72 ore.")],
        ['out', G.t("Dopo, il prezzo raddoppia.")],
        ['out', G.t("Non spegnere i computer. Non chiamare nessuno.")],
      ]),
    ],
    exfil: [
      T(G.t("Terminale dell'attaccante, sul server"), 'atk', [
        ['cmd', 'comprimi \\\\server\\contabilita → dati.7z'],
        ['out', '12.480 file · 3,1 GB'],
        ['cmd', G.t("dividi dati.7z in blocchi da 20 MB")],
      ]),
      T(G.t("Traffico in uscita dal server"), 'org', [
        ['bad', G.t("02:10  HTTPS → cdn-update.example   20 MB")],
        ['bad', G.t("02:25  HTTPS → cdn-update.example   20 MB")],
        ['bad', G.t("02:40  HTTPS → cdn-update.example   20 MB")],
        ['out', G.t("Di notte, a piccoli pezzi, per non farsi notare.")],
      ]),
    ],
    wipe: [
      T(G.t("Server degli impianti"), 'org', [
        ['swap', G.t("Disco D:  dati degli impianti"), 'Disco D:  SOVRASCRITTO'],
        ['swap', G.t("Disco E:  archivio storico"), G.t("Disco E:  SOVRASCRITTO")],
        ['swap', G.t("Settore di avvio"), G.t("Settore di avvio: DISTRUTTO")],
      ]),
      T(G.t("Schermo del server"), 'atk', [
        ['bad', G.t("Sistema operativo non trovato.")],
        ['out', G.t("Nessuna richiesta di riscatto.")],
        ['out', G.t("Nessuna chiave da comprare.")],
        ['bad', G.t("Si riparte solo se esiste una copia dei dati altrove.")],
      ]),
    ],
  };

  const def = {
    hard: T(G.t("Firewall perimetrale · regole"), 'def', [
      ['out', G.t("80/tcp     chiusa   (non serve)")],
      ['out', G.t("3389/tcp   chiusa   (desktop remoto solo attraverso la VPN)")],
      ['out', G.t("443/tcp    aperta   portale clienti")],
      ['stop', G.t("La scansione trova una sola porta, e il desktop remoto non è più raggiungibile da fuori.")],
    ]),
    social: A(G.t("Regole per i profili pubblici"), 'def', [
      ['out', G.t("Sì: nome e ruolo generico")],
      ['bad', G.t("No: sistemi che gestisci, fornitori, organigramma")],
      ['out', G.t("Prima: «gestisco l'accesso remoto alle pompe»")],
      ['good', G.t("Dopo: «tecnico presso l'Acquedotto di Valdoria»")],
      ['stop', G.t("L'attaccante non capisce più chi vale la pena colpire.")],
    ]),
    ti: A(G.t("Threat intelligence · bollettino"), 'def', [
      ['out', G.t("Gruppo attivo contro acquedotti e servizi pubblici")],
      ['out', G.t("Compra sul mercato nero il kit «PortaAperta» v3")],
      ['out', G.t("Server di comando del kit: cdn-update.example")],
      ['good', G.t("Indicatori del kit caricati su antivirus e firewall")],
      ['stop', G.t("Uno strumento già noto viene riconosciuto al primo tentativo.")],
    ]),
    mailf: T(G.t("Filtro email · analisi del messaggio"), 'def', [
      ['out', G.t("Da: fatture@idrotec-pagamenti.example")],
      ['bad', G.t("Dominio registrato 2 giorni fa")],
      ['bad', G.t("Mittente mai visto prima")],
      ['bad', G.t("Allegato .xlsm con macro")],
      ['stop', G.t("Messaggio in quarantena: non arriva nella casella di Marta.")],
    ]),
    usbb: A(G.t("Criterio sui dispositivi"), 'def', [
      ['out', G.t("Rilevata una memoria USB sconosciuta")],
      ['out', G.t("Regola: solo chiavette aziendali registrate")],
      ['stop', G.t("Dispositivo bloccato. Segnalazione inviata al reparto IT.")],
    ]),
    train: A(G.t("Marta, dopo la formazione"), 'def', [
      ['warn', G.t("Indizio 1 · il dominio non è quello del fornitore")],
      ['warn', G.t("Indizio 2 · mette fretta: «entro oggi»")],
      ['warn', G.t("Indizio 3 · allegato inatteso")],
      ['btn', G.t("Segnala come phishing")],
      ['stop', G.t("Marta non apre e avvisa l'IT, che blocca il mittente per tutti.")],
    ]),
    patch: T(G.t("Gestione delle patch"), 'def', [
      ['out', G.t("Apache Struts 2.3.31 → vulnerabile (CVE-2017-5638)")],
      ['cmd', G.t("installa aggiornamento 2.3.32")],
      ['good', G.t("Aggiornato a 3 giorni dalla pubblicazione della correzione")],
      ['stop', G.t("La richiesta manipolata viene respinta: la falla non c'è più.")],
    ]),
    nomacro: A(G.t("Criterio di Office"), 'def', [
      ['out', G.t("Macro nei file arrivati da Internet: bloccate")],
      ['out', G.t("Pulsante «Abilita contenuto»: non mostrato")],
      ['stop', G.t("La macro non può partire, nemmeno se Marta volesse.")],
    ]),
    edr: T(G.t("EDR · avviso sul computer di Marta"), 'def', [
      ['bad', G.t("excel.exe ha avviato un programma appena scaricato")],
      ['bad', G.t("Il programma si aggiunge all'avvio automatico")],
      ['bad', G.t("Poi modifica 300 file al minuto")],
      ['good', G.t("Processo terminato · computer isolato dalla rete")],
      ['stop', G.t("Il file era sconosciuto, ma il comportamento no.")],
    ]),
    audit: T(G.t("Audit degli account · rapporto settimanale"), 'def', [
      ['out', G.t("Account attivi: 214")],
      ['out', G.t("Con richiesta approvata: 213")],
      ['bad', G.t("Senza richiesta: svc_backup2 (creato alle 03:12, amministratore)")],
      ['stop', G.t("Account disattivato e indagine aperta.")],
    ]),
    proxy: T(G.t("Proxy · ispezione del traffico"), 'def', [
      ['out', G.t("posta.acquedotto-valdoria.example   consentito")],
      ['bad', G.t("cdn-update.example   categoria sconosciuta")],
      ['bad', G.t("Contatti a intervalli regolari di 60 secondi")],
      ['stop', G.t("Connessione bloccata: il malware resta senza ordini e i dati non escono.")],
    ]),
    dnsmon: T(G.t("Monitoraggio DNS"), 'def', [
      ['out', G.t("PC-FERRI: 40 richieste all'ora (normale)")],
      ['bad', G.t("PC-FERRI: 2.900 richieste all'ora verso *.t.cdn-update.example")],
      ['bad', G.t("Nomi lunghi e casuali: non sono siti veri")],
      ['stop', G.t("Dominio bloccato e computer segnalato.")],
    ]),
    backup: T(G.t("Backup offline"), 'def', [
      ['out', G.t("Copia di ieri notte: completa")],
      ['out', G.t("Supporto scollegato dalla rete dopo la copia")],
      ['cmd', G.t("ripristina \\\\server\\contabilita dalla copia di ieri")],
      ['good', G.t("12.480 file ripristinati")],
      ['stop', G.t("Niente riscatto: si perde un giorno di lavoro, non l'archivio. I dati già rubati, però, restano fuori.")],
    ]),
    dlp: T('DLP · avviso', 'def', [
      ['bad', G.t("Il server sta inviando 20 MB verso un sito esterno")],
      ['bad', G.t("Contenuto: 4.000 codici fiscali, 1.200 IBAN")],
      ['out', G.t("Regola: i dati personali non escono senza autorizzazione")],
      ['stop', G.t("Trasferimento bloccato.")],
    ]),
    mfa: A(G.t("Accesso con secondo fattore"), 'def', [
      ['kv', 'Utente|l.brandi'],
      ['kv', 'Password|Pompe2019! (corretta)'],
      ['out', G.t("Secondo fattore: richiesta di conferma inviata al telefono di Luca")],
      ['bad', G.t("L'attaccante ha la password, ma non il telefono di Luca.")],
      ['stop', G.t("Luca riceve una richiesta che non ha fatto: la rifiuta e avvisa l'IT. Accesso negato.")],
    ]),
    domwatch: A(G.t("Sorveglianza domini · avviso"), 'def', [
      ['out', G.t("Nuovo dominio registrato oggi:")],
      ['bad', 'acquedotto-valdorla.example'],
      ['out', G.t("Somiglianza con il tuo: 96%")],
      ['good', G.t("Bloccato su posta e proxy · richiesta di chiusura inviata")],
      ['stop', G.t("La trappola è nota prima che parta la prima email.")],
    ]),
    vendor: T(G.t("Verifica fornitori · prova dell'aggiornamento"), 'def', [
      ['out', G.t("ControlloPompe_4.2.msi · firma valida")],
      ['cmd', G.t("installa in ambiente di prova e osserva")],
      ['bad', G.t("Il programma contatta cdn-update.example")],
      ['bad', G.t("Comportamento non previsto dalle note di rilascio")],
      ['stop', G.t("Aggiornamento respinto. Idrotec viene avvisata.")],
    ]),
    least: A(G.t("Privilegi minimi"), 'def', [
      ['out', G.t("Utente: m.ferri · gruppo: utenti standard")],
      ['out', G.t("Richiesta: installare un servizio di sistema")],
      ['bad', G.t("Serve un amministratore.")],
      ['stop', G.t("Operazione negata: il malware resta senza i permessi per mettere radici.")],
    ]),
    allow: A(G.t("Lista delle applicazioni"), 'def', [
      ['out', G.t("Programmi approvati: 46")],
      ['out', G.t("Richiesta di avvio: AssistenzaRemota Pro")],
      ['bad', G.t("Non è nella lista.")],
      ['stop', G.t("Esecuzione bloccata, anche se il programma in sé è pulito.")],
    ]),
    segm: T(G.t("Segmentazione di rete · regole tra le zone"), 'def', [
      ['out', G.t("Uffici <-> server: solo posta e stampa")],
      ['out', G.t("Uffici <-> impianti: nessun collegamento")],
      ['bad', G.t("PC-FERRI tenta di raggiungere i server degli impianti")],
      ['stop', G.t("Connessione rifiutata: il danno resta nella zona uffici.")],
    ]),
  };

  // Pilota delle scene in pixel: l'attacco phish ha due finestre (consegna, clic), ransom due (cifratura, richiesta); mailf e backup una.
  const P = (win, pix) => Object.assign(win, { pix });
  P(tech.phish[0], { scene: 'mail-deliver', beats: [
    { cap: G.t("Un'email mirata arriva a Marta: sembra una fattura di un fornitore, con un allegato .xlsm.") },
    { cap: G.t("È l'esca: urgenza, un dominio quasi giusto e un allegato con macro.") } ] });
  P(tech.phish[1], { scene: 'mail-click', beats: [
    { cap: G.t("Marta apre l'allegato e clicca «abilita contenuto»: la macro parte.") },
    { cap: G.t("La macro scarica un programma da 198.51.100.77: l'attaccante ha un piede nel PC.") } ] });
  P(tech.ransom[0], { scene: 'files-lock', beats: [
    { cap: G.t("Il malware è dentro la rete e raggiunge le cartelle condivise.") },
    { cap: G.t("Cifra i file uno dopo l'altro: senza la chiave non si aprono più.") } ] });
  P(tech.ransom[1], { scene: 'ransom-note', beats: [
    { cap: G.t("Compare la nota di riscatto: 40 bitcoin entro 72 ore.") },
    { cap: G.t("Dopo la scadenza il prezzo raddoppia. Pagare non garantisce di riavere i dati.") } ] });
  P(def.mailf, { scene: 'mail-filter', beats: [
    { cap: G.t("Il filtro esamina ogni email prima che arrivi nella casella.") },
    { cap: G.t("Dominio registrato 2 giorni fa, mittente mai visto, allegato con macro: tre indizi.") },
    { cap: G.t("Messaggio in quarantena: non arriva nella casella di Marta.") },
    { cap: G.t("Le email normali passano. Nessun filtro è perfetto: servono anche formazione e controlli sul PC.") } ] });
  P(def.backup, { scene: 'backup-restore', beats: [
    { cap: G.t("Ogni notte i dati si copiano su un supporto che poi si scollega dalla rete.") },
    { cap: G.t("Il ransomware cifra i file in rete, ma non raggiunge la copia scollegata.") },
    { cap: G.t("Si ripristina dalla copia di ieri notte: i file tornano uno a uno.") },
    { cap: G.t("Niente riscatto: si perde un giorno di lavoro, non l'archivio. Il ripristino va provato.") } ] });

  /* ---------- Atto II: simulazioni delle carte nuove (scene in js/pix/act2.js) ---------- */
  Object.assign(tech, {
    mfafat: [
      T(G.t("Terminale dell'attaccante"), 'atk', [
        ['cmd', 'accedi --utente l.brandi --password ••••••••'],
        ['out', G.t("Password corretta (comprata in una fuga di dati).")],
        ['out', G.t("Il sistema chiede conferma sul telefono di Luca.")],
        ['cmd', 'ripeti 30'],
      ]),
      A(G.t("Telefono di Luca · notte"), 'org', [
        ['warn', G.t("Richiesta di accesso. Approvi?")],
        ['out', G.t("23 richieste in 40 minuti")],
        ['bad', G.t("Luca vuole solo dormire e tocca «Approva».")],
        ['bad', G.t("L'attaccante è dentro con l'account di Luca.")],
      ]),
    ],
    cloud: [
      T(G.t("Archivio di codice · vecchio script"), 'atk', [
        ['out', G.t("deploy.sh  (2 anni fa)")],
        ['bad', 'CLOUD_KEY = AKIA••••••••••••'],
        ['out', G.t("La chiave non è mai stata cambiata.")],
      ]),
      A(G.t("Console cloud · accesso"), 'atk', [
        ['kv', 'Utente|servizio-backup'],
        ['out', G.t("Accesso riuscito da un paese nuovo")],
        ['bad', G.t("Per il fornitore cloud è un accesso normale.")],
      ]),
    ],
    bucket: [
      T(G.t("Terminale dell'attaccante"), 'atk', [
        ['cmd', G.t("cloud elenca-archivi")],
        ['out', 'contratti-2024     privato'],
        ['bad', G.t("scambio-documenti  lettura per chiunque abbia il link")],
        ['out', '12.300 oggetti'],
      ]),
      T(G.t("Terminale dell'attaccante"), 'atk', [
        ['cmd', G.t("cloud copia scambio-documenti → locale")],
        ['out', '12.300 file · 8,4 GB'],
        ['bad', G.t("Per il fornitore è un utente che legge dei file.")],
      ]),
    ],
    quish: [
      A(G.t("Posta in arrivo · Marta Ferri"), 'org', [
        ['kv', G.t("Oggetto|Riattiva l'accesso entro oggi")],
        ['p', G.t("Scansiona il codice con il telefono per confermare la tua identità.")],
        ['file', G.t("[codice QR]")],
        ['warn', G.t("Il testo è un'immagine: i filtri non leggono dove porta.")],
      ]),
      A(G.t("Browser del telefono · pagina di accesso"), 'org', [
        ['kv', 'Indirizzo|accesso-servizi-valdorla.example'],
        ['kv', 'Utente|m.ferri'],
        ['kv', 'Password|••••••••'],
        ['bad', G.t("Pagina falsa: le credenziali arrivano all'attaccante.")],
      ]),
    ],
    vishing: [
      A(G.t("Telefono di Luca · chiamata in arrivo"), 'org', [
        ['out', G.t("Assistenza IT · numero interno")],
        ['p', G.t("«Sono Davide dell'assistenza. Abbiamo un guasto sul tuo account.»")],
        ['warn', G.t("La voce è sintetica, costruita su pochi secondi di audio.")],
      ]),
      A(G.t("Telefono di Luca · SMS"), 'org', [
        ['out', G.t("Codice di accesso: 482 913")],
        ['p', G.t("«Mi leggi il codice che ti è appena arrivato? È urgente.»")],
        ['bad', G.t("Luca lo legge ad alta voce: l'attaccante entra.")],
      ]),
    ],
    deploy: [
      T(G.t("Terminale dell'attaccante"), 'atk', [
        ['cmd', G.t("console-gestione accedi gestione-clienti.example")],
        ['out', G.t("Accesso amministratore ottenuto")],
        ['bad', G.t("40 aziende gestite da questa console.")],
      ]),
      T(G.t("Console di gestione · nuova attività"), 'atk', [
        ['cmd', G.t("esegui --su tutti aggiornamento_agente.exe")],
        ['out', 'Inviato a 1.200 computer'],
        ['bad', G.t("Per ogni computer è un comando del fornitore: nessun allarme.")],
      ]),
    ],
  });
  Object.assign(def, {
    fido: T(G.t("Accesso · verifica con chiave di sicurezza"), 'def', [
      ['out', G.t("Utente: l.brandi · password corretta")],
      ['out', G.t("Richiesta da portale-accesso-valdorla.example")],
      ['bad', G.t("La chiave non riconosce il sito: nessuna risposta.")],
      ['stop', G.t("Accesso negato: nessun codice da leggere, nessun tocco da dare per stanchezza.")],
    ]),
    sbom: T(G.t("Verifica dell'aggiornamento · ControlloPompe 4.2"), 'def', [
      ['out', G.t("Componenti dichiarati: 41")],
      ['out', G.t("Componenti trovati nel pacchetto: 42")],
      ['bad', G.t("Libreria non prevista, firmata ma mai dichiarata")],
      ['stop', G.t("Installazione sospesa: il pacchetto non corrisponde alla sua lista.")],
    ]),
    waf: T(G.t("WAF · filtro davanti al sito"), 'def', [
      ['out', G.t("GET /file?id=1 OR 1=1; --")],
      ['bad', G.t("Schema di iniezione SQL: regola di patch virtuale")],
      ['stop', G.t("Richiesta bloccata, la falla resta nel programma ma non è raggiungibile.")],
      ['out', G.t("In attesa della correzione del produttore.")],
    ]),
    casb: T(G.t("CASB · controllo del cloud"), 'def', [
      ['out', G.t("Accesso: servizio-backup · paese insolito")],
      ['bad', G.t("Archivio scambio-documenti: lettura per chiunque abbia il link")],
      ['stop', G.t("Accesso sospeso e archivio reso privato: serve una nuova autenticazione.")],
    ]),
    honeytok: T('Honeytoken · allarme', 'def', [
      ['out', G.t("Chiave esca «backup-finanza» nello script vecchio")],
      ['bad', G.t("La chiave esca è stata usata da un indirizzo esterno")],
      ['stop', G.t("Nessun utente vero la usa: allarme immediato e account bloccato.")],
    ]),
    mgmt: T(G.t("Console di gestione · regole di accesso"), 'def', [
      ['out', G.t("Da Internet: nessun accesso")],
      ['out', G.t("Dalla VPN con secondo fattore: consentito")],
      ['bad', G.t("Richiesta dall'esterno alla console di gestione")],
      ['stop', G.t("Connessione rifiutata: la console non si vede da fuori.")],
    ]),
  });
  // Sfida a due: le difese che esistono solo nella sfida (js/data.js, duel: true).
  Object.assign(def, {
    ids: T(G.t("Sensore di rete · allarmi"), 'def', [
      ['out', G.t("203.0.113.45 → 40 porte diverse in 3 secondi")],
      ['out', G.t("pc-cassa-07 → stesso server ogni 60 secondi, sempre lo stesso pacchetto")],
      ['bad', G.t("Schema noto: scansione e malware che chiede ordini")],
      ['stop', G.t("Indirizzo bloccato al perimetro e computer isolato.")],
    ]),
    drp: T(G.t("Monitoraggio esposizione · rapporto settimanale"), 'def', [
      ['out', G.t("Nuovo dominio: acquedotto-valdorla.example (registrato ieri)")],
      ['bad', G.t("Elenco di 120 email di dipendenti in vendita su un forum")],
      ['stop', G.t("Richiesta di chiusura inviata al registrar, dipendenti avvisati: l'attaccante perde i suoi appigli.")],
    ]),
    sandbox: T(G.t("Sandbox · fattura_marzo.docx"), 'def', [
      ['out', G.t("Apertura in macchina isolata…")],
      ['bad', G.t("Il file scrive un programma nuovo e si collega a un server sconosciuto")],
      ['stop', G.t("Mai visto da nessun antivirus, ma il comportamento basta: il file non arriva in nessuna casella.")],
    ]),
    avsig: T(G.t("Antivirus · scansione"), 'def', [
      ['out', G.t("svc-update.exe → firma nota: strumento d'attacco in vendita")],
      ['bad', G.t("Chiave di avvio aggiunta da svc-update.exe")],
      ['stop', G.t("File in quarantena e chiave di avvio rimossa.")],
    ]),
    aware: A(G.t("Segnalazioni dei dipendenti · oggi"), 'def', [
      ['out', G.t("Email con solo un codice QR: «riattiva l'accesso»")],
      ['out', G.t("Telefonata dall'«assistenza IT» che chiede il codice appena arrivato")],
      ['stop', G.t("Due segnalazioni in dieci minuti: il SOC avvisa tutti e nessuno legge il codice.")],
    ]),
    numatch: A(G.t("Conferma di accesso · telefono di Luca"), 'def', [
      ['out', G.t("Digita il numero che vedi sullo schermo del login")],
      ['bad', G.t("Luca non sta accedendo: non c'è nessun numero da digitare")],
      ['stop', G.t("Richiesta rifiutata: una conferma non chiesta non si approva per stanchezza.")],
    ]),
    pam: T(G.t("Accessi privilegiati · richieste"), 'def', [
      ['out', G.t("Richiesta: eseguire pacchetto su 1.200 computer")],
      ['bad', G.t("Nessun ticket, nessun approvatore, fuori orario")],
      ['stop', G.t("Richiesta respinta: l'account amministratore non si attiva senza approvazione.")],
    ]),
    egress: T(G.t("Firewall · traffico in uscita"), 'def', [
      ['out', G.t("pc-ufficio-12 → query DNS lunghe verso un server mai visto")],
      ['out', G.t("pc-ufficio-12 → programma di controllo remoto non autorizzato")],
      ['stop', G.t("Collegamenti non previsti: bloccati, il malware resta senza ordini.")],
    ]),
  });
  P(tech.mfafat[0], { scene: 'mfabomb-ask', beats: [
    { cap: G.t("L'attaccante ha la password di Luca, comprata in una fuga di dati, ma il login chiede una conferma sul telefono.") },
    { cap: G.t("Prova e riprova: la richiesta arriva di nuovo, a notte fonda.") } ] });
  P(tech.mfafat[1], { scene: 'mfabomb-ok', beats: [
    { cap: G.t("Ventitré richieste in quaranta minuti: Luca vuole solo dormire.") },
    { cap: G.t("Tocca «Approva» e l'attaccante entra con il suo account.") } ] });
  P(tech.cloud[0], { scene: 'cloud-keys', beats: [
    { cap: G.t("In un vecchio script, in un archivio di codice, c'è una chiave di accesso al cloud mai cambiata.") },
    { cap: G.t("L'attaccante la copia: nessuno si accorge che era lì.") } ] });
  P(tech.cloud[1], { scene: 'cloud-login', beats: [
    { cap: G.t("Con la chiave accede alla console cloud come «servizio-backup».") },
    { cap: G.t("Il fornitore vede un accesso valido: nessun allarme scatta da solo.") } ] });
  P(tech.bucket[0], { scene: 'bucket-list', beats: [
    { cap: G.t("L'attaccante elenca gli archivi cloud raggiungibili con l'account rubato.") },
    { cap: G.t("Uno è pubblico: chiunque abbia il link può leggerlo.") } ] });
  P(tech.bucket[1], { scene: 'bucket-dump', beats: [
    { cap: G.t("Copia tutti i file dell'archivio sul proprio computer, in blocco.") },
    { cap: G.t("Per il fornitore è solo un utente che legge: i dati sono fuori.") } ] });
  P(tech.quish[0], { scene: 'qr-mail', beats: [
    { cap: G.t("Arriva un'email con un codice QR e un'urgenza: «riattiva l'accesso».") },
    { cap: G.t("È un'immagine: il filtro non legge dove porta il codice.") } ] });
  P(tech.quish[1], { scene: 'qr-page', beats: [
    { cap: G.t("Marta inquadra il codice con il telefono personale e si apre una pagina identica a quella vera.") },
    { cap: G.t("Inserisce utente e password: arrivano all'attaccante.") } ] });
  P(tech.vishing[0], { scene: 'voice-call', beats: [
    { cap: G.t("Il telefono di Luca squilla: «Assistenza IT», numero interno.") },
    { cap: G.t("La voce è sintetica, imitata da pochi secondi di audio vero.") } ] });
  P(tech.vishing[1], { scene: 'voice-code', beats: [
    { cap: G.t("Con voce calma e un po' di fretta, chiede il codice appena arrivato per SMS.") },
    { cap: G.t("Luca lo legge: con quel codice l'attaccante entra.") } ] });
  P(tech.deploy[0], { scene: 'console-take', beats: [
    { cap: G.t("L'attaccante ottiene l'accesso alla console con cui il fornitore gestisce i computer dei clienti.") },
    { cap: G.t("Da lì vede quaranta aziende, tutte insieme.") } ] });
  P(tech.deploy[1], { scene: 'console-push', beats: [
    { cap: G.t("Dalla console lancia un'attività su tutti i computer: un programma da eseguire.") },
    { cap: G.t("Per ogni computer è un comando del fornitore: parte ovunque nello stesso momento.") } ] });
  P(def.fido, { scene: 'fido-key', beats: [
    { cap: G.t("L'attaccante ha la password giusta, ma l'accesso richiede una chiave fisica.") },
    { cap: G.t("La chiave controlla l'indirizzo del sito: quello falso non è nell'elenco, e non risponde.") },
    { cap: G.t("Accesso negato: non c'è nulla da approvare per stanchezza né da leggere al telefono.") } ] });
  P(def.sbom, { scene: 'sbom-check', beats: [
    { cap: G.t("Ogni aggiornamento arriva con la lista dei suoi componenti: 41 dichiarati.") },
    { cap: G.t("Il controllo ne trova 42: una libreria non prevista, anche se la firma è valida.") },
    { cap: G.t("Installazione sospesa. La lista vale se anche la compilazione è controllata.") } ] });
  P(def.waf, { scene: 'waf-filter', beats: [
    { cap: G.t("Una richiesta costruita per sfruttare la falla del programma arriva al sito.") },
    { cap: G.t("Il filtro riconosce lo schema e la ferma prima che raggiunga il programma.") },
    { cap: G.t("La falla c'è ancora: il filtro guadagna tempo finché arriva la correzione.") } ] });
  P(def.casb, { scene: 'casb-cloud', beats: [
    { cap: G.t("Il controllo cloud segnala un accesso da un paese insolito.") },
    { cap: G.t("Trova anche un archivio leggibile da chiunque abbia il link.") },
    { cap: G.t("Sospende l'accesso e rende privato l'archivio.") } ] });
  P(def.honeytok, { scene: 'honey-token', beats: [
    { cap: G.t("Nel vecchio script è stata lasciata apposta una chiave esca: nessun utente vero la usa.") },
    { cap: G.t("L'attaccante la prova: l'allarme scatta nel momento stesso.") },
    { cap: G.t("L'account esca viene bloccato e il team sa dove cercare.") } ] });
  P(def.mgmt, { scene: 'mgmt-lock', beats: [
    { cap: G.t("La console di gestione si raggiunge solo dalla rete interna o dalla VPN.") },
    { cap: G.t("L'attaccante prova da Internet: la porta non risponde.") },
    { cap: G.t("Anche chi è dentro deve passare dal secondo fattore.") } ] });

  G.SIMWIN = { tech, def };
})(window.SLC);
