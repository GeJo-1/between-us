insert into public.messages (space_id, sender_id, body, created_at)
select
  (select id from public.spaces limit 1),
  (select id from auth.users where email = 'gerald@betweenus.app'),
  'Test message ' || g,
  now() - (g || ' minutes')::interval
from generate_series(1, 80) g;
