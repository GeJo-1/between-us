create or replace function public.is_space_member(target_space uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.space_members
    where space_id = target_space and user_id = auth.uid()
  );
$$;

create policy "members can see their space"
on public.spaces for select to authenticated
using (public.is_space_member(id));

create policy "members can see who is in their space"
on public.space_members for select to authenticated
using (public.is_space_member(space_id));

create policy "people can see their own and their partner's profile"
on public.profiles for select to authenticated
using (
  id = auth.uid()
  or exists (
    select 1
    from public.space_members a
    join public.space_members b on a.space_id = b.space_id
    where a.user_id = auth.uid() and b.user_id = profiles.id
  )
);

create policy "people can edit only their own profile"
on public.profiles for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());
