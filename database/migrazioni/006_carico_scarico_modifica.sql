-- 006 - Permesso separato per modificare/eliminare i movimenti di carico e scarico (GGFAQ)
--
-- Prima un solo permesso ("carico_scarico") valeva per aggiungere, modificare ed eliminare i movimenti.
-- Ora:
--   carico_scarico          = aggiungere nuovi movimenti
--   carico_scarico_modifica = modificare ed eliminare i movimenti gia' registrati
-- Cosi' si puo' far aggiungere i movimenti a tutti gli utenti lasciando modifica ed eliminazione ad admin e magazzinieri.
-- Il nuovo permesso parte con lo stesso livello che "carico_scarico" ha adesso: all'inizio non cambia nulla per nessuno.
-- Non cancella dati. Si puo' rieseguire senza danni. Eseguire PRIMA di pubblicare la nuova versione dell'app.

alter table public.configurazione_permessi drop constraint if exists configurazione_permessi_chiave_check;
alter table public.configurazione_permessi add constraint configurazione_permessi_chiave_check
  check (chiave = any (array['tipi_articolo'::text, 'articoli'::text, 'carico_scarico'::text, 'carico_scarico_modifica'::text, 'movimentazione'::text]));

insert into public.configurazione_permessi (chiave, livello, descrizione)
select 'carico_scarico_modifica',
       coalesce((select livello from public.configurazione_permessi where chiave = 'carico_scarico'), 'admin_magazzinieri'),
       'Modificare ed eliminare carico e scarico gia'' registrati'
on conflict (chiave) do nothing;

drop policy if exists eliminazione on public.carico_scarico_magazzino;
create policy eliminazione on public.carico_scarico_magazzino for delete to authenticated
  using ((select private.ha_permesso('carico_scarico_modifica'::text)));

drop policy if exists modifica on public.carico_scarico_magazzino;
create policy modifica on public.carico_scarico_magazzino for update to authenticated
  using ((select private.ha_permesso('carico_scarico_modifica'::text)))
  with check ((select private.ha_permesso('carico_scarico_modifica'::text)));
