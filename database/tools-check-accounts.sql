select u.email, p.id as profile_id, p.display_name, m.space_id
from auth.users u
left join public.profiles p on p.id = u.id
left join public.space_members m on m.user_id = u.id;
