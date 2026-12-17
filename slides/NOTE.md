# Note per chi presenta

Ogni slide richiede 30-45 secondi a voce. **[→]** vuol dire «premi freccia destra», cioè il click successivo della slide.

**Comandi**
- → / spazio / click: avanti. Se un'animazione è in corso, la completa.
- ←: slide precedente, già completa.
- A: animazioni sì/no (piano B se il computer arranca).
- F: schermo intero.
- I quadratini in basso portano a ogni slide.

## 1 · Scudo
Questo è Scudo, il nostro serious game sulla cybersecurity. Si gioca nel browser, senza installare niente. Il giocatore guida la squadra di difesa informatica di una Repubblica immaginaria, Calvera. Sei città, sei attacchi alle infrastrutture critiche: acquedotto, ospedale, energia, fino alla notte delle elezioni. È un gioco di carte, e le carte che vedete qui sotto sono quelle vere del gioco.

## 2 · Perché Scudo
Il problema da cui siamo partiti: per chi non studia sicurezza, un attacco informatico sembra un evento unico. **[→]** In realtà è una sequenza di passi, la Cyber Kill Chain. **[→]** Il pubblico: studenti e personale non tecnico, senza basi di security. **[→]** L'obiettivo: capire che la catena si può spezzare in più punti, e scegliere dove farlo con poche risorse. La carta che cade sulla fase 3 è esattamente quello che fa il giocatore.

## 3 · Il gioco in 30 secondi
Questo è il tavolo durante un attacco.
- In alto ci sono l'avversario e il punteggio.
- Al centro ci sono le sette fasi della kill chain: in alto le carte rosse dell'attaccante, sotto le difese blu.
- A destra c'è la mano.

Ogni carta rossa è una tecnica reale del catalogo MITRE ATT&CK, ogni carta blu un controllo di sicurezza reale.

## 4 · Trasmissione in arrivo
Prima di spiegarvi le regole, vi facciamo vedere il gioco in movimento. **[→]** Il trailer riprende le schermate reali del gioco.

## 5 · Conto alla rovescia
(Nessuna parola: il conto parte da solo e alla fine avvia il trailer.)

