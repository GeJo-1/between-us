create table public.affection_events (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null default public.current_space_id()
    references public.spaces(id) on delete cascade,
  sender_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  kind text not null check (kind in (
    'thinking_of_you', 'hug', 'kiss', 'miss_you', 'proud_of_you',
    'appreciate_you', 'good_luck', 'sleep_well', 'you_got_this'
  )),
  created_at timestamptz not null default now()
);

create index affection_events_lookup
on public.affection_events (space_id, created_at desc);

alter table public.affection_events enable row level security;

create policy "members can read affection"
on public.affection_events for select to authenticated
using (public.is_space_member(space_id));

create policy "people can send their own affection"
on public.affection_events for insert to authenticated
with check (sender_id = auth.uid() and public.is_space_member(space_id));

create policy "people can delete their own affection"
on public.affection_events for delete to authenticated
using (sender_id = auth.uid());

grant select, insert, delete on public.affection_events to authenticated;
