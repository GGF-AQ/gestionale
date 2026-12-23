-- =====================================================================
-- 008 - Import del magazzino (GGFAQ)
-- Funzione che crea un articolo e il suo carico iniziale in un colpo solo: se il carico
-- non riesce (o cade la connessione) non resta un articolo senza quantita'.
-- "security invoker": valgono i permessi di chi la usa (articoli e carico_scarico).
-- Non cancella dati. Si puo' rieseguire senza danni. Eseguire PRIMA di pubblicare la nuova versione dell'app.
-- =====================================================================
create or replace function public.importa_articolo(p_articolo jsonb, p_quantita integer, p_data date)
returns void
language plpgsql
security invoker
set search_path to 'public', 'pg_temp'
as $$
begin
  insert into public.materiale (codice_articolo, codice_tipologia, marca, modello, anno_fabbricazione,
                                lunghezza_corda, tipo_ancoraggio, forma_moschettone, sicura_moschettone, note)
  select codice_articolo, codice_tipologia, marca, modello, anno_fabbricazione,
         lunghezza_corda, tipo_ancoraggio, forma_moschettone, sicura_moschettone, note
    from jsonb_populate_record(null::public.materiale, p_articolo);

  if p_quantita > 0 then
    insert into public.carico_scarico_magazzino (carico_scarico, codice_articolo, pezzi_nuovi, data_carico)
    values ('Carico', p_articolo ->> 'codice_articolo', p_quantita, p_data);
  end if;
end $$;

revoke all on function public.importa_articolo(jsonb, integer, date) from public, anon;
grant execute on function public.importa_articolo(jsonb, integer, date) to authenticated;
