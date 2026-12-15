-- =====================================================================
-- RIPRISTINO AUTOMATICO DELLA DEMO (ogni notte)
-- Solo per il progetto Supabase della demo. Prima esegui, una volta,
-- azzera_demo.sql, dati_demo.sql e utenti_demo.sql (definiscono le funzioni).
--
-- La funzione rifiuta di partire se il nome del gruppo non e' "Gruppo Demo":
-- cosi' non puo' cancellare per sbaglio un progetto con dati veri.
-- =====================================================================
create or replace function public.demo_ripristina() returns void
language plpgsql security definer set search_path = public, pg_temp
as $rip$
begin
  if (select nome_gruppo from public.configurazione_gruppo where id = 1) is distinct from 'Gruppo Demo' then
    raise exception 'Ripristino rifiutato: questo non sembra il progetto della demo';
  end if;
  perform public.demo_azzera();
  perform public.demo_carica();
  -- ricollega gli account demo ai soci (il secondo socio e' un magazziniere)
  update public.profili_utenti set id_socio = (select min(id_socio) from public.soci)
   where user_id = (select id from auth.users where email = 'demo-admin@example.org');
  update public.profili_utenti set id_socio = (select id_socio from public.soci order by id_socio offset 1 limit 1)
   where user_id = (select id from auth.users where email = 'demo-magazziniere@example.org');
  update public.profili_utenti set id_socio = (select id_socio from public.soci order by id_socio offset 2 limit 1)
   where user_id = (select id from auth.users where email = 'demo-utente@example.org');
end
$rip$;

revoke execute on function public.demo_ripristina() from public, anon, authenticated;

-- Pianificazione notturna (ogni giorno alle 03:00 UTC) con pg_cron, gia' incluso in Supabase.
-- Se compare un errore sull'estensione: Supabase > Integrations > Cron > Enable, poi riesegui.
create extension if not exists pg_cron;
select cron.schedule('ripristino-demo', '0 3 * * *', $$ select public.demo_ripristina() $$);

-- Per provarlo subito: select public.demo_ripristina();
-- Per fermarlo:        select cron.unschedule('ripristino-demo');
