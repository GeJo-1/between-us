create or replace function public.current_space_id()
returns uuid
language sql
security definer
set search_path = ''
stable
as $$
  select space_id from public.space_members
  where user_id = auth.uid()
  limit 1;
$$;

create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null default public.current_space_id()
    references public.spaces(id) on delete cascade,
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  mood text not null check (mood in (
    'happy', 'good', 'okay', 'tired', 'stressed',
    'overwhelmed', 'sad', 'excited', 'grateful'
  )),
  energy smallint check (energy between 1 and 5),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);

create index check_ins_lookup
on public.check_ins (space_id, user_id, created_at desc);

alter table public.check_ins enable row level security;

create policy "members can read check-ins"
on public.check_ins for select to authenticated
using (public.is_space_member(space_id));

create policy "people can add their own check-ins"
on public.check_ins for insert to authenticated
with check (user_id = auth.uid() and public.is_space_member(space_id));

create policy "people can edit their own check-ins"
on public.check_ins for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid() and public.is_space_member(space_id));

create policy "people can delete their own check-ins"
on public.check_ins for delete to authenticated
using (user_id = auth.uid());
