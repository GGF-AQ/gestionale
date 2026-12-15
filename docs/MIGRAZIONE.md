# Trasferire i dati da un Supabase a un altro

Serve, per esempio, quando un gruppo parte con un progetto di prova e poi vuole passare a quello definitivo, oppure quando si sposta il gestionale dal progetto di un singolo socio a uno intestato al gruppo.

Si trasferiscono soci (con i dati riservati), attività, progetti, magazzino, trasferimenti di materiale, pianificazione, tipologie, nome del gruppo e colori. **Non** si trasferiscono utenti e password, profili utente e loghi: vedi il punto 5.

## 1. Prepara il progetto di destinazione
Segui la guida di avvio fino al punto 6 compreso (`docs/GUIDA_AVVIO.md`): progetto Supabase, `001_installazione.sql`, registrazioni bloccate, primo admin con `002_primo_admin.sql`, funzione `gestione-utenze`. Non dimenticare il punto 5 (la funzione `gestione-utenze`): non si trasferisce con i dati e senza di essa non si possono creare utenze. Non inserire soci né altri dati: verrebbero sostituiti.

## 2. Crea il file di backup dal progetto di origine
1. Accedi all'app collegata al **progetto di origine** come admin.
2. **Configurazione → Backup dei dati → Crea backup e scarica**. Si scarica un file `backup_<gruppo>_<data>.json`.
3. Se la voce Backup non c'è, nel SQL Editor del progetto di origine esegui prima `database/migrazioni/003_backup.sql`.
4. Il file contiene dati personali: non allegarlo a email e cancellalo a trasferimento finito.

## 3. Carica i dati nella destinazione
1. Apri `database/strumenti/ripristino_da_backup.sql` con un editor di testo.
2. Apri il file `.json` con il Blocco note, seleziona tutto e copia.
3. Nello script sostituisci la riga `>>> INCOLLA QUI IL CONTENUTO DEL FILE <<<` con il contenuto copiato. Deve restare tra i due `$json$`.
4. Copia tutto lo script nel **SQL Editor** del progetto di **destinazione** e premi **Run** (se compare l'avviso sulla RLS scegli «Run without RLS»).
5. Compare un riepilogo con il numero di righe: confrontalo con quello che vedevi nell'origine (soci, attività, progetti, articoli...).

Se il browser rallenta con un file molto grande, prova a chiudere le altre schede. I dati sono solo testo: anche per anni di attività il file resta di pochi MB.

Lo script si può rieseguire: sostituisce ogni volta i dati presenti nella destinazione.

## 4. Controlla
- Esegui `database/strumenti/confronto_dati.sql` prima nel progetto di origine e poi in quello di destinazione: le due tabelle di risultato devono essere identiche. L'ultima riga («TOTALE») riassume tutto: se numero di righe e impronta coincidono, i dati sono gli stessi.
- SQL Editor: esegui `database/strumenti/integrita_dati.sql`. Non devono comparire righe ERRORE.
- Nell'app apri Panoramica, Soci, Magazzino e controlla alcuni dati noti.

## 5. Cosa resta da fare a mano
- **Collegare il tuo account al tuo socio:** Configurazione → Avvio guidato → passo «Collega il tuo account».
- **Creare le utenze degli altri soci:** pagina Soci → scheda del socio → utenza. Ricevono una nuova password: non è possibile spostare quelle vecchie.
- **Ricaricare i loghi:** Configurazione → Loghi.
- **Controllare i permessi** in Configurazione (si copiano, ma è bene verificarli).
- **Contare l'ultimo backup:** crea subito un backup nel nuovo progetto.

## 6. Se il nuovo progetto diventa quello ufficiale
1. Su Netlify cambia le variabili `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` con quelle del nuovo progetto e ripubblica senza cache (**Deploy project without cache**).
2. In Supabase (nuovo progetto) imposta **Authentication → URL Configuration → Site URL** con l'indirizzo del sito.
3. Se usi l'automazione anti-pausa, aggiorna i Secret `SUPABASE_URL` e `SUPABASE_ANON_KEY` su GitHub.
4. Fai provare l'accesso a qualche socio, poi avvisa tutti.
5. Tieni il vecchio progetto per qualche settimana come copia di sicurezza, senza più usarlo; poi mettilo in pausa o eliminalo dal pannello Supabase.

## Cose da sapere
- Le attività, i progetti e i trasferimenti mantengono i loro identificativi: i collegamenti interni restano coerenti.
- Lo script sospende i controlli automatici dell'app (trigger) durante il caricamento e li riattiva a lavoro finito; per questo è importante eseguire poi `integrita_dati.sql`.
- I profili utente già presenti nella destinazione restano, ma vengono scollegati dai soci: ricollega il tuo account (punto 5).
- Funziona tra versioni uguali dell'app. Se origine e destinazione hanno versioni diverse, aggiorna prima il database dell'origine con le migrazioni in `database/migrazioni/`.
