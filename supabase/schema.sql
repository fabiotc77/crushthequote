-- CrushTheQuote production database draft
-- Target: Supabase Postgres with Auth + Row Level Security.
-- This file is a design draft for the alpha. Review and test migrations before production use.

create extension if not exists pgcrypto;

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_name text,
  email text,
  phone text,
  city text,
  region text,
  country_code text not null default 'US',
  locale text not null default 'en-US',
  currency_code text not null default 'USD',
  trade text,
  default_margin_percent numeric(6,2) not null default 38,
  default_tax_percent numeric(6,3) not null default 0,
  default_deposit_percent numeric(6,2) not null default 40,
  proposal_validity_days integer not null default 14,
  plan text not null default 'starter' check (plan in ('starter', 'pro', 'business')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.company_members (
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'admin', 'member')),
  can_view_costs boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  email text,
  phone text,
  address text,
  city text,
  region text,
  postal_code text,
  country_code text not null default 'US',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  number text not null,
  client_name text not null,
  client_email text,
  client_phone text,
  property_type text not null default 'residential'
    check (property_type in ('residential', 'commercial', 'industrial')),
  job_address text,
  project_title text not null,
  scope text,
  inclusions text,
  exclusions text,
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'viewed', 'follow_up', 'approved', 'lost')),
  pricing_mode text not null default 'margin' check (pricing_mode in ('margin', 'markup')),
  margin_percent numeric(6,2) not null default 38,
  markup_percent numeric(8,2) not null default 60,
  contingency_percent numeric(6,2) not null default 5,
  tax_percent numeric(6,3) not null default 0,
  deposit_percent numeric(6,2) not null default 40,
  payment_terms text,
  private_notes text,
  lost_reason text check (
    lost_reason is null or lost_reason in (
      'price', 'timing', 'competitor', 'no_response', 'scope', 'other'
    )
  ),
  currency_code text not null default 'USD',
  locale text not null default 'en-US',
  valid_until timestamptz,
  sent_at timestamptz,
  viewed_at timestamptz,
  follow_up_at timestamptz,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  local_id text,
  payload jsonb not null default '{}'::jsonb,
  unique (company_id, number)
);

-- Local alpha ids (e.g. 'quote-...') map 1:1 to a row per company so the
-- browser app can upsert by local_id while the uuid stays the primary key.
create unique index quotes_company_local_id_idx
  on public.quotes (company_id, local_id);

create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  category text not null check (category in ('materials', 'labor', 'other')),
  description text not null,
  quantity numeric(12,3) not null default 1 check (quantity >= 0),
  unit text not null default 'lot',
  unit_cost numeric(14,2) not null default 0 check (unit_cost >= 0),
  optional boolean not null default false,
  selected_by_client boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.quote_events (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  label text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Public proposal links should use a random token and a server-side/RPC lookup.
-- Do not expose quotes or quote_items directly to anonymous users.
create table public.proposal_links (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index clients_company_id_idx on public.clients(company_id);
create index quotes_company_status_idx on public.quotes(company_id, status);
create index quotes_company_follow_up_idx on public.quotes(company_id, follow_up_at);
create index quote_items_quote_id_idx on public.quote_items(quote_id, sort_order);
create index quote_events_quote_id_idx on public.quote_events(quote_id, created_at desc);
create index proposal_links_quote_id_idx on public.proposal_links(quote_id);

alter table public.companies enable row level security;
alter table public.company_members enable row level security;
alter table public.clients enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_items enable row level security;
alter table public.quote_events enable row level security;
alter table public.proposal_links enable row level security;

create or replace function public.is_company_member(target_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.company_members
    where company_id = target_company_id
      and user_id = auth.uid()
  );
$$;

create policy "signed-in users can create companies"
on public.companies for insert
with check (auth.uid() is not null);

create policy "members can read their companies"
on public.companies for select
using (public.is_company_member(id));

create policy "members can update their companies"
on public.companies for update
using (public.is_company_member(id))
with check (public.is_company_member(id));

create policy "users can add themselves as members"
on public.company_members for insert
with check (user_id = auth.uid());

create policy "members can read memberships"
on public.company_members for select
using (public.is_company_member(company_id));

create policy "members can manage clients"
on public.clients for all
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

create policy "members can manage quotes"
on public.quotes for all
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

create policy "members can manage quote items"
on public.quote_items for all
using (
  exists (
    select 1 from public.quotes
    where quotes.id = quote_items.quote_id
      and public.is_company_member(quotes.company_id)
  )
)
with check (
  exists (
    select 1 from public.quotes
    where quotes.id = quote_items.quote_id
      and public.is_company_member(quotes.company_id)
  )
);

create policy "members can manage quote events"
on public.quote_events for all
using (
  exists (
    select 1 from public.quotes
    where quotes.id = quote_events.quote_id
      and public.is_company_member(quotes.company_id)
  )
)
with check (
  exists (
    select 1 from public.quotes
    where quotes.id = quote_events.quote_id
      and public.is_company_member(quotes.company_id)
  )
);

create policy "members can manage proposal links"
on public.proposal_links for all
using (
  exists (
    select 1 from public.quotes
    where quotes.id = proposal_links.quote_id
      and public.is_company_member(quotes.company_id)
  )
)
with check (
  exists (
    select 1 from public.quotes
    where quotes.id = proposal_links.quote_id
      and public.is_company_member(quotes.company_id)
  )
);

-- Public proposal lookup by unguessable token. Token is stored hashed server-side.
-- Returns the full synced payload ({ quote, settings }) when present so the
-- public page renders exactly what the contractor saved, plus the core
-- columns and line items as a fallback for rows created outside the app.
create or replace function public.get_public_proposal(proposal_token text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'number', q.number,
    'client_name', q.client_name,
    'project_title', q.project_title,
    'scope', q.scope,
    'inclusions', q.inclusions,
    'exclusions', q.exclusions,
    'status', q.status,
    'currency_code', q.currency_code,
    'valid_until', q.valid_until,
    'payload', q.payload,
    'company_name', c.name,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'category', qi.category,
        'description', qi.description,
        'quantity', qi.quantity,
        'unit', qi.unit,
        'unit_cost', qi.unit_cost,
        'optional', qi.optional
      ) order by qi.sort_order)
      from public.quote_items qi
      where qi.quote_id = q.id
    ), '[]'::jsonb)
  )
  from public.proposal_links pl
  join public.quotes q on q.id = pl.quote_id
  left join public.companies c on c.id = q.company_id
  where pl.token_hash = encode(extensions.digest(proposal_token, 'sha256'), 'hex')
    and pl.revoked_at is null
    and (pl.expires_at is null or pl.expires_at > now())
  limit 1;
