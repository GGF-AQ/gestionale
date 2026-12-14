-- =====================================================================
-- Utenti della demo. Da eseguire dopo dati_demo.sql.
-- Prima crea due utenti in Supabase > Authentication > Users > Add user
-- (spunta "Auto Confirm User"), per esempio:
--   demo-admin@example.org   e   demo-utente@example.org
-- Cambia qui sotto le due email se hai usato indirizzi diversi.
-- =====================================================================
insert into public.profili_utenti (user_id, ruolo)
select id, 'admin' from auth.users where email = 'demo-admin@example.org'
on conflict (user_id) do update set ruolo = 'admin';

insert into public.profili_utenti (user_id, ruolo)
select id, 'utente' from auth.users where email = 'demo-utente@example.org'
on conflict (user_id) do update set ruolo = 'utente';

-- collega i due account a due soci della demo
update public.profili_utenti set id_socio = (select min(id_socio) from public.soci)
where user_id = (select id from auth.users where email = 'demo-admin@example.org');
update public.profili_utenti set id_socio = (select id_socio from public.soci order by id_socio offset 1 limit 1)
where user_id = (select id from auth.users where email = 'demo-utente@example.org');

-- l'avvio guidato non serve nella demo
update public.configurazione_gruppo set avvio_completato = true, nome_gruppo = 'Gruppo Demo' where id = 1;

select u.email, p.ruolo, p.id_socio
from public.profili_utenti p join auth.users u on u.id = p.user_id order by 2, 1;
