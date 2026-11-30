grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.spaces to authenticated;
grant select on public.space_members to authenticated;
grant select, insert, update, delete on public.check_ins to authenticated;