$$;
grant execute on function public.get_public_proposal(text) to anon, authenticated;

-- Records that the client opened the public link: stamps viewed_at, moves
-- sent/follow_up -> viewed, and logs an event. Idempotent per token+minute
-- is handled client-side; here we only stamp the first view of a status.
create or replace function public.record_proposal_view(proposal_token text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  target_quote_id uuid;
begin
  select pl.quote_id into target_quote_id
  from public.proposal_links pl
  where pl.token_hash = encode(extensions.digest(proposal_token, 'sha256'), 'hex')
    and pl.revoked_at is null
    and (pl.expires_at is null or pl.expires_at > now())
  limit 1;

  if target_quote_id is null then
    return false;
  end if;

  update public.quotes
  set viewed_at = coalesce(viewed_at, now()),
      status = case when status in ('sent', 'follow_up') then 'viewed' else status end,
      updated_at = now()
  where id = target_quote_id;

  insert into public.quote_events (quote_id, event_type, label)
  values (target_quote_id, 'viewed', 'Client opened the proposal link');

  return true;
end;
$$;
grant execute on function public.record_proposal_view(text) to anon, authenticated;

-- Client approval from the public link. Stamps approved_at and logs who signed.
create or replace function public.approve_public_proposal(proposal_token text, signer_name text default null)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  target_quote_id uuid;
begin
  select pl.quote_id into target_quote_id
  from public.proposal_links pl
  where pl.token_hash = encode(extensions.digest(proposal_token, 'sha256'), 'hex')
    and pl.revoked_at is null
    and (pl.expires_at is null or pl.expires_at > now())
  limit 1;

  if target_quote_id is null then
    return false;
  end if;

  update public.quotes
  set status = 'approved',
      approved_at = now(),
      viewed_at = coalesce(viewed_at, now()),
      updated_at = now()
  where id = target_quote_id;

  insert into public.quote_events (quote_id, event_type, label, metadata)
  values (
    target_quote_id,
    'approved',
    'Client approved the proposal online',
    jsonb_build_object('signer_name', coalesce(nullif(trim(signer_name), ''), 'Client'))
  );

  return true;
end;
$$;
grant execute on function public.approve_public_proposal(text, text) to anon, authenticated;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  phone text,
  created_at timestamptz not null default now()
);
create index if not exists profiles_phone_idx on public.profiles (regexp_replace(phone, '\D', '', 'g'));
alter table public.profiles enable row level security;
create policy "users manage own profile" on public.profiles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Returns only a masked email hint for a phone number. Add rate limiting/captcha before public launch.
create or replace function public.masked_email_for_phone(phone_number text)
returns text
language sql
stable
security definer
set search_path = public, auth
as $$
  select
    left(split_part(u.email, '@', 1), 2) || '***' ||
    right(split_part(u.email, '@', 1), 1) || '@' ||
    left(split_part(u.email, '@', 2), 1) || '***.' ||
    split_part(split_part(u.email, '@', 2), '.', 2)
  from public.profiles p
  join auth.users u on u.id = p.user_id
  where regexp_replace(coalesce(p.phone, ''), '\D', '', 'g') = regexp_replace(phone_number, '\D', '', 'g')
  limit 1;
$$;
grant execute on function public.masked_email_for_phone(text) to anon, authenticated;

-- Public proposal assets (logos/photos). Files live under <user_id>/...
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proposal-assets', 'proposal-assets', true, 2097152, array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

create policy "proposal assets are public to read" on storage.objects
  for select using (bucket_id = 'proposal-assets');
create policy "users upload own proposal assets" on storage.objects
  for insert with check (bucket_id = 'proposal-assets' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "users delete own proposal assets" on storage.objects
  for delete using (bucket_id = 'proposal-assets' and auth.uid()::text = (storage.foldername(name))[1]);

create table if not exists public.email_hint_attempts (
  id uuid primary key default gen_random_uuid(),
  ip text not null,
  phone text not null,
  created_at timestamptz not null default now()
);
create index if not exists email_hint_attempts_recent_idx on public.email_hint_attempts (created_at desc);
alter table public.email_hint_attempts enable row level security;
-- No public policies: only the Edge Function service role reads/writes attempts.

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.companies, public.company_members, public.clients, public.quotes, public.quote_items, public.quote_events, public.proposal_links, public.profiles to authenticated;
