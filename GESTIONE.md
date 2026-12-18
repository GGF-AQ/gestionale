# Gestione del Gestionale GGFAQ

Guida per chi si occupa del gestionale del Gruppo Grotte e Forre "F. De Marchi" (CAI L'Aquila).
**Qui non ci sono password**: ognuno entra con il proprio account personale.

## Dove sta cosa

| Cosa | Dove | Chi lo gestisce |
|---|---|---|
| Codice del programma | GitHub, organizzazione `GGF-AQ`, repository `gestionale` (https://github.com/GGF-AQ/gestionale) | i membri Owner dell'organizzazione |
| Sito online | https://ggf-aq.github.io/gestionale/ (GitHub Pages, pubblicato in automatico) | automatico |
| Dati, utenti e login | Supabase, progetto "Gestionale-GGFAQ" (organizzazione GGFAQ) | gli Owner dell'organizzazione Supabase |
| Programma originale | https://github.com/poporni/GIC-gestionale-speleo (autore: poporni, licenza AGPL-3.0) | l'autore |

Il sito web e' solo la "vetrina": **tutti i dati stanno su Supabase**. Se si cambia l'indirizzo del sito, i dati restano.

## Continuita': chi puo' gestirlo
- GitHub: `GGF-AQ` e' un'organizzazione, quindi puo' avere piu' proprietari. Aggiungili da https://github.com/orgs/GGF-AQ/people (ruolo Owner).
- Supabase: aggiungi un secondo Owner nell'organizzazione GGFAQ (Organization settings > Team).
- Mai condividere password personali: si invita la persona col suo account.
- Almeno due Owner su GitHub e due su Supabase, sempre.

## Aggiornare con le novita' dell'autore
1. Apri https://github.com/GGF-AQ/gestionale/actions
2. Scegli **GGFAQ - aggiorna e pubblica il gestionale** e premi **Run workflow** (lascia spuntato "Prendi prima le novita' degli autori").
3. Aspetta il segno verde (2-3 minuti): il sito e' aggiornato.
4. Se la nuova versione richiede modifiche al database, il flusso si ferma senza cambiare niente ed elenca i file SQL (cartella `database/migrazioni/`). Eseguili su Supabase (SQL Editor), poi rilancia il flusso spuntando "Ho gia' eseguito ... le nuove migrazioni".
5. Se il flusso segnala un conflitto, serve una persona che sappia usare git: non forzare.

Prima di un aggiornamento importante conviene fare un backup dei dati (Supabase > Database > Backups, oppure export dalle tabelle).

## Le nostre modifiche
Le personalizzazioni GGFAQ (stile, loghi, manifest dell'app installabile, flusso di pubblicazione) stanno nel ramo `main` di questo repository. La guida dettagliata e' in `src/ggfaq/LEGGIMI.md`.

## Secrets del repository
In GitHub > Settings > Secrets and variables > Actions servono due secret:
- `SUPABASE_URL`: l'indirizzo del progetto Supabase.
- `SUPABASE_ANON_KEY`: la chiave **publishable/anon**. **Mai** la chiave `service_role` / `sb_secret_`.

Il flusso "Mantieni attivo Supabase" fa una richiesta periodica per evitare che il progetto gratuito vada in pausa per inattivita'.

## Supabase: impostazioni da ricordare
- Authentication > URL Configuration: Site URL `https://ggf-aq.github.io/gestionale/`, Redirect URLs `https://ggf-aq.github.io/gestionale/**`. Se l'indirizzo del sito cambia, vanno aggiornati.
- "Allow new users to sign up" disattivato: gli utenti si creano dal gestionale (funzione `gestione-utenze`).

## Contribuire al programma originale
I miglioramenti utili a tutti vanno proposti all'autore con una Pull Request, partendo da un ramo basato sul codice dell'autore (senza le cose GGFAQ come loghi e colori).

## Se qualcosa non va
- Sito bianco o errore: guarda l'ultima esecuzione in Actions (rossa = leggi l'errore).
- Login impossibile: controlla su Supabase che il progetto non sia in pausa e che gli URL siano quelli sopra.
