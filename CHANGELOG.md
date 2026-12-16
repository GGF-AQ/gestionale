# Novità

## 1.3.4
- Uscita: il pulsante «Esci» chiude solo la sessione del browser in uso (prima chiudeva anche quelle degli altri dispositivi con lo stesso utente, cosa scomoda nella demo con account condivisi) e svuota comunque il login locale se il server non risponde come previsto, per esempio dietro un filtro di rete.
- Demo: sostituito un cognome dell'elenco dei dati inventati (`database/demo/dati_demo.sql`). Nessuna modifica al database: chi ha già una demo non deve fare nulla.

## 1.3.3
- Documentazione: guida di avvio con i passi per usare un dominio proprio (record CNAME, certificato HTTPS) e per impostare Site URL e Redirect URLs in Supabase; nel README l'indirizzo di una demo pubblica come esempio e un contatto per domande generali.
- Repository: aggiunti `.gitignore` e `.env.example` (mancavano) e rimosse tre copie vecchie di README, SECURITY e CONTRIBUTING rimaste in `src/lib/`.
- Nessuna modifica al database: per chi è alla 1.3.2 basta aggiornare il sito.

## 1.3.2
- Partecipanti: gli ospiti già inseriti in attività, progetti, uscite e pianificazione vengono riproposti (prima i più frequenti) quando si aggiungono i partecipanti.
- Soci: se la creazione di un'utenza fallisce, l'app mostra il messaggio vero del server invece di «Edge Function returned a non-2xx status code».
- `database/strumenti/trova_socio_generico.sql`: elenca dove compare un socio segnaposto (per esempio «Altro, esterno gruppo») per sostituirlo con la persona vera.
- Installazione: permessi per la funzione `gestione-utenze` (senza di essi la creazione di un'utenza dava errore 500 nei progetti creati con «Grant API access to new tables automatically» disattivata). Per i progetti già installati: `database/migrazioni/005_permessi_funzione_utenze.sql`.
- Demo: terzo utente `demo-magazziniere@example.org` e riquadro con gli accessi di prova (utente e magazziniere, non l'admin) nella pagina di accesso, attivo solo con `VITE_MODALITA_DEMO=1`.

## 1.3.1
- Pianificazione: scegliendo lo stato «da pianificare» le date di inizio e di fine si cancellano in automatico; aggiunto il comando «Cancella la data» (da iPhone il campo data non si può svuotare).

## 1.3.0
- Guida utente (`docs/GUIDA_UTENTE.md`).
- Guida di avvio: collegamento di GitHub a Netlify, nome dell'app, chiavi nella schermata di creazione, verifica della visibilità pubblica del sito.
- Confronto dei dati tra due progetti: `database/strumenti/confronto_dati.sql`.
- Tipologie di articoli di uso comune già presenti in un'installazione nuova (`001_installazione.sql`); per i progetti già installati `database/migrazioni/004_tipologie_iniziali.sql`.
- Ripristino notturno facoltativo della demo (`database/demo/ripristino_automatico_demo.sql`).
- Ambiente di dimostrazione: `database/demo/` (dati casuali, utenti demo, azzeramento) e `docs/DEMO.md`.
- Trasferimento dei dati da un progetto Supabase a un altro: `database/strumenti/ripristino_da_backup.sql` e `docs/MIGRAZIONE.md`.

## 1.2.2
- Dopo l'accesso la configurazione del gruppo viene riletta: l'avvio guidato compare al primo accesso dell'admin anche se la pagina era stata aperta prima del login.

## 1.2.1
- Installazione: lo script concede esplicitamente gli accessi dell'API ai dati, così funziona anche con l'opzione Supabase «Grant API access to new tables automatically» disattivata.
- Guida di avvio: indicate le scelte da fare nella creazione del progetto Supabase (Data API e RLS).

## 1.2.0 – dicembre 2026
- **Backup dei dati** da Configurazione: crea una copia di tutte le tabelle nel database (ultime 10) e la scarica come file; avviso se l'ultima copia è vecchia.
- Database: nuova migrazione `database/migrazioni/003_backup.sql` (chi ha già un database la esegue prima di aggiornare l'app).
- Nuova automazione facoltativa `.github/workflows/mantieni-attivo.yml` per evitare la pausa dei progetti Supabase gratuiti.

## 1.1.1 – dicembre 2026
- Avvio guidato: i passi solo informativi (benvenuto, permessi, fine) si spuntano quando li hai visti.
- Configurazione: nome dell'app e sottotitolo non sono modificabili dalla pagina (restano quelli del database); si imposta il nome del gruppo.

## 1.1.0 – dicembre 2026
- **Avvio guidato** al primo accesso dell'amministratore (10 passi, con controlli automatici); si riapre da Configurazione.
- **Versione visibile** in fondo al menu e nella pagina di accesso, con link al codice sorgente (variabile `VITE_URL_SORGENTE`).
- L'admin può **collegare il proprio account a un socio** dall'app.
- Database: nuova migrazione `database/migrazioni/002_avvio_guidato.sql` (chi ha già un database 1.0 la esegue prima di aggiornare l'app).
- Installazione da zero: corretta la creazione automatica degli identificativi di soci, magazzinieri e periodi di attività; le funzioni del database non sono più eseguibili da chi non ha fatto login.

## 1.0.0 – dicembre 2026
Prima versione pubblica.
- Soci con periodi di attività, utenze create dal socio, ruoli admin / magazziniere / utente.
- Attività e progetti con partecipanti (soci e ospiti), pianificazione e "Registra come…".
- Magazzino: articoli, carico/scarico, trasferimenti di materiale (socio + magazziniere) su attività e progetti.
- Panoramica con calendario, grafici e presenze; esportazione in PDF, immagini e CSV.
- Configurazione da pagina: nome, colori, due loghi, permessi del magazzino.
- Database con sicurezza RLS su tutte le tabelle e strumenti di verifica (`database/strumenti`).