## 6 · Trailer
(Il trailer dura 30 secondi e alla fine resta sull'ultimo fotogramma. Un click sul video lo mette in pausa; → per andare avanti.)
Il trailer parte solo quando ci arriva chi presenta: non c'è audio automatico all'apertura della pagina.

## 7 · Ispirazioni
**[→]** Da Balatro abbiamo preso il ciclo di gioco:
- un punteggio fatto di due fattori moltiplicati, Copertura per Molt;
- i joker che cambiano le regole;
- il negozio tra una partita e l'altra.

Quello che cambia è il significato: ogni combinazione che alza il punteggio è un concetto di sicurezza, come fermare presto o difendere a strati. Nomi, grafica e suoni sono tutti originali.

**[→]** Da Locked Shields, l'esercitazione NATO del CCDCOE che si tiene dal 2010, abbiamo preso il punto di vista: difendere un Paese immaginario sotto attacco, rosso contro blu. Questi sono proprio i colori del gioco. Da noi gioca una persona sola, a turni.

**[→]** CyberChallenge.IT è un'iniziativa distinta da Locked Shields: è il programma italiano di addestramento nazionale alla cybersecurity, in cui si impara risolvendo CTF.

## 8 · La prima idea
All'inizio Scudo era un gioco da tavolo per due, e si chiamava Spezza la Catena. Questi sono i nostri disegni di allora: il percorso con la pedina e il dado, e le prime carte.

**[→]** L'attaccante muoveva una pedina su 7 caselle, una per fase dell'attacco, tirando il dado. Il difensore metteva un muro per turno: chi incontrava un muro si fermava, ma con un 6 si saltavano tutti.

**[→]** Il problema: si vinceva o si perdeva per il dado, e un Firewall faceva la stessa cosa di un Backup. Così il gioco non insegnava quale difesa ferma quale attacco. Da qui le due scelte di Scudo: niente dado, e ogni difesa ferma solo l'attacco con il suo simbolo.

## 9 · Come si gioca
Ogni missione è lo stesso ciclo, ripetuto per sei città.
- **[→]** Briefing: leggi il profilo dell'avversario e scegli 10 difese.
- **[→]** Schiera: metti ogni difesa dove la sua tessera coincide con quella dell'attacco.
- **[→]** Avanza: le fasi si risolvono una alla volta, in tre turni.
- **[→]** Debrief: per ogni fase, cosa è passato, quale difesa l'avrebbe fermato e l'incidente reale dietro la missione.
- **[→]** Negozio: nuove difese e joker, e un indizio su chi attaccherà dopo.

## 10 · Anatomia di una carta
Questa è una carta vera, il Filtro email. **[→]** La giriamo.
- **[→]** Il cerchio giallo è il costo: 2 crediti, e ne avete 4 a turno.
- **[→]** +40 è la Copertura: i punti che dà ogni volta che blocca.
- **[→]** La riga scura contiene le tessere degli attacchi che ferma.
- **[→]** I quadratini blu sono le fasi in cui si può schierare, qui la 1 e la 3.
- **[→]** La regola che il giocatore deve imparare è una sola: se la tessera della difesa è uguale a quella dell'attacco, l'attacco è fermato. Qui la finta mail con allegato, cioè lo spear phishing.

## 11 · I simboli
Otto segni bastano per tutto il regolamento.
- **[→]** Costo, Copertura, tessera e fasi stanno sulla carta blu.
- **[→]** Il Molt vale +2 nelle prime tre fasi e +1 dopo: fermare presto conviene.
- La carta coperta è una tecnica ancora ignota, che il SOC può scoprire.
- Le riserve sono i tentativi in più dell'attaccante: quando lo blocchi, cambia tecnica.
- Infine la fase 7: se passa, l'attacco è perso con qualsiasi punteggio.

## 12 · Un turno di esempio
Missione 1, Valdoria, soglia 350. Il Molt parte da 1.
- **[→]** Turno 1: Hardening perimetro ferma la scansione delle porte in fase 1. Fa +30 Copertura e +2 Molt, quindi 30 per 3, 90.
- **[→]** Filtro email ferma la mail con allegato in fase 3: 70 per 5, 350. Soglia raggiunta con i soli 4 crediti del primo turno.
- **[→]** Turno 2: Patch management ferma la falla nel sito, 110 per 6, 660.
- **[→]** Turno 3: DLP blocca l'esfiltrazione in fase 7, 145 per 7, 1015. Fase 7 bloccata e soglia superata: catena spezzata.

Sono i numeri veri del codice del gioco.

## 13 · Sfida a due e online
Nella Sfida a due, sullo stesso dispositivo o online, anche l'attacco si gioca.
- **[→]** L'attaccante ha 18 punti per costruire una catena di sette tecniche, ognuna coerente con la precedente. Può mettere 2 riserve e **banna 3 difese**, che il difensore non potrà usare in quel round. Se banna tutte le difese che fermano una tecnica, quella fase diventa imparabile: è un punto singolo di rottura.
- **[→]** Il difensore sceglie 10 difese, ha 3 crediti a turno e 2 analisi gratuite.
- **[→]** Vince il round se blocca la fase 7 più un'altra fase, oppure 4 fasi qualsiasi. Vince la partita chi arriva per primo a 3 round.
- **[→]** Online, un giocatore crea una stanza e l'altro entra con un codice di 5 caratteri. Ci sono emote animate, provocazioni pronte e chat.

## 14 · Cosa si impara
Il nostro principio: le regole sono la lezione. Ogni meccanica corrisponde a un concetto reale.
- **[→]** Le 7 colonne sono la Cyber Kill Chain.
- **[→]** Il Molt doppio nelle prime fasi insegna a fermare presto.
- **[→]** Le tessere uguali insegnano quale controllo ferma quale tecnica ATT&CK.
- **[→]** Riserve e doppio blocco insegnano la difesa in profondità.
- **[→]** Dieci carte e quattro crediti insegnano a lavorare con budget e rischio.
- **[→]** Il debrief collega ogni missione a un incidente vero, da Equifax a NotPetya.

Gli obiettivi di apprendimento sono nel GDD. Li misureremo nel test con gli studenti.

## 15 · Gioca adesso
Il QR porta al gioco: è gratis, nel browser, anche da telefono. **[→]** Il prossimo passo è il test con 5-8 studenti; solo dopo taremo soglie e punteggi sui dati raccolti.

Grazie: inquadrate il QR e provate.

## 16 · C'è un segreto
(Non dire subito di cosa si tratta: lascia che il logo si trasformi.) Il logo del gioco si rompe e diventa ECLISSI, il nome dell'avversario finale. Il capo di Eclissi scrive: «Nel gioco c'è un segreto.» **[→]** «Il suo nome l'avete appena letto.» **[→]** Ecco l'indizio: scrivete ECLISSI sulla schermata del titolo, oppure, da telefono, toccate 7 volte la scritta. Si apre una modalità nascosta in cui si gioca dall'altra parte: l'attaccante siete voi. Il QR per giocare resta nell'angolo in alto.
