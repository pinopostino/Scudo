/* Scudo 3.0: eventi casuali tra una missione e l'altra, ispirati a situazioni di sicurezza reali.
   Si agganciano a G.hooks 'beforeShop' (js/hooks.js). Ogni scelta ha una conseguenza visibile e una riga "Perché:" che spiega la buona pratica.
   Effetti: fondi, Resilienza, carte, joker, +10 punti a una carta, flag backdoor/noIntel del prossimo attacco, e modificatori della prossima
   missione ({ disc, intel }) conservati in localStorage 'scudo-eventi-v1' (S.run.flags si azzera in startEncounter prima di 'mission:start'). */
(function (G) {
  const S = G.st, K = G.k, KEY = 'scudo-eventi-v1', BONUS = 10;
  const OFF = !!(G.prog && G.prog.playtest) || /playtest/.test(location.search);
  const AUTO = /autotest/.test(location.search);

  /* ---------- contenuti ----------
     ch: { t etichetta, f fondi, l Resilienza, card chiave carta, joker chiave joker, bonus [chiave preferita] (+10 punti a una carta),
           flag 'backdoor'|'noIntel', next { disc, intel } (prossima missione), out esito, why lezione } */
  const EV = [
    { id: 'ricercatore', art: 'bug', tag: G.t("Divulgazione"), title: G.t("Una falla segnalata da fuori"),
      text: [G.t("Una ricercatrice indipendente ti scrive: ha trovato una iniezione SQL sul portale clienti: un comando nascosto in un modulo del sito per leggere il database."), G.t("Non ha toccato i dati, vuole solo sapere se la correggerete. Dice che pubblicherà i dettagli tra 90 giorni.")],
      ch: [
        { t: G.t("Correggi e paga la ricompensa"), f: -2, card: 'patch', out: G.t("La falla è chiusa in tre giorni. La ricercatrice ringrazia e ti segnala altri due punti deboli."), why: G.t("Una divulgazione coordinata (ISO/IEC 29147) premia chi avvisa invece di vendere la falla. Un file security.txt (RFC 9116) dice a chi scrivere.") },
        { t: G.t("Correggi e ringrazia, senza compenso"), out: G.t("La correzione arriva in tempo. Nessun premio, ma la risposta è stata rapida e cortese."), why: G.t("Conta soprattutto la risposta: un canale chiaro e tempi rapidi tengono i ricercatori dalla tua parte.") },
        { t: G.t("Ignora il messaggio"), flag: 'backdoor', out: G.t("La falla resta aperta. Alla scadenza i dettagli diventano pubblici e chiunque può sfruttarli."), why: G.t("Ignorare una segnalazione non cancella la falla: dopo la pubblicazione la conoscono tutti, attaccanti compresi.") }] },
    { id: 'cfo', art: 'chart', tag: G.t("Budget"), title: G.t("Il taglio al SOC"),
      text: [G.t("Il direttore finanziario deve ridurre i costi del 10%."), G.t("Propone di spegnere il monitoraggio notturno del SOC: \"tanto di notte non succede niente\".")],
      ch: [
        { t: G.t("Accetta il taglio"), f: 4, flag: 'noIntel', out: G.t("Risparmi subito. Ma di notte nessuno guarda i log e i primi segnali di un attacco passano senza essere notati."), why: G.t("Molti attacchi partono fuori orario proprio perché l'attenzione è bassa. Senza monitoraggio cresce il tempo che serve per accorgersene.") },
        { t: G.t("Mostra quanto costa un incidente"), f: -1, next: { intel: 1 }, out: G.t("Con tre numeri semplici (fermo operativo, ripristino, sanzioni) il direttore capisce che il taglio costa più del risparmio. Il monitoraggio resta."), why: G.t("Il budget di sicurezza si difende con il rischio espresso in denaro, non con la paura.") },
        { t: G.t("Taglia solo le licenze non usate"), f: 1, out: G.t("Trovi due strumenti che nessuno apriva da un anno. Il risparmio è reale e non perdi visibilità."), why: G.t("Prima di tagliare si misura cosa serve davvero: un inventario evita di togliere i controlli utili.") }] },
    { id: 'fornitore', art: 'server', tag: G.t("Terze parti"), title: G.t("Il fornitore vuole la porta aperta"),
      text: [G.t("L'azienda che manutiene i vostri impianti chiede un accesso remoto permanente alla rete: un solo account condiviso, senza secondo fattore (MFA)."), G.t("\"È più comodo per tutti.\"")],
      ch: [
        { t: G.t("Concedi l'accesso permanente"), f: 3, flag: 'backdoor', out: G.t("Il fornitore è contento. Mesi dopo la sua password compare in un elenco di credenziali rubate."), why: G.t("Nel 2013 i dati delle carte dei clienti di Target furono rubati partendo dalle credenziali di un fornitore di impianti di climatizzazione. Gli accessi dei terzi sono una via d'attacco.") },
        { t: G.t("Accesso a richiesta, con secondo fattore (MFA) e scadenza"), f: -1, card: 'vendor', out: G.t("Ogni tecnico ha un account nominale, valido per la durata dell'intervento e registrato nei log."), why: G.t("Privilegi minimi anche per i terzi: un account per persona, secondo fattore, limite di tempo e tracciamento.") },
        { t: G.t("Rifiuta: si lavora in sede"), f: -2, out: G.t("Nessun rischio nuovo, ma ogni intervento richiede un viaggio e un costo in più."), why: G.t("Rifiutare è sicuro ma caro. Spesso esiste una via di mezzo che unisce comodità e controllo.") }] },
    { id: 'clic', art: 'mail', tag: G.t("Persone"), title: G.t("Qualcuno ha cliccato"),
      text: [G.t("Marta, dell'amministrazione, ti scrive piano: ha cliccato il link di una mail \"urgente\" e ha inserito la password."), G.t("Poi si è spaventata. Ti chiede se è grave.")],
      ch: [
        { t: G.t("Isola il PC, cambia le credenziali, indaga"), f: -1, next: { intel: 1 }, out: G.t("In un'ora il PC è isolato. Nei log scopri da dove arrivava l'attacco: la prossima volta sai cosa cercare."), why: G.t("Più si segnala in fretta, meno tempo ha l'attaccante. Le credenziali inserite in una pagina falsa vanno considerate compromesse.") },
        { t: G.t("Aspetta: forse non è successo niente"), flag: 'backdoor', out: G.t("Due giorni dopo qualcuno entra con la password di Marta e crea una regola di inoltro sulla sua casella."), why: G.t("Una password digitata su una pagina falsa è già nelle mani dell'attaccante. Aspettare gli regala tempo.") },
        { t: G.t("Rimproverala davanti a tutti"), flag: 'noIntel', out: G.t("Da quel giorno nessuno vuole segnalare. Il mese dopo un collega nasconde un errore simile."), why: G.t("Se segnalare è rischioso, la gente tace. Una cultura senza colpe (no-blame) fa emergere gli incidenti presto.") }] },
    { id: 'usb', art: 'usb', tag: G.t("Baiting"), title: G.t("Una chiavetta nel parcheggio"),
      text: [G.t("Un collega trova vicino all'ingresso una chiavetta USB con l'etichetta \"Stipendi 2026\"."), G.t("È curioso e chiede se può aprirla sul suo PC.")],
      ch: [
        { t: G.t("Falla aprire, per capire di chi è"), l: -1, flag: 'backdoor', out: G.t("Parte un programma nascosto. Il PC va reinstallato e l'antivirus segnala una connessione sospetta."), why: G.t("Lasciare chiavette in giro è un attacco noto (baiting): sfrutta la curiosità. Un dispositivo sconosciuto non si collega mai a un PC aziendale.") },
        { t: G.t("Consegnala al SOC: analisi in sandbox"), f: -1, card: 'usbb', out: G.t("In una macchina isolata la chiavetta lancia un eseguibile che contatta un server esterno. Hai gli indicatori per bloccarlo."), why: G.t("Analizzare in ambiente isolato trasforma la minaccia in informazione (indicatori da bloccare). Bloccare le porte USB riduce il rischio alla radice.") },
        { t: G.t("Buttala senza guardarla"), out: G.t("Nessun danno. Ma non saprai mai se qualcuno ti stava prendendo di mira."), why: G.t("Non collegarla è la regola giusta. Avvisare anche il SOC aggiunge informazione sul tentativo.") }] },
    { id: 'eol', art: 'server', tag: G.t("Debito tecnico"), title: G.t("Il server che nessuno vuole toccare"),
      text: [G.t("Un vecchio Windows Server 2012 R2 gestisce ancora le buste paga. Microsoft non lo aggiorna più dalla fine del supporto esteso (ottobre 2023)."), G.t("Il fornitore del software dice che non funziona su nulla di più recente.")],
      ch: [
        { t: G.t("Lascialo com'è, finché funziona"), joker: 'legacy', out: G.t("Incassi 4 fondi di risparmio, ma tieni un debito tecnico che pesa su ogni attacco."), why: G.t("Un sistema senza aggiornamenti accumula vulnerabilità note che nessuno corregge più: è il punto d'ingresso che gli attaccanti cercano.") },
        { t: G.t("Isolalo in un segmento dedicato"), f: -1, bonus: ['segm'], out: G.t("Resta in servizio, ma solo pochi PC possono parlargli e non esce su Internet."), why: G.t("Se non si può aggiornare, si compensa: segmentazione, accessi minimi, monitoraggio. È una mitigazione, non una soluzione.") },
        { t: G.t("Pianifica subito la migrazione"), f: -3, l: 1, out: G.t("Il progetto dura tre mesi e costa. Alla fine il vecchio server viene spento."), why: G.t("La soluzione vera è sostituire ciò che non ha più supporto. Il costo oggi evita un rischio che cresce ogni mese.") }] },
    { id: 'giornalista', art: 'news', tag: G.t("Comunicazione"), title: G.t("Un giornalista chiama"),
      text: [G.t("Un cronista ha ricevuto un file con dati dei vostri clienti, comparso su un forum."), G.t("Chiede un commento entro un'ora. Voi non sapete ancora se è autentico.")],
      ch: [
        { t: G.t("Nessun commento, sperando che passi"), l: -1, out: G.t("La notizia esce comunque, con la vostra assenza di risposta in evidenza. I clienti lo scoprono dai giornali."), why: G.t("Il silenzio non ferma la notizia. Autorità e persone coinvolte vanno informate nei tempi previsti.") },
        { t: G.t("Verifica, avvisa l'autorità e rispondi con i fatti"), f: -1, l: 1, out: G.t("Dici cosa sai e cosa stai verificando. Notifichi la violazione all'autorità di controllo e prepari l'avviso ai clienti."), why: G.t("Il GDPR (art. 33) chiede di notificare una violazione di dati personali all'autorità, se possibile entro 72 ore da quando se ne ha conoscenza. La trasparenza protegge la fiducia.") },
        { t: G.t("Nega: sarà un falso"), f: -1, l: -1, out: G.t("Il giorno dopo un campione di dati si rivela autentico. La smentita diventa una seconda notizia."), why: G.t("Negare senza verificare è l'errore peggiore: se i dati sono veri perdi credibilità. Si dice solo ciò che è accertato.") }] },
    { id: 'simulazione', art: 'mail', tag: G.t("Formazione"), title: G.t("Finto phishing, vero allenamento"),
      text: [G.t("Le risorse umane ti chiedono di lanciare una campagna di phishing simulato."), G.t("Qualcuno teme che sia \"una trappola contro i lavoratori\".")],
      ch: [
        { t: G.t("Falla, con formazione breve e senza colpevoli"), f: -1, card: 'train', out: G.t("Chi clicca vede subito una pagina che spiega i segnali e il pulsante \"Segnala\". Nei mesi dopo i clic calano e le segnalazioni crescono."), why: G.t("La simulazione serve a misurare e allenare, non a punire. Richiami brevi e frequenti funzionano meglio di un corso annuale, e conta anche quante persone segnalano.") },
        { t: G.t("Salta: non c'è tempo"), f: 1, out: G.t("Risparmi tempo e denaro. La prima mail vera arriva due settimane dopo."), why: G.t("Il filtro email ferma molto ma non tutto: il resto lo decidono le persone, e senza allenamento sono impreparate.") },
        { t: G.t("Un corso in aula all'anno basta"), out: G.t("Il corso si fa, i partecipanti annuiscono e dopo un mese ricordano poco."), why: G.t("Una formazione una tantum si dimentica. Funzionano di più richiami brevi e ripetuti e un modo semplice per segnalare.") }] },
    { id: 'password', art: 'lock', tag: G.t("Identità"), title: G.t("La guerra delle password"),
      text: [G.t("Il responsabile IT vuole una regola: 8 caratteri, una maiuscola, un numero, un simbolo, cambio ogni 60 giorni."), G.t("L'assistenza replica che nessuno ricorderà nulla e finirà tutto su un post-it.")],
      ch: [
        { t: G.t("Approva la regola, sembra severa"), f: 1, flag: 'backdoor', out: G.t("Le persone passano da \"Estate2026!\" a \"Estate2027!\". Le password sono prevedibili e finiscono sui post-it."), why: G.t("NIST SP 800-63B sconsiglia regole di composizione e cambi periodici obbligatori senza prova di compromissione: spingono a scelte prevedibili.") },
        { t: G.t("Frasi lunghe e controllo su password violate"), f: -1, bonus: ['mfa', 'audit'], out: G.t("Si scelgono frasi facili da ricordare ma lunghe. Il sistema rifiuta quelle che compaiono negli elenchi di password rubate."), why: G.t("Secondo NIST SP 800-63B contano la lunghezza e il confronto con elenchi di password compromesse; il cambio si impone solo se c'è un sospetto di compromissione.") },
        { t: G.t("Password manager e secondo fattore (MFA) per tutti"), f: -2, card: 'mfa', out: G.t("Ognuno ha una password casuale diversa per ogni servizio, più un secondo fattore. Costa licenze e un po' di formazione."), why: G.t("Un gestore evita il riuso delle password. L'MFA protegge anche quando una password viene rubata.") }] },
    { id: 'patch', art: 'shield', tag: G.t("Aggiornamenti"), title: G.t("Il martedì delle patch"),
      text: [G.t("È il secondo martedì del mese: Microsoft ha rilasciato gli aggiornamenti. Uno corregge una falla già sfruttata in attacchi reali."), G.t("La produzione non può fermarsi più di un'ora.")],
      ch: [
        { t: G.t("Installa tutto subito, su tutti i PC"), l: -1, bonus: ['patch'], out: G.t("Un aggiornamento blocca un software di reparto per mezza giornata. La falla però è chiusa."), why: G.t("Velocità senza prove funziona fino al primo guasto: meglio provare prima su un piccolo gruppo.") },
        { t: G.t("Gruppo pilota, poi tutti entro 48 ore"), f: -1, bonus: ['patch'], out: G.t("Il gruppo pilota non trova problemi. Il giorno dopo tutta la rete è aggiornata, falla già sfruttata compresa."), why: G.t("Le falle già sfruttate in attacchi reali si chiudono per prime. Una distribuzione a cerchi (pilota, poi tutti) unisce prova e rapidità.") },
        { t: G.t("Rimanda al mese prossimo"), f: 2, flag: 'backdoor', out: G.t("Nessun fermo, nessun costo. Dopo pochi giorni compaiono scansioni di rete che cercano proprio quella falla."), why: G.t("Chi attacca confronta le patch con i sistemi vecchi per ricavare l'attacco: ogni giorno di ritardo su una falla già sfruttata è esposizione.") }] },
    { id: 'shadow', art: 'cloud', tag: G.t("Shadow IT"), title: G.t("Un servizio che nessuno ha approvato"),
      text: [G.t("Il marketing usa un servizio gratuito per condividere file con i clienti: dentro ci sono contratti e liste di contatti."), G.t("Nessuno l'ha mai segnalato all'IT. Lo scopri per caso.")],
      ch: [
        { t: G.t("Bloccalo e basta"), f: -1, out: G.t("Il servizio è bloccato. Due settimane dopo il marketing ne trova un altro, simile, sul telefono personale."), why: G.t("Un divieto secco spinge a nascondere l'uso. Se il bisogno è vero, serve un'alternativa approvata.") },
        { t: G.t("Offri uno strumento approvato con SSO e DLP"), f: -2, card: 'dlp', out: G.t("Il marketing ha uno spazio condiviso con accesso unico e controllo sui dati in uscita. Tu hai di nuovo visibilità."), why: G.t("Lo shadow IT nasce da bisogni reali. Portarlo dentro il perimetro (SSO, DLP, log) risolve il bisogno e restituisce il controllo.") },
        { t: G.t("Lascia correre: risparmi"), joker: 'shadow', out: G.t("Incassi 4 fondi. Intanto dati di clienti vivono su un servizio che nessuno sorveglia."), why: G.t("Quello che non vedi non lo proteggi: sistemi non inventariati sono un debito che torna sotto forma di fasi senza difese.") }] },
    { id: 'insider', art: 'person', tag: G.t("Insider"), title: G.t("Una collega se ne va"),
      text: [G.t("Un'amministratrice di sistema si dimette e passa a un concorrente. Ha accesso ai database clienti e ai backup."), G.t("Ti chiede di lasciarle l'account \"fino a fine mese, per le consegne\".")],
      ch: [
        { t: G.t("Lascia tutto, è una persona fidata"), flag: 'backdoor', out: G.t("Il penultimo giorno copia un archivio clienti su un disco personale."), why: G.t("L'uscita di una persona è un momento di rischio. I privilegi si revocano subito e le consegne si fanno con documenti, non con l'accesso.") },
        { t: G.t("Riduci i privilegi, registra gli accessi"), f: -1, card: 'least', out: G.t("Fa le consegne con un account limitato. Nei log non compare nulla di anomalo e restituisce i dispositivi l'ultimo giorno."), why: G.t("Offboarding: privilegi minimi, log e restituzione dei dispositivi. Non è sfiducia, è la procedura uguale per tutti.") },
        { t: G.t("Disattiva tutto oggi"), f: -2, out: G.t("L'azienda perde due settimane di consegne e la collega si offende. Ma i dati sono al sicuro."), why: G.t("È la scelta più sicura, con un costo umano e operativo. Spesso una via di mezzo, con accessi ridotti e controllati, basta.") }] },
    { id: 'riscatto', art: 'ransom', tag: G.t("Ransomware"), title: G.t("Una nota di riscatto"),
      text: [G.t("Il file server di un reparto è cifrato. Sullo schermo c'è una richiesta: pagare in criptovaluta entro 48 ore, o i dati verranno pubblicati."), G.t("I backup offline esistono, ma l'ultimo test di ripristino risale a un anno fa.")],
      ch: [
        { t: G.t("Paga: è la strada più rapida"), f: -3, flag: 'backdoor', out: G.t("Paghi. La chiave arriva incompleta, il ripristino è lento e dopo una settimana arriva una seconda richiesta."), why: G.t("Europol, FBI e CISA sconsigliano di pagare: non garantisce il recupero dei dati, finanzia i criminali e ti segna come cliente disposto a pagare.") },
        { t: G.t("Ripristina dai backup e denuncia"), f: -1, card: 'backup', out: G.t("Il ripristino richiede due giorni ma riesce. La denuncia aiuta le indagini."), why: G.t("Un backup offline e provato permette di non pagare. Le forze dell'ordine possono indicare decryptor gratuiti (progetto No More Ransom).") },
        { t: G.t("Isola la rete e chiama un team esterno"), f: -2, l: 1, out: G.t("Gli specialisti trovano il punto d'ingresso e lo chiudono. Il ripristino è più lungo, ma pulito."), why: G.t("Prima di ripristinare bisogna trovare e chiudere l'ingresso, altrimenti il ransomware ritorna.") }] },
    { id: 'cloud', art: 'cloud', tag: G.t("Configurazione"), title: G.t("Un archivio aperto al mondo"),
      text: [G.t("Un analista nota che un archivio cloud con copie dei contratti è impostato come \"pubblico\": chiunque abbia il link può scaricare tutto."), G.t("Il link è già in un messaggio inviato a un cliente.")],
      ch: [
        { t: G.t("Chiudi l'accesso e controlla i log"), f: -1, next: { intel: 1 }, out: G.t("Dai log risulta un solo accesso esterno, dal cliente. Sai che non c'è stata esposizione e non devi notificare nulla."), why: G.t("Le configurazioni errate del cloud sono una causa comune di esposizione dei dati. I log di accesso dicono se qualcuno ha già scaricato i file.") },
        { t: G.t("Chiudi l'accesso e basta"), out: G.t("Il rischio immediato è chiuso. Ma non sai se qualcuno ha già scaricato i file, e da questo dipende l'obbligo di avvisare."), why: G.t("Chiudere non basta: serve capire se c'è stata esposizione.") },
        { t: G.t("Rimanda: è solo un archivio di test"), flag: 'noIntel', out: G.t("Una settimana dopo il link compare in un motore di ricerca di file esposti."), why: G.t("La sensibilità dei dati dipende dal contenuto, non dal nome della cartella. Dati reali in un archivio \"di test\" sono dati reali.") }] },
    { id: 'mfa', art: 'phone', tag: G.t("MFA fatigue"), title: G.t("Venti notifiche di notte"),
      text: [G.t("Alle 2 di notte un tecnico riceve decine di richieste di conferma del secondo fattore (MFA) sul telefono."), G.t("Poi gli telefona uno \"dell'assistenza IT\": \"Approva l'ultima richiesta, è un test\".")],
      ch: [
        { t: G.t("Approva, per farle smettere"), l: -1, flag: 'backdoor', out: G.t("L'attaccante, che aveva già la password, entra con quell'approvazione."), why: G.t("È il \"MFA fatigue\" (ATT&CK T1621): con una password valida si bombarda l'utente finché cede. Nel 2022 un attacco a Uber è partito così.") },
        { t: G.t("Rifiuta, segnala, cambia la password"), f: -1, next: { intel: 1 }, out: G.t("Il SOC blocca la sessione sospetta e ricostruisce da dove arrivavano le richieste."), why: G.t("Richieste MFA non volute significano che la password è già compromessa: si rifiuta, si segnala e si cambia.") },
        { t: G.t("Passa a number matching o chiavi FIDO2"), f: -2, card: 'mfa', out: G.t("Per approvare bisogna digitare un numero mostrato sullo schermo, oppure usare una chiave fisica. Le approvazioni \"a caso\" spariscono."), why: G.t("Number matching e chiavi FIDO2 non si approvano per stanchezza; le chiavi FIDO2 resistono anche al phishing.") }] },
    { id: 'ceo', art: 'mail', tag: G.t("Truffa del CEO"), title: G.t("L'amministratore delegato ha fretta"),
      text: [G.t("Una mail \"dell'AD\" chiede alla contabilità un bonifico urgente da 38.000 euro a un nuovo fornitore. \"Riservato, non dirlo a nessuno.\""), G.t("Nel dominio dell'indirizzo manca una lettera.")],
      ch: [
        { t: G.t("Esegui: è l'AD"), f: -3, out: G.t("Il denaro parte e non si recupera."), why: G.t("È la truffa del falso CEO (BEC, compromissione della posta aziendale): urgenza, segretezza e un dominio quasi identico.") },
        { t: G.t("Richiama a un numero già noto, doppia firma"), bonus: ['mailf', 'train'], out: G.t("L'AD, raggiunto sul cellulare, non sapeva nulla. Il bonifico non parte e la mail finisce al SOC."), why: G.t("La verifica si fa su un canale diverso da quello della richiesta, e i pagamenti nuovi richiedono due persone.") },
        { t: G.t("Rispondi alla mail chiedendo conferma"), out: G.t("Risponde l'attaccante: \"Sì, procedi, e in fretta\"."), why: G.t("Rispondere sullo stesso canale conferma solo che dall'altra parte c'è chi ha scritto la mail.") }] },
    { id: 'backup', art: 'server', tag: G.t("Resilienza"), title: G.t("Il backup mai provato"),
      text: [G.t("Chiedi quando è stato provato l'ultimo ripristino dai backup. Nessuno lo sa."), G.t("Un test completo ferma il sistema contabile per un sabato.")],
      ch: [
        { t: G.t("Fai il test sabato"), f: -1, card: 'backup', out: G.t("Al primo tentativo il ripristino fallisce: il catalogo dei backup era danneggiato. Lo correggi con calma."), why: G.t("Un backup non provato è una speranza. Meglio scoprirlo in un test che durante un attacco. Regola 3-2-1: tre copie, su due supporti, una fuori sede.") },
        { t: G.t("Fidati degli avvisi \"completato\""), l: -1, out: G.t("Tutte le notti il sistema dice \"riuscito\". Al primo guasto vero la copia si rivela inutilizzabile."), why: G.t("\"Riuscito\" dice che la copia è stata scritta, non che si può ripristinare.") },
        { t: G.t("Prova il ripristino di un solo reparto"), bonus: ['backup'], out: G.t("Il reparto prova e funziona. Del resto non sai ancora nulla."), why: G.t("Un test a campione è meglio di nessun test, ma i guasti si nascondono dove non guardi.") }] },
    { id: 'helpdesk', art: 'phone', tag: G.t("Ingegneria sociale"), title: G.t("Una voce al telefono dell'assistenza"),
      text: [G.t("Qualcuno telefona: dice di essere un dirigente in viaggio, ha perso il telefono con il secondo fattore (MFA) e vuole azzerare password e secondo fattore."), G.t("Conosce nome, matricola e data di nascita.")],
      ch: [
        { t: G.t("Azzera tutto: i dati sono giusti"), l: -1, flag: 'backdoor', out: G.t("Il vero dirigente non ha chiamato nessuno. Intanto il \"dirigente\" ha già cambiato il secondo fattore."), why: G.t("Nome, matricola e data di nascita si trovano nei profili social e negli archivi trapelati. Attacchi recenti a grandi catene di casinò e alberghi sono partiti da una telefonata all'assistenza.") },
        { t: G.t("Richiama al numero registrato, con approvazione del responsabile"), f: -1, card: 'social', out: G.t("Il numero registrato non risponde a nessuna chiamata persa. La procedura ha fermato il tentativo."), why: G.t("Le reimpostazioni si verificano su un canale già noto, e i dati pubblici non bastano a dimostrare chi sei.") },
        { t: G.t("Rifiuta e chiudi la chiamata"), out: G.t("Se era davvero lui, perde una mattinata. Nessun rischio."), why: G.t("Rifiutare è sicuro ma ha un costo: una procedura chiara permette di dire sì in modo sicuro.") }] },
  ];

  /* ---------- stato persistente: eventi già visti, ultima missione con evento, modificatore in attesa ---------- */
  function load() { try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.seen)) return o; } catch (e) { /* niente */ } return { seen: [], last: -9, pending: null }; }
  function store(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* niente */ } }
  const hash = (a, b) => { let h = (a >>> 0) ^ Math.imul(b + 1, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; };

  /* ---------- effetti ---------- */
  const plural = (n, a, b) => Math.abs(n) === 1 ? a : b;
  function chips(c) {
    const a = [];
    if (c.f) a.push([c.f > 0, `${c.f > 0 ? '+' : '−'}${Math.abs(c.f)} ${plural(c.f, G.t('fondo'), G.t('fondi'))}`]);
    if (c.l) a.push([c.l > 0, G.t("{0}{1} Resilienza", [c.l > 0 ? '+' : '−', Math.abs(c.l)])]);
    if (c.card) a.push([true, G.t("Carta: {0}", [G.D[c.card].n])]);
    if (c.joker) { const j = G.J[c.joker]; a.push([!j.debt, G.t("Joker: {0}{1}", [j.n, j.debt ? ` ${G.t("(+{0} fondi, debito)", [j.gain])}` : ''])]); }
    if (c.bonus) a.push([true, G.t("+{0} punti a una carta", [BONUS])]);
    if (c.flag === 'backdoor') a.push([false, G.t("Prossimo attacco: +1 riserva (un tentativo di scorta in più per l'attaccante)")]);
    if (c.flag === 'noIntel') a.push([false, G.t("Prossimo attacco: nessuna fase nota")]);
    if (c.next && c.next.intel) a.push([true, G.t("Prossimo attacco: +1 fase già nota")]);
    if (c.next && c.next.disc) a.push([true, G.t("Prossimo attacco: +1 scarto")]);
    if (!a.length) a.push([null, G.t("Nessun effetto")]);
    return a;
  }
  const chipHtml = c => chips(c).map(([up, t]) => `<i class="${up === null ? 'zero' : up ? 'up' : 'dn'}">${t}</i>`).join('');
  const blocked = c => (c.f < 0 && S.run.funds < -c.f) ? G.t("Servono {0} fondi", [-c.f]) : (c.joker && S.run.jokers.length >= K.MAX_JOKERS) ? G.t("Slot joker pieni") : (c.joker && S.run.jokers.includes(c.joker)) ? G.t("Già in squadra") : '';
  function apply(c) {
    const R = S.run;
    if (c.f) R.funds = Math.max(0, R.funds + c.f);
    if (c.l) R.lives = Math.max(1, Math.min(R.maxLives || K.LIVES, R.lives + c.l));
    if (c.card) R.coll.push(K.newCard(c.card));
    if (c.joker) { const j = G.J[c.joker]; R.jokers.push(c.joker); if (j.debt) R.funds += j.gain; }
    if (c.bonus) { const pick = R.coll.find(x => c.bonus.includes(x.d.k)) || R.coll[(Math.random() * R.coll.length) | 0]; if (pick) pick.bonus += BONUS; }
    if (c.flag) R.flags[c.flag] = true;
    if (c.next) { const s = load(); s.pending = { disc: ((s.pending && s.pending.disc) || 0) + (c.next.disc || 0), intel: ((s.pending && s.pending.intel) || 0) + (c.next.intel || 0) }; store(s); }
    K.renderStatus(); K.renderJokers();
  }

  /* ---------- modificatore della prossima missione ---------- */
  G.bus.on('run:start', () => { store({ seen: [], last: -9, pending: null }); });
  G.bus.on('mission:start', e => {
    const s = load(), p = s.pending;
    if (!p) return;
    s.pending = null; store(s);
    if (p.disc) e.st.discards += p.disc;
    if (p.intel) {
      const foe = e.foe, free = [0, 1, 2, 3, 4, 5, 6].filter(q => (foe.pool[q].length > 1 || (foe.hide || []).includes(q)) && !e.intel.includes(q));
      const q = free[(Math.random() * free.length) | 0];
      if (q !== undefined) e.intel.push(q);
    }
    e.notes.push('Evento: ' + (p.intel ? G.t("una fase in più è già nota") : '') + (p.disc ? G.t("uno scarto in più") : '') + '.');
  });

  /* ---------- illustrazioni in pixel (64x36) ---------- */
  const C = { ink: '#0b1420', felt: '#10283a', felt2: '#1a3a52', red: '#a82c1c', rh: '#ee4f3a', blue: '#2468c4', bd: '#173f7a', bh: '#6fa8ff', mus: '#ffb000', bone: '#e4ebec', mut: '#93aab8', mud: '#5d7686', grn: '#3ddc84' };
  const ART = {
    server(r, t) { for (let i = 0; i < 3; i++) { const y = 4 + i * 10; r(19, y, 26, 8, C.mut); r(20, y + 1, 24, 6, C.ink); r(22, y + 3, 12, 2, C.mud); r(38, y + 3, 2, 2, (t + i) % 2 ? C.grn : C.rh); r(41, y + 3, 2, 2, C.mud); } },
    usb(r) { r(12, 13, 26, 11, C.blue); r(13, 14, 24, 2, C.bh); r(12, 24, 26, 2, C.bd); r(38, 15, 12, 7, C.mut); r(40, 17, 3, 2, C.ink); r(45, 17, 3, 2, C.ink); r(18, 18, 10, 3, C.mus); },
    mail(r, t) { r(14, 7, 36, 24, C.bone); for (let x = 0; x < 18; x++) { const y = 7 + ((x * 0.7) | 0); r(14 + x, y, 1, 2, C.mut); r(49 - x, y, 1, 2, C.mut); } r(14, 30, 36, 1, C.mud); r(44, 4, 12, 12, t % 2 ? C.rh : C.red); r(49, 6, 2, 5, C.bone); r(49, 12, 2, 2, C.bone); },
    lock(r, t, col) { r(25, 5, 3, 12, C.mut); r(36, 5, 3, 12, C.mut); r(25, 4, 14, 3, C.mut); r(20, 16, 24, 16, col || C.mus); r(20, 16, 24, 2, C.bone); r(30, 21, 4, 4, C.ink); r(31, 24, 2, 5, C.ink); },
    ransom(r, t) { ART.lock(r, t, C.rh); r(8, 8, 8, 1, C.rh); r(48, 26, 8, 1, C.rh); r(50, 10, 6, 1, C.mus); },
    person(r) { r(27, 4, 10, 10, C.bone); r(29, 8, 2, 2, C.ink); r(33, 8, 2, 2, C.ink); r(18, 17, 28, 17, C.blue); r(20, 15, 24, 3, C.blue); r(29, 20, 6, 5, C.mus); r(30, 21, 4, 3, C.ink); },
    bug(r, t) { r(27, 5, 10, 7, C.rh); r(29, 7, 2, 2, C.ink); r(33, 7, 2, 2, C.ink); r(22, 12, 20, 16, C.rh); r(30, 12, 4, 16, C.red); for (let i = 0; i < 3; i++) { r(15, 14 + i * 5 + (t % 2), 7, 1, C.mut); r(42, 14 + i * 5 + (t % 2), 7, 1, C.mut); } r(25, 16, 3, 3, C.ink); r(37, 20, 3, 3, C.ink); },
    news(r) { r(11, 5, 42, 26, C.bone); r(13, 7, 38, 4, C.ink); r(13, 13, 16, 14, C.mud); r(31, 13, 20, 1, C.mud); r(31, 16, 20, 1, C.mud); r(31, 19, 20, 1, C.mud); r(31, 22, 20, 1, C.mud); r(31, 25, 12, 1, C.mud); r(40, 30, 14, 3, C.rh); },
    phone(r, t) { r(24, 2, 16, 32, C.mut); r(26, 4, 12, 26, C.ink); for (let i = 0; i < 4; i++) r(27, 5 + i * 6, 10, 4, (i + t) % 3 === 0 ? C.rh : C.bh); r(31, 31, 2, 1, C.mud); },
    cloud(r) { const d = (cx, cy, rad, c) => { for (let y = -rad; y <= rad; y++) { const w = Math.round(Math.sqrt(rad * rad - y * y)); r(cx - w, cy + y, w * 2, 1, c); } }; d(22, 17, 7, C.bone); d(31, 12, 9, C.bone); d(41, 17, 8, C.bone); r(22, 17, 20, 8, C.bone); r(26, 20, 12, 10, C.rh); r(28, 16, 2, 5, C.mut); r(34, 16, 2, 2, C.mut); r(31, 23, 2, 4, C.ink); },
    chart(r, t) { for (let i = 0; i < 5; i++) { const h = 24 - i * 4 - (i === 4 ? t % 2 * 2 : 0); r(13 + i * 9, 32 - h, 7, h, i < 2 ? C.bh : C.rh); } r(10, 33, 46, 1, C.mut); },
    shield(r) { for (let y = 0; y < 26; y++) { const w = y < 16 ? 26 : 26 - (y - 15) * 2; if (w > 0) r(32 - w / 2, 5 + y, w, 1, y < 2 ? C.bh : C.blue); } r(31, 11, 3, 14, C.bone); r(25, 16, 15, 3, C.bone); },
  };
  function paint(cv, id, red) {
    const g = cv.getContext('2d'), key = ART[id] ? id : 'shield';
    const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const draw = t => {
      r(0, 0, 64, 36, C.ink);
      for (let x = 0; x < 64; x += 8) r(x, 0, 1, 36, C.felt);
      for (let y = 0; y < 36; y += 8) r(0, y, 64, 1, C.felt);
      r(0, 34, 64, 2, red ? C.red : C.felt2);
      [[5, 6], [58, 9], [9, 28], [55, 26], [3, 17], [60, 20]].forEach(([x, y], i) => r(x, y, 1, 1, (i + t) % 3 ? C.mud : C.mus));
      ART[key](r, t);
    };
    draw(0);
    if (G.ui && G.ui.calm) return null;
    let t = 0; return setInterval(() => draw(++t), 650);
  }

  /* ---------- schermata evento ---------- */
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function beep(f, d, v) { try { G.audio.blip(f, d, 'square', v || .04); } catch (e) { /* senza audio */ } }
  function show(ev) {
    return new Promise(resolve => {
      const hot = ev.ch.some(c => c.flag || c.l < 0), prev = document.activeElement;
      const root = document.createElement('div');
      root.className = 'evt'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'evtTitle');
      root.innerHTML = `<div class="evtcard">
        <div class="evtart"><canvas width="64" height="36" aria-hidden="true"></canvas><span class="evttag">${esc(ev.tag)}</span></div>
        <div class="evtbody">
          <p class="kicker">${G.t("Evento tra le missioni")}</p>
          <h2 id="evtTitle">${esc(ev.title)}</h2>
          <div class="evttext">${ev.text.map(t => `<p>${esc(t)}</p>`).join('')}</div>
          <div class="evtchoices" id="evtChoices"></div>
        </div></div>`;
      document.body.appendChild(root);
      const timer = paint(root.querySelector('canvas'), ev.art, hot);
      const box = root.querySelector('#evtChoices');
      let first = true;
      ev.ch.forEach((c, i) => {
        const b = document.createElement('button'), why = blocked(c);
        b.type = 'button'; b.className = 'evtc'; b.style.setProperty('--i', i);
        b.innerHTML = `<b>${esc(c.t)}</b><span class="evtfx">${chipHtml(c)}</span>${why ? `<em>${why}</em>` : ''}`;
        if (why) b.disabled = true;
        else if (first) { b.dataset.autopick = 'evento: ' + ev.id; first = false; }
        b.addEventListener('click', () => choose(c));
        box.appendChild(b);
      });
      beep(330, .08); beep(247, .12, .03);
      const firstBtn = box.querySelector('button:not(:disabled)');
      if (firstBtn && !AUTO) setTimeout(() => { try { firstBtn.focus({ preventScroll: true }); } catch (e) { /* niente */ } }, 450);
      function choose(c) {
        box.querySelectorAll('button').forEach(x => { x.disabled = true; x.removeAttribute('data-autopick'); });
        apply(c);
        beep(c.l < 0 || c.flag ? 180 : 520, .12, .05);
        box.className = 'evtout'; box.removeAttribute('id');
        box.innerHTML = `<p class="evtpick">${esc(c.t)}</p><div class="evtfx">${chipHtml(c)}</div><p class="evtres">${esc(c.out)}</p><p class="evtwhy"><strong>${G.t("Perché:")}</strong> ${esc(c.why)}</p>`;
        const go = document.createElement('button');
        go.type = 'button'; go.className = 'btn primary evtgo'; go.textContent = G.t("Continua"); go.dataset.autopick = 'evento: continua';
        go.addEventListener('click', close);
        box.appendChild(go);
        root.querySelector('.evtbody').scrollTop = 0;
        if (!AUTO) setTimeout(() => { try { go.focus({ preventScroll: true }); } catch (e) { /* niente */ } }, 60);
        root.classList.add('done');
      }
      function close() {
        if (timer) clearInterval(timer);
        root.classList.add('out');
        setTimeout(() => { root.remove(); try { if (prev && prev.focus) prev.focus(); } catch (e) { /* niente */ } resolve(); }, G.ui && G.ui.calm ? 0 : 220);
      }
    });
  }

  /* ---------- aggancio al flusso ---------- */
  G.hooks.add('beforeShop', async ctx => {
    if (OFF || !S.run || S.run.ephemeral || ctx.camp === 'daily') return;
    const seed = (S.run.prog && S.run.prog.seed) || 0, enc = ctx.enc | 0, s = load();
    if (hash(seed, enc * 2 + 1) % 100 >= 50) return;
    if (s.last === enc - 1) return;
    let pool = EV.map((e, i) => i).filter(i => !s.seen.includes(i));
    if (!pool.length) { s.seen = []; pool = EV.map((e, i) => i); }
    const idx = pool[hash(seed, enc * 2 + 2) % pool.length];
    s.seen.push(idx); s.last = enc; store(s);
    await show(EV[idx]);
  });

  /* ---------- ?autotest=event: apre un evento e lo lascia a schermo (?ev=N sceglie quale) ---------- */
  G.autoStops.event = async t => {
    if (G.cut && G.cut.closeTitle) G.cut.closeTitle();
    G.game.newRun({});
    await t.sleep(600);
    const n = parseInt((location.search.match(/[?&]ev=(\d+)/) || [])[1] || '0', 10) % EV.length, ev = EV[n];
    S.run.funds = Math.max(S.run.funds, 4);
    t.log(`EVENTI totali: ${EV.length}`);
    show(ev);
    await t.sleep(900);
    t.log(`EVENT ${ev.id} mostrato`);
  };
  G.events = { list: EV, show };
})(window.SLC);
