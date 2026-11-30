create table public.current_statuses (
  user_id uuid primary key default auth.uid()
    references auth.users(id) on delete cascade,
  space_id uuid not null default public.current_space_id()
    references public.spaces(id) on delete cascade,
  status text not null check (status in (
    'free_to_talk', 'working', 'busy', 'resting',
    'out_and_about', 'quiet_time', 'long_day', 'going_to_sleep'
  )),
  note text check (char_length(note) <= 140),
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

alter table public.current_statuses enable row level security;

create policy "members can read statuses"
on public.current_statuses for select to authenticated
using (public.is_space_member(space_id));

create policy "people can add their own status"
on public.current_statuses for insert to authenticated
with check (user_id = auth.uid() and public.is_space_member(space_id));

create policy "people can update their own status"
on public.current_statuses for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid() and public.is_space_member(space_id));

create policy "people can clear their own status"
on public.current_statuses for delete to authenticated
using (user_id = auth.uid());

grant select, insert, update, delete on public.current_statuses to authenticated;
