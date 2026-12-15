-- =====================================================================
-- Trova tutti i punti in cui compare un socio "segnaposto"
-- (per esempio «Altro, esterno gruppo») per sostituirlo con la persona vera.
-- Non modifica nulla.
--
-- COME SI USA
--  1) Cambia le due parole tra apici qui sotto, se il tuo segnaposto
--     si chiama diversamente (si cerca nell'etichetta "Cognome, Nome").
--  2) Esegui nel SQL Editor. In basso a destra dei risultati c'e'
--     il pulsante per scaricare il CSV.
--  3) Nella colonna ospite_reale scrivi a mano chi era presente.
-- =====================================================================
with segnaposto as (
  select id_socio, label_socio
  from public.soci
  where label_socio ilike '%altro%' and label_socio ilike '%esterno%'      -- <- modifica qui
),
righe as (
  select 'attivita' as tipo_record, a.id_attivita as id_record, a.data_attivita as data,
         a.tipo_attivita as tipo, a.topos_attivita as luogo, a.descrizione_attivita as descrizione,
         null::text as progetto,
         concat_ws(' + ',
           case when s.id_socio = any(a.id_partecipanti) then 'partecipante' end,
           case when a.id_socio = s.id_socio then 'compilatore' end,
           case when a.organizzatore = s.label_socio then 'organizzatore' end) as ruolo,
         a.organizzatore, array_to_string(a.soci_partecipanti, '; ') as partecipanti,
         array_to_string(a.ospiti_partecipanti, '; ') as ospiti_gia_inseriti, a.note
  from public.attivita a join segnaposto s
    on s.id_socio = any(a.id_partecipanti) or a.id_socio = s.id_socio or a.organizzatore = s.label_socio
  union all
  select 'progetto', p.id_progetto, p.data_inizio_progetto, p.tipo_progetto, p.topos_progetto, p.descrizione_progetto,
         null,
         concat_ws(' + ',
           case when s.id_socio = any(p.id_partecipanti) then 'partecipante' end,
           case when p.id_socio = s.id_socio then 'compilatore' end,
           case when p.organizzatore = s.label_socio then 'organizzatore' end),
         p.organizzatore, array_to_string(p.soci_partecipanti, '; '),
         array_to_string(p.ospiti_partecipanti, '; '), p.note
  from public.progetti p join segnaposto s
    on s.id_socio = any(p.id_partecipanti) or p.id_socio = s.id_socio or p.organizzatore = s.label_socio
  union all
  select 'uscita di progetto', u.id_uscita, u.data_uscita, u.tipo_uscita, u.topos_uscita, u.descrizione_uscita,
         (select pv.label_progetto from public.progetti_v pv where pv.id_progetto = u.progetto_padre),
         concat_ws(' + ',
           case when s.id_socio = any(u.id_partecipanti) then 'partecipante' end,
           case when u.id_socio = s.id_socio then 'compilatore' end,
           case when u.organizzatore = s.label_socio then 'organizzatore' end),
         u.organizzatore, array_to_string(u.soci_partecipanti, '; '),
         array_to_string(u.ospiti_partecipanti, '; '), u.note
  from public.uscite_di_progetto u join segnaposto s
    on s.id_socio = any(u.id_partecipanti) or u.id_socio = s.id_socio or u.organizzatore = s.label_socio
  union all
  select 'pianificazione', z.id_pianificazione, z.data_inizio, z.tipo, z.topos, z.descrizione,
         null,
         concat_ws(' + ',
           case when s.id_socio = any(z.id_partecipanti) then 'partecipante' end,
           case when z.id_socio = s.id_socio then 'compilatore' end,
           case when z.organizzatore = s.label_socio then 'organizzatore' end),
         z.organizzatore, array_to_string(z.soci_partecipanti, '; '),
         array_to_string(z.ospiti_partecipanti, '; '), z.note
  from public.pianificazione z join segnaposto s
    on s.id_socio = any(z.id_partecipanti) or z.id_socio = s.id_socio or z.organizzatore = s.label_socio
  union all
  select 'trasferimento materiale (attivita)', t.id_trasferimento_materiale_attivita, a.data_attivita, a.tipo_attivita, a.topos_attivita, null,
         null, 'ha prelevato il materiale', null, null, null, null
  from public.trasferimento_materiale_attivita t
  join segnaposto s on t.id_socio = s.id_socio
  left join public.attivita a on a.id_attivita = t.id_attivita
  union all
  select 'trasferimento materiale (progetto)', t.id_trasferimento_materiale_progetto, p.data_inizio_progetto, p.tipo_progetto, p.topos_progetto, null,
         null, 'ha prelevato il materiale', null, null, null, null
  from public.trasferimento_materiale_progetto t
  join segnaposto s on t.id_socio = s.id_socio
  left join public.progetti p on p.id_progetto = t.id_progetto
)
select tipo_record, id_record, data, tipo, luogo, descrizione, progetto, ruolo,
       organizzatore, partecipanti, ospiti_gia_inseriti, note,
       ''::text as ospite_reale
from righe
order by data desc nulls last, tipo_record;
