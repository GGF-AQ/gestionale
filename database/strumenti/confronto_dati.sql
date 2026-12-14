-- =====================================================================
-- CONFRONTO DEI DATI TRA DUE PROGETTI
-- Eseguilo nel SQL Editor del progetto di origine e poi in quello di
-- destinazione. Se le due tabelle di risultato sono uguali (righe e
-- "impronta" di ogni tabella), i dati coincidono.
-- Non modifica nulla.
-- Non confronta utenti, profili utente, backup e loghi: non vengono migrati.
-- =====================================================================
with t(tabella, righe, impronta) as (
  select 'attivita', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from public.attivita x
  union all select 'carico_scarico_magazzino', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from public.carico_scarico_magazzino x
  union all select 'dettaglio_trasferimento_attivita', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from public.dettaglio_trasferimento_attivita x
  union all select 'dettaglio_trasferimento_progetti', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from public.dettaglio_trasferimento_progetti x
  union all select 'magazzinieri', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from public.magazzinieri x
  union all select 'materiale', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from public.materiale x
  union all select 'pianificazione', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from public.pianificazione x
  union all select 'pianificazione_materiale', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from public.pianificazione_materiale x
  union all select 'progetti', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from public.progetti x
  union all select 'soci', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from public.soci x
  union all select 'soci_periodi_attivita', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from public.soci_periodi_attivita x
  union all select 'soci_riservati', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from public.soci_riservati x
  union all select 'tipologia_materiale', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from public.tipologia_materiale x
  union all select 'trasferimento_materiale_attivita', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from public.trasferimento_materiale_attivita x
  union all select 'trasferimento_materiale_progetto', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from public.trasferimento_materiale_progetto x
  union all select 'uscite_di_progetto', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from public.uscite_di_progetto x
  -- risultati calcolati: devono coincidere anche loro
  union all select 'giacenze e materiale in giro (vista)', count(*), md5(coalesce(string_agg(x::text, '|' order by x::text), '')) from (select codice_articolo, giacenza, in_giro from public.materiale_v) x
)
select tabella, righe, impronta from t
union all
select '>>> TOTALE (deve essere uguale)', sum(righe), md5(string_agg(impronta, '' order by tabella)) from t
order by 1;
