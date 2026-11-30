with new_space as (
  insert into public.spaces (name) values ('Between Us') returning id
)
insert into public.space_members (space_id, user_id)
select new_space.id, u.id from new_space, auth.users u;

update public.profiles set display_name = 'Gerald'
where id = (select id from auth.users where email = 'gerald@betweenus.app');

update public.profiles set display_name = 'Nafisah'
where id = (select id from auth.users where email = 'nafisah@betweenus.app');
