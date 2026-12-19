-- CrushTheQuote team accounts: invites, roles, permissions.
-- Paste in Supabase SQL Editor and run once. Safe to run again.

alter table public.company_members add column if not exists permissions jsonb not null default '{}'::jsonb;
alter table public.company_members drop constraint if exists company_members_role_check;
alter table public.company_members add constraint company_members_role_check
  check (role in ('owner', 'admin', 'manager', 'member'));

create table if not exists public.team_invites (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin', 'manager', 'member')),
  permissions jsonb not null default '{}'::jsonb,
  token_hash text not null unique,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  invited_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);
create index if not exists team_invites_company_idx on public.team_invites (company_id, status);
alter table public.team_invites enable row level security;

drop policy if exists "members read team invites" on public.team_invites;
create policy "members read team invites" on public.team_invites
  for select to authenticated
  using (exists (select 1 from public.company_members m
                 where m.company_id = team_invites.company_id and m.user_id = auth.uid()));

grant select on public.team_invites to authenticated;
grant all on public.team_invites to service_role;
grant select on public.company_members to authenticated;
grant all on public.company_members to service_role;

-- Accept an invite: the signed-in user joins the company with the
-- role and permission toggles chosen at invite time.
create or replace function public.accept_team_invite(invite_token text)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  invite public.team_invites%rowtype;
  member_count integer;
  user_email text;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  select email into user_email from auth.users where id = auth.uid();
  select * into invite from public.team_invites
   where token_hash = encode(extensions.digest(invite_token, 'sha256'), 'hex')
     and status = 'pending' and expires_at > now()
   for update;
  if not found then raise exception 'invalid or expired invite'; end if;
  if lower(user_email) <> lower(invite.email) then raise exception 'sign in with the invited email to accept'; end if;
  select count(*) into member_count from public.company_members where company_id = invite.company_id;
  if member_count >= 5 then raise exception 'team limit reached'; end if;
  insert into public.company_members (company_id, user_id, role, permissions, can_view_costs)
  values (invite.company_id, auth.uid(), invite.role, invite.permissions,
          coalesce((invite.permissions->>'seeCosts')::boolean, false))
  on conflict (company_id, user_id) do nothing;
  update public.team_invites set status = 'accepted', accepted_at = now() where id = invite.id;
  return invite.company_id;
end;
$$;
revoke all on function public.accept_team_invite(text) from public, anon;
grant execute on function public.accept_team_invite(text) to authenticated;

create or replace function public.list_team_members()
returns table (user_id uuid, email text, role text, permissions jsonb)
language sql
security definer
set search_path = public
as $$
  select m.user_id, u.email, m.role, m.permissions
  from public.company_members m
  join auth.users u on u.id = m.user_id
  where m.company_id in (select company_id from public.company_members where user_id = auth.uid());
$$;
revoke all on function public.list_team_members() from public, anon;
grant execute on function public.list_team_members() to authenticated;

alter table public.profiles add column if not exists display_name text;
drop function if exists public.list_team_members();
create or replace function public.list_team_members()
returns table (user_id uuid, email text, role text, permissions jsonb, display_name text)
language sql
security definer
set search_path = public
as $$
  select m.user_id, u.email, m.role, m.permissions, p.display_name
  from public.company_members m
  join auth.users u on u.id = m.user_id
  left join public.profiles p on p.user_id = m.user_id
  where m.company_id in (select company_id from public.company_members where user_id = auth.uid());
$$;
revoke all on function public.list_team_members() from public, anon;
grant execute on function public.list_team_members() to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, update on public.companies to authenticated;
grant select, insert, update, delete on public.quotes to authenticated;
drop function if exists public.list_team_members();
create or replace function public.list_team_members()
returns table (user_id uuid, email text, role text, permissions jsonb, display_name text, company_id uuid)
language sql
security definer
set search_path = public
as $$
  select m.user_id, u.email, m.role, m.permissions, p.display_name, m.company_id
  from public.company_members m
  join auth.users u on u.id = m.user_id
  left join public.profiles p on p.user_id = m.user_id
  where m.company_id in (select company_id from public.company_members where user_id = auth.uid());
