-- =====================================================================
-- Utenti della demo. Da eseguire dopo dati_demo.sql.
-- Prima crea due utenti in Supabase > Authentication > Users > Add user
-- (spunta "Auto Confirm User"), per esempio:
--   demo-admin@example.org, demo-utente@example.org e demo-magazziniere@example.org
-- Cambia qui sotto le due email se hai usato indirizzi diversi.
-- =====================================================================
insert into public.profili_utenti (user_id, ruolo)
select id, 'admin' from auth.users where email = 'demo-admin@example.org'
on conflict (user_id) do update set ruolo = 'admin';

insert into public.profili_utenti (user_id, ruolo)
select id, 'utente' from auth.users where email = 'demo-utente@example.org'
on conflict (user_id) do update set ruolo = 'utente';

insert into public.profili_utenti (user_id, ruolo)
select id, 'utente' from auth.users where email = 'demo-magazziniere@example.org'
on conflict (user_id) do update set ruolo = 'utente';

update public.profili_utenti set id_socio = null
where user_id in (select id from auth.users where email in ('demo-admin@example.org','demo-utente@example.org','demo-magazziniere@example.org'));

-- collega gli account a tre soci della demo: il magazziniere e' un socio inserito tra i magazzinieri
update public.profili_utenti set id_socio = (select min(id_socio) from public.soci)
where user_id = (select id from auth.users where email = 'demo-admin@example.org');
update public.profili_utenti set id_socio = (select id_socio from public.soci order by id_socio offset 1 limit 1)
where user_id = (select id from auth.users where email = 'demo-magazziniere@example.org');
update public.profili_utenti set id_socio = (select id_socio from public.soci order by id_socio offset 2 limit 1)
where user_id = (select id from auth.users where email = 'demo-utente@example.org');

-- l'avvio guidato non serve nella demo
update public.configurazione_gruppo set avvio_completato = true, nome_gruppo = 'Gruppo Demo' where id = 1;

select u.email, p.ruolo, p.id_socio
from public.profili_utenti p join auth.users u on u.id = p.user_id order by 2, 1;
