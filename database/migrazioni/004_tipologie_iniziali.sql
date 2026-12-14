-- =====================================================================
-- Gestionale Speleo - 004 - Tipologie di articoli di uso comune
-- Per i progetti gia' installati: aggiunge le tipologie che mancano
-- (quelle gia' presenti non vengono toccate). Si puo' eseguire piu' volte.
-- Le installazioni nuove le ricevono gia' da 001_installazione.sql.
-- =====================================================================
insert into public.tipologia_materiale(codice_tipologia, tipologia) values ('NCRACC', 'Ancoraggio acciaio'), ('NCRACI', 'Ancoraggio acciaio inox'), ('NCRALL', 'Ancoraggio alluminio'), ('CRRFSS', 'Carrucola flange fisse'), ('DPICSC', 'Casco'), ('CRDDNM', 'Corda dinamica'), ('CRDSTT', 'Corda statica'), ('CDNKVL', 'Cordino in kevlar'), ('DPICRL', 'Croll'), ('DPIDSC', 'Discensore'), ('FTTNYL', 'Fettuccia in nylon'), ('DPIFRN', 'Freno discensore'), ('DPIMBR', 'Imbrago'), ('DPILNG', 'Longe'), ('DPIMNG', 'Maniglia'), ('MSCACC', 'Moschettone acciaio'), ('MSCALL', 'Moschettone alluminio'), ('DPIPDL', 'Pedale'), ('SCCTBL', 'Sacco tubolare')
on conflict (codice_tipologia) do nothing;

select count(*) as tipologie_presenti from public.tipologia_materiale;