$$;
revoke all on function public.list_team_members() from public, anon;
grant execute on function public.list_team_members() to authenticated;
drop function if exists public.list_team_members();
create or replace function public.list_team_members()
returns table (user_id uuid, email text, role text, permissions jsonb, display_name text, company_id uuid, company_name text)
language sql
security definer
set search_path = public
as $$
  select m.user_id, u.email, m.role, m.permissions, p.display_name, m.company_id, c.name
  from public.company_members m
  join auth.users u on u.id = m.user_id
  join public.companies c on c.id = m.company_id
  left join public.profiles p on p.user_id = m.user_id
  where m.company_id in (select company_id from public.company_members where user_id = auth.uid());
$$;
revoke all on function public.list_team_members() from public, anon;
grant execute on function public.list_team_members() to authenticated;
alter table public.quotes drop constraint if exists quotes_company_id_number_key;

create table if not exists public.team_messages (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_name text,
  quote_local_id text,
  body text not null,
  created_at timestamptz not null default now()
);
alter table public.team_messages enable row level security;
drop policy if exists "members can read team messages" on public.team_messages;
create policy "members can read team messages" on public.team_messages
  for select using (public.is_company_member(company_id));
drop policy if exists "members can send team messages" on public.team_messages;
create policy "members can send team messages" on public.team_messages
  for insert with check (public.is_company_member(company_id) and sender_id = auth.uid());
grant select, insert on public.team_messages to authenticated;
grant all on public.team_messages to service_role;
alter table public.team_messages add column if not exists recipient_id uuid references auth.users(id) on delete cascade;
alter table public.team_messages add column if not exists read_at timestamptz;
drop policy if exists "recipient can mark read" on public.team_messages;
create policy "recipient can mark read" on public.team_messages
  for update using (recipient_id = auth.uid() or (recipient_id is null and public.is_company_member(company_id)))
  with check (recipient_id = auth.uid() or (recipient_id is null and public.is_company_member(company_id)));
grant update on public.team_messages to authenticated;
alter table public.profiles add column if not exists photo_url text;
drop function if exists public.list_team_members();
create or replace function public.list_team_members()
returns table (user_id uuid, email text, role text, permissions jsonb, display_name text, company_id uuid, company_name text, photo_url text)
language sql security definer set search_path = public as $$
  select m.user_id, u.email, m.role, m.permissions, p.display_name, m.company_id, c.name, p.photo_url
  from public.company_members m
  join auth.users u on u.id = m.user_id
  join public.companies c on c.id = m.company_id
  left join public.profiles p on p.user_id = m.user_id
  where m.company_id in (select company_id from public.company_members where user_id = auth.uid());
$$;
revoke all on function public.list_team_members() from public, anon;
grant execute on function public.list_team_members() to authenticated;
alter table public.team_messages add column if not exists edited_at timestamptz;
alter table public.team_messages add column if not exists deleted_at timestamptz;
drop policy if exists "sender can edit own recent message" on public.team_messages;
create policy "sender can edit own recent message" on public.team_messages
  for update using (sender_id = auth.uid() and created_at > now() - interval '5 minutes')
  with check (sender_id = auth.uid());
alter table public.team_messages add column if not exists attachment_name text;
alter table public.team_messages add column if not exists attachment_type text;
alter table public.team_messages add column if not exists attachment_data text;
drop policy if exists "sender can edit own recent message" on public.team_messages;
create policy "sender can edit own recent message" on public.team_messages
  for update using (sender_id = auth.uid())
  with check (sender_id = auth.uid());
create or replace function public.set_company_locale(new_locale text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.companies c set locale = new_locale
  where c.id in (select company_id from public.company_members where user_id = auth.uid() and role = 'owner');
end;
$$;
revoke all on function public.set_company_locale(text) from public, anon;
grant execute on function public.set_company_locale(text) to authenticated;
