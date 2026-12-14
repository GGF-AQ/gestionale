# Gestionale Speleo – Guida utente

Versione dell'app: 1.3

Il gestionale riunisce soci, attività e progetti, pianificazione, magazzino del materiale e una Panoramica con i numeri dell'anno. Si usa da browser, anche da telefono (dal browser scegli «Aggiungi a schermata Home» e funziona come un'app). La versione dell'app si legge in fondo al menu laterale e nella pagina di accesso.

## 1. Accesso e password
- L'accesso si fa con email e password. Le utenze le crea solo l'amministratore: non esiste registrazione libera.
- Dal menu puoi cambiare la tua password (almeno 8 caratteri).
- Se la dimentichi, chiedi all'amministratore: la pagina di accesso non ha un recupero password automatico.

## 2. Ruoli
- **Utente (socio):** vede e inserisce attività, progetti e pianificazione; vede il magazzino. Non modifica i soci né la configurazione.
- **Magazziniere:** come l'utente, più le operazioni di magazzino che l'admin gli concede in Configurazione (articoli, carico/scarico, movimentazione). Si assegna dalla pagina Magazzinieri.
- **Admin:** tutto, compresi soci, utenze, tipologie di articoli e Configurazione.

Un'utenza si crea sempre da un socio (pagina Soci, solo admin): email e ruolo, e il socio riceve l'accesso.

## 3. Le pagine
| Pagina | Cosa fa |
| --- | --- |
| P A N O R A M I C A | Il quadro dell'anno: calendario mensile (attività, uscite, pianificate), grafici per mese, tipo e progetto, tabella Presenze con soci e ospiti, filtri, esportazione in PDF, immagini e CSV |
| Magazzino e Giacenze | Articoli, giacenza, disponibilità, materiale in giro, stampa della giacenza in PDF |
| Carico/Scarico | Registra acquisti, carichi e scarichi |
| Progetti | Attività articolate nel tempo: scheda con uscite, partecipanti e materiale; chiusura del progetto |
| Attività | Le relazioni delle singole attività: data, tipo, luogo, partecipanti (soci e ospiti esterni), materiale |
| Pianificazione | Voci programmate; «Registra come…» le trasforma in attività, progetto o uscita |
| Soci | Anagrafica, anno di associazione, periodi di attività, utenze (solo admin; per gli utenti solo se abilitata) |
| Magazzinieri | Elenco dei soci magazzinieri, attivo/non attivo |
| Tipologie articoli | Categorie del materiale, con le più comuni già inserite (solo admin) |
| Configurazione | Nome del gruppo, loghi, permessi, avvio guidato, backup (solo admin) |

Il menu laterale ha anche le **azioni rapide**: Nuova relazione, Nuovo progetto, Nuova attività pianificata, Movimenta su attività/progetto, Registra movimento, Stampa giacenza (PDF).

## 4. Cosa si fa più spesso
1. **Registrare una relazione:** azione rapida «Nuova relazione», scegli attività singola o uscita di progetto, compila, aggiungi i partecipanti. Un nome che non è socio si aggiunge come ospite esterno.
2. **Pianificare e poi registrare:** crea la voce in Pianificazione; a fatto avvenuto «Registra come…» la trasforma nella relazione, mantenendo il materiale.
3. **Dare materiale a un socio:** nella scheda dell'attività o del progetto, «Nuovo trasferimento» con il socio che preleva e il magazziniere; dentro il trasferimento si registrano consegne e riconsegne. Una riconsegna a un magazziniere diverso crea un gruppo separato.
4. **Carico e scarico del magazzino:** pagina Carico/Scarico (o «Registra movimento»), scegli l'articolo e la quantità.
5. **Rendiconto di fine anno:** Panoramica, scegli l'anno e i filtri, poi Esporta PDF o immagini; i grafici seguono i filtri attivi.

## 5. Regole che l'app fa rispettare
- Un socio che compare come partecipante non si può eliminare (si segna non attivo).
- Una tipologia con articoli e un articolo con movimenti non si eliminano.
- Non si può riconsegnare più materiale di quello consegnato.
- Un nuovo socio senza anno di associazione nasce non attivo; un periodo di attività non può iniziare prima dell'anno di associazione.

## 6. Guida per l'amministratore
### Avvio guidato
Al primo accesso l'amministratore trova una procedura a 10 passi (si riapre sempre da **Configurazione → Avvio guidato**): nome del gruppo e colori, due loghi PNG (max 2 MB ciascuno), permessi del magazzino, tipologie di articoli (ne trovi già una serie di uso comune), soci, collegamento del proprio account al proprio socio, magazzinieri, utenze, promemoria finali. I passi già fatti si spuntano da soli. «Più tardi» chiude e ripropone la procedura al prossimo accesso; «Concludi» la nasconde. Mentre lavori su una pagina, la procedura resta come pulsante giallo in basso a destra.

### Configurazione
Si cambiano nome del gruppo, quattro colori e due loghi (uno per lo schermo, meglio quadrato e trasparente; uno più largo per PDF e immagini), i permessi del magazzino e la visibilità della pagina Soci. Il nome dell'app e il sottotitolo non sono modificabili da qui.

### Soci e utenze
- Inserisci prima i soci, poi crea le utenze dalla scheda del socio (email e ruolo).
- Chi lascia il gruppo si segna non attivo; per togliere l'accesso disattiva o elimina l'utenza.
- Collega il tuo account al tuo socio (passo 7 dell'avvio guidato): così l'app sa chi sei.
- Tieni almeno due admin.

### Backup dei dati
Il piano gratuito di Supabase non fa backup automatici. In **Configurazione → Backup dei dati** premi «Crea backup e scarica»: l'app salva una copia nel database (le ultime 10) e scarica un file sul tuo computer. Fallo dopo le modifiche importanti e a fine anno; conserva il file in un posto sicuro, perché contiene dati personali. Un avviso giallo compare se non ci sono backup o se l'ultimo ha più di 30 giorni. Il ripristino non è automatico: vedi `docs/BACKUP.md`; per spostare i dati in un altro progetto vedi `docs/MIGRAZIONE.md`.

### Pausa del progetto
Su Supabase gratuito un progetto poco usato per una settimana va in pausa. L'automazione «Mantieni attivo Supabase» (GitHub Actions) fa due richieste a settimana ed evita il problema.

### Controllo dei dati
In Supabase, SQL Editor, esegui `database/strumenti/integrita_dati.sql`: non devono comparire righe ERRORE; le righe INFO sono promemoria (per esempio «un solo admin»).

## 7. Problemi comuni
| Sintomo | Cosa fare |
| --- | --- |
| Non riesco ad accedere | Controlla email e password; chiedi all'admin di verificare l'utenza |
| Non vedo una pagina | Il tuo ruolo non la prevede, oppure l'admin l'ha nascosta in Configurazione |
| Non posso eliminare un socio o un articolo | Ha movimenti o partecipazioni: segnalo non attivo |
| Pagina di accesso senza nome e logo | Il progetto Supabase è in pausa o l'indirizzo non è corretto: avvisa l'admin |
| Dati non aggiornati | Ricarica la pagina; dopo un aggiornamento dell'app svuota la cache del browser |

## 8. Segnalare problemi e proposte
Usa le *Issues* del repository GitHub del progetto, indicando la versione dell'app (in fondo al menu). Il codice sorgente è liberamente disponibile con licenza AGPL-3.0.
