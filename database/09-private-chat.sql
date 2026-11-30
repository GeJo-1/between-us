create table public.messages (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null default public.current_space_id()
    references public.spaces(id) on delete cascade,
  sender_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  body text check (char_length(body) <= 4000),
  reply_to uuid references public.messages(id) on delete set null,
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  check (deleted_at is not null or char_length(btrim(coalesce(body, ''))) > 0)
);

create index messages_timeline on public.messages (space_id, created_at desc);

alter table public.messages enable row level security;

create policy "members can read messages"
on public.messages for select to authenticated
using (public.is_space_member(space_id));

create policy "people can send their own messages"
on public.messages for insert to authenticated
with check (
  sender_id = auth.uid()
  and public.is_space_member(space_id)
  and (
    reply_to is null
    or exists (
      select 1 from public.messages m
      where m.id = messages.reply_to and m.space_id = messages.space_id
    )
  )
);

create policy "people can edit their own messages"
on public.messages for update to authenticated
using (sender_id = auth.uid())
with check (sender_id = auth.uid());

grant select, insert, update on public.messages to authenticated;

create or replace function public.messages_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.sender_id is distinct from old.sender_id
     or new.space_id is distinct from old.space_id
     or new.created_at is distinct from old.created_at
     or new.reply_to is distinct from old.reply_to then
    raise exception 'That part of a message cannot be changed';
  end if;

  if old.deleted_at is not null then
    raise exception 'Deleted messages cannot be changed';
  end if;

  if new.deleted_at is not null then
    new.body := null;
    return new;
  end if;

  if new.body is distinct from old.body then
    if now() - old.created_at > interval '15 minutes' then
      raise exception 'Messages can only be edited for 15 minutes';
    end if;
    new.edited_at := now();
  end if;

  return new;
end;
$$;

create trigger messages_guard_trg
before update on public.messages
for each row execute function public.messages_guard();

create table public.message_reactions (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  space_id uuid not null default public.current_space_id()
    references public.spaces(id) on delete cascade,
  kind text not null check (kind in ('heart', 'laugh', 'like', 'cheer', 'sad')),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id)
);

alter table public.message_reactions enable row level security;

create policy "members can read reactions"
on public.message_reactions for select to authenticated
using (public.is_space_member(space_id));

create policy "people can react"
on public.message_reactions for insert to authenticated
with check (
  user_id = auth.uid()
  and public.is_space_member(space_id)
  and exists (
    select 1 from public.messages m
    where m.id = message_reactions.message_id
      and m.space_id = message_reactions.space_id
  )
);

create policy "people can change their reaction"
on public.message_reactions for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid() and public.is_space_member(space_id));

create policy "people can remove their reaction"
on public.message_reactions for delete to authenticated
using (user_id = auth.uid());

grant select, insert, update, delete on public.message_reactions to authenticated;

alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.message_reactions;
