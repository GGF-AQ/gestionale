-- =====================================================================
-- Gestionale Speleo - 005 - Permessi per la funzione gestione-utenze
-- Serve ai progetti creati con l'opzione Supabase
-- "Grant API access to new tables automatically" disattivata: senza questi
-- permessi la creazione di un'utenza dalla pagina Soci dà errore 500.
-- Si puo' eseguire piu' volte. Le installazioni nuove (001, versione 1.3.2 o
-- successiva) li hanno gia'.
-- =====================================================================
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

select has_table_privilege('service_role', 'public.profili_utenti', 'insert') as permessi_ok;
