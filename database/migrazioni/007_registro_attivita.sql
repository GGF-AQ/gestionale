-- 007 - Registro delle attivita' (solo admin) (GGFAQ)
--
-- Registra in automatico chi ha inserito, modificato o eliminato cosa, e quando.
--  * Compatto: per le modifiche salva solo i campi cambiati (valore prima e dopo).
--  * Dati personali dei soci (email, telefono, nascita): salva solo i NOMI dei campi toccati, mai i valori.
--  * Le righe piu' vecchie di 2 anni vengono eliminate in automatico.
--  * Solo gli admin possono leggerlo. Nessuno puo' modificarlo o cancellarlo dall'app.
--  * Gli accessi (login) non sono registrati.
-- Non cancella dati esistenti. Si puo' rieseguire senza danni. Eseguire PRIMA di pubblicare la nuova versione dell'app.

create table if not exists public.registro_attivita (
  id         bigint generated always as identity primary key,
  quando     timestamptz not null default now(),
  user_id    uuid,
  utente     text,
  tabella    text not null,
  azione     text not null check (azione in ('inserimento', 'modifica', 'eliminazione', 'gestione_utenze')),
  riga_id    text,
  riassunto  text,
  dettagli   jsonb
);

create index if not exists registro_attivita_quando_idx on public.registro_attivita (quando desc);
create index if not exists registro_attivita_tabella_idx on public.registro_attivita (tabella);

alter table public.registro_attivita enable row level security;

drop policy if exists lettura on public.registro_attivita;
create policy lettura on public.registro_attivita for select to authenticated
  using ((select private.is_admin()));

-- nessuna policy di inserimento/modifica/eliminazione: scrivono solo i controlli automatici (e la funzione utenze)
revoke all on public.registro_attivita from anon, authenticated;
grant select on public.registro_attivita to authenticated;

create or replace function private.registra_modifica() returns trigger
  language plpgsql security definer
  set search_path to ''
as $$
declare
  v_pk      text := tg_argv[0];
  v_cols    text[] := string_to_array(coalesce(tg_argv[1], ''), ',');
  v_rumore  text[] := array['label_socio', 'numero_per_giacenza', 'numero_per_in_giro', 'anno_progetto', 'modificata_il'];
  v_uid     uuid := (select auth.uid());
  v_new     jsonb;
  v_old     jsonb;
  v_riga    jsonb;
  v_det     jsonb;
  v_azione  text;
  v_utente  text;
  v_riass   text;
begin
  begin
    if tg_op = 'INSERT' then
      v_new := to_jsonb(new);
      v_riga := v_new;
      v_azione := 'inserimento';
      v_det := jsonb_strip_nulls(v_new) - v_rumore;
    elsif tg_op = 'UPDATE' then
      v_new := to_jsonb(new);
      v_old := to_jsonb(old);
      v_riga := v_new;
      v_azione := 'modifica';
      select coalesce(jsonb_object_agg(n.key, jsonb_build_object('da', v_old -> n.key, 'a', n.value)), '{}'::jsonb)
        into v_det
        from jsonb_each(v_new) n
       where v_old -> n.key is distinct from n.value
         and n.key <> all (v_rumore);
      if v_det = '{}'::jsonb then
        return coalesce(new, old);  -- nessun cambiamento reale
      end if;
    else
      v_old := to_jsonb(old);
      v_riga := v_old;
      v_azione := 'eliminazione';
      v_det := jsonb_strip_nulls(v_old) - v_rumore;
    end if;

    -- dati personali dei soci: solo i nomi dei campi, mai i valori
    if tg_table_name = 'soci_riservati' then
      v_det := jsonb_build_object('dati_riservati', (select coalesce(jsonb_agg(k), '[]'::jsonb) from jsonb_object_keys(v_det) k));
    end if;

    select string_agg(nullif(v_riga ->> c.col, ''), ' · ' order by c.ord)
      into v_riass
      from unnest(v_cols) with ordinality as c(col, ord);
    if tg_table_name = 'soci_riservati' then
      v_riass := 'dati riservati del socio ' || (v_riga ->> 'id_socio');
    end if;

    select coalesce(s.label_socio, p.ruolo)
      into v_utente
      from public.profili_utenti p
      left join public.soci s on s.id_socio = p.id_socio
     where p.user_id = v_uid;
    if v_utente is null then
      v_utente := coalesce((select u.email from auth.users u where u.id = v_uid), 'Sistema / SQL');
    end if;

    insert into public.registro_attivita (user_id, utente, tabella, azione, riga_id, riassunto, dettagli)
    values (v_uid, v_utente, tg_table_name, v_azione, v_riga ->> v_pk, v_riass, v_det);

    -- pulizia: ogni tanto elimina le righe piu' vecchie di 2 anni
    if random() < 0.01 then
      delete from public.registro_attivita where quando < now() - interval '2 years';
    end if;
  exception when others then
    -- il registro non deve mai bloccare il lavoro degli utenti
    raise warning 'registro_attivita: %', sqlerrm;
  end;
  return coalesce(new, old);
end;
$$;

do $$
declare
  t record;
begin
  for t in
    select * from (values
      ('attivita',                         'id_attivita',                              'data_attivita,tipo_attivita,topos_attivita'),
      ('progetti',                         'id_progetto',                              'data_inizio_progetto,tipo_progetto,topos_progetto'),
      ('uscite_di_progetto',               'id_uscita',                                'data_uscita,tipo_uscita,topos_uscita'),
      ('soci',                             'id_socio',                                 'cognome,nome'),
      ('soci_riservati',                   'id_socio',                                 ''),
      ('soci_periodi_attivita',            'id_periodo',                               'id_socio,anno_inizio,anno_fine'),
      ('carico_scarico_magazzino',         'id_carico_scarico_materiale',              'carico_scarico,codice_articolo'),
      ('materiale',                        'codice_articolo',                          'codice_articolo,marca,modello'),
      ('tipologia_materiale',              'codice_tipologia',                         'codice_tipologia,tipologia'),
      ('magazzinieri',                     'id_magazziniere',                          'id_socio,attivo'),
      ('dettaglio_trasferimento_attivita', 'id_dettaglio_attivita',                    'ingresso_uscita,codice_articolo,pezzi_consegnati,pezzi_restituiti'),
      ('dettaglio_trasferimento_progetti', 'id_dettaglio_progetto',                    'ingresso_uscita,codice_articolo,pezzi_consegnati,pezzi_restituiti'),
      ('trasferimento_materiale_attivita', 'id_trasferimento_materiale_attivita',      'id_attivita'),
      ('trasferimento_materiale_progetto', 'id_trasferimento_materiale_progetto',      'id_progetto'),
      ('pianificazione',                   'id_pianificazione',                        'data_inizio,tipo,topos,stato'),
      ('pianificazione_materiale',         'id_riga',                                  'codice_articolo,quantita'),
      ('configurazione_gruppo',            'id',                                       'nome_app'),
      ('configurazione_permessi',          'chiave',                                   'chiave,livello')
    ) as x(tabella, pk, colonne)
  loop
    execute format('drop trigger if exists registro_attivita_trg on public.%I', t.tabella);
    execute format(
      'create trigger registro_attivita_trg after insert or update or delete on public.%I for each row execute function private.registra_modifica(%L, %L)',
      t.tabella, t.pk, t.colonne);
  end loop;
end $$;
