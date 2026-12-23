# Migrazioni del database

`database/001_installazione.sql` crea il database completo della **versione corrente** dell'app: chi installa da zero esegue solo quello (e `002_primo_admin.sql` in `database/`).

Le migrazioni qui sotto servono a chi ha **già** un database creato con una versione precedente:

| File | Introdotta con | Cosa fa |
| --- | --- | --- |
| `002_avvio_guidato.sql` | 1.1.0 | Segno "avvio guidato concluso" e funzione per collegare l'account admin a un socio |
| `003_backup.sql` | 1.2.0 | Tabella delle copie di backup e funzione `crea_backup()` (pagina Configurazione → Backup dei dati) |
| `004_tipologie_iniziali.sql` | GGFAQ | Aggiunge le tipologie di articoli di uso comune che mancano |
| `005_permessi_funzione_utenze.sql` | GGFAQ | Permessi per la funzione gestione-utenze |
| `006_carico_scarico_modifica.sql` | GGFAQ | Permesso separato per modificare/eliminare carico e scarico |
| `007_registro_attivita.sql` | GGFAQ | Registro delle attivita' (solo admin), conservato 2 anni |
| `008_import_magazzino.sql` | GGFAQ | Funzione per l'import del magazzino: articolo e carico iniziale insieme |

Per aggiornare un database esistente:

1. fai un backup (`database/strumenti/backup_dati.sql`);
2. esegui nel SQL Editor, **in ordine**, solo i file che non hai ancora eseguito (e solo **prima** di pubblicare la nuova versione dell'app);
3. esegui `database/strumenti/integrita_dati.sql` e controlla che non ci siano ERRORE.

Chi propone una modifica al database aggiunge qui un nuovo file numerato, scritto in modo da poter essere rieseguito senza danni (`if not exists`, `create or replace`, `drop ... if exists`) e **senza mai cancellare dati**; la stessa modifica va riportata anche in `001_installazione.sql`.
