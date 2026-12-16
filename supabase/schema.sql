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

-- ===== Security hardening (same as supabase/security-update.sql) =====
-- CrushTheQuote security hardening update (idempotent).
-- Run once in Supabase SQL Editor on the existing project. Also appended to
-- schema.sql so fresh installs get the same protections.
-- Fixes: company-membership privilege escalation, public proposal payload
-- leaking costs/margin/private notes, masked-email RPC bypassing the
-- rate-limited Edge Function, plan self-upgrade, approval/view spam.

-- ---------------------------------------------------------------------------
-- 1. Company creation only via atomic RPC. Before this, any signed-in user
--    could insert themselves into ANY company (policy only checked
--    user_id = auth.uid()) and read that company's quotes.
-- ---------------------------------------------------------------------------
drop policy if exists "signed-in users can create companies" on public.companies;
drop policy if exists "users can add themselves as members" on public.company_members;
revoke insert, delete on public.companies from authenticated;
revoke insert, update, delete on public.company_members from authenticated;

create or replace function public.create_company(
  company_name text,
  owner_name text default null,
  company_email text default null,
  company_phone text default null,
  company_city text default null,
  company_country_code text default 'US',
  company_locale text default 'en-US',
  company_currency_code text default 'USD',
  company_trade text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_variable
declare
  new_company_id uuid;
  membership_count integer;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;
  if company_name is null or length(trim(company_name)) = 0 or length(company_name) > 160 then
    raise exception 'invalid company name';
  end if;
  if company_country_code not in ('US', 'BR', 'CA', 'PT', 'ES', 'FR') then
    raise exception 'invalid country';
  end if;
  if company_currency_code not in ('USD', 'BRL', 'EUR', 'CAD') then
    raise exception 'invalid currency';
  end if;
  select count(*) into membership_count
  from public.company_members where user_id = auth.uid();
  if membership_count >= 5 then
    raise exception 'company limit reached';
  end if;

  insert into public.companies (name, owner_name, email, phone, city, country_code, locale, currency_code, trade)
  values (
    trim(company_name),
    left(owner_name, 160),
    left(company_email, 254),
    left(company_phone, 40),
    left(company_city, 160),
    company_country_code,
    left(coalesce(company_locale, 'en-US'), 16),
    company_currency_code,
    left(company_trade, 120)
  )
  returning id into new_company_id;

  insert into public.company_members (company_id, user_id, role)
  values (new_company_id, auth.uid(), 'owner');

  return new_company_id;
end;
$$;
revoke all on function public.create_company(text, text, text, text, text, text, text, text, text) from public, anon;
grant execute on function public.create_company(text, text, text, text, text, text, text, text, text) to authenticated;

-- Members may edit their company profile, but never the billing plan.
create or replace function public.protect_company_plan()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user not in ('service_role', 'postgres', 'supabase_admin') then
    if new.plan is distinct from old.plan or new.id is distinct from old.id then
      raise exception 'plan cannot be changed from the app';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists companies_protect_plan on public.companies;
create trigger companies_protect_plan
  before update on public.companies
  for each row execute function public.protect_company_plan();

-- ---------------------------------------------------------------------------
-- 2. Quote integrity: client must belong to the same company, creator is the
--    signed-in user, payload size capped (photos travel inside payload).
-- ---------------------------------------------------------------------------
create or replace function public.validate_quote_write()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is not null then
    if new.created_by is null then
      new.created_by := auth.uid();
    elsif new.created_by <> auth.uid() and current_user = 'authenticated' then
      raise exception 'created_by must be the signed-in user';
    end if;
  end if;
  if new.client_id is not null and not exists (
    select 1 from public.clients
    where id = new.client_id and company_id = new.company_id
  ) then
    raise exception 'client does not belong to this company';
  end if;
  if pg_column_size(new.payload) > 8388608 then
    raise exception 'quote payload too large';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists quotes_validate_write on public.quotes;
create trigger quotes_validate_write
  before insert or update on public.quotes
  for each row execute function public.validate_quote_write();

-- Proposal link token hashes are always SHA-256 hex.
do $$
begin
  alter table public.proposal_links
    add constraint proposal_links_token_hash_format
    check (token_hash ~ '^[0-9a-f]{64}$') not valid;
exception when duplicate_object then null;
end $$;

-- Profile field sanity (username/phone are used for account recovery).
do $$
begin
  alter table public.profiles
    add constraint profiles_username_format
    check (username is null or username ~ '^[A-Za-z0-9_.-]{3,40}$') not valid;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter table public.profiles
    add constraint profiles_phone_format
    check (phone is null or length(regexp_replace(phone, '\D', '', 'g')) between 8 and 15) not valid;
exception when duplicate_object then null;
end $$;
-- One account per phone number, otherwise the email hint is ambiguous.
do $$
begin
  create unique index profiles_phone_digits_unique_idx
    on public.profiles (regexp_replace(phone, '\D', '', 'g'))
    where phone is not null and length(regexp_replace(phone, '\D', '', 'g')) >= 8;
exception when others then
  raise notice 'profiles phone unique index skipped (duplicate phones?): %', sqlerrm;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Public proposal: whitelist payload, compute totals server-side.
--    Before this, the RPC returned the full synced payload, including unit
--    costs, margin/markup, private notes, client email/phone and activity.
-- ---------------------------------------------------------------------------
create or replace function public.safe_numeric(value jsonb)
returns numeric
language sql
immutable
as $$
  select case
    when value is null or jsonb_typeof(value) <> 'number' then 0
    else (value #>> '{}')::numeric
  end;
$$;
revoke all on function public.safe_numeric(jsonb) from public, anon, authenticated;

create or replace function public.get_public_proposal(proposal_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result jsonb;
  quote_payload jsonb;
  settings_payload jsonb;
  items_payload jsonb;
  direct_cost numeric := 0;
  optional_cost numeric := 0;
  selected_optional_cost numeric := 0;
  contingency_pct numeric;
  tax_pct numeric;
  deposit_pct numeric;
  total_cost numeric;
  price_before_tax numeric;
  sell_factor numeric;
  tax_amount numeric;
  total_amount numeric;
  selected_optional_total numeric;
begin
  if proposal_token is null or length(proposal_token) < 32 or length(proposal_token) > 128 then
    return null;
  end if;

  select
    jsonb_build_object(
      'number', q.number,
      'client_name', q.client_name,
      'project_title', q.project_title,
      'scope', q.scope,
      'inclusions', q.inclusions,
      'exclusions', q.exclusions,
      'status', q.status,
      'currency_code', q.currency_code,
      'valid_until', q.valid_until,
      'company_name', c.name,
      'payload', jsonb_build_object(
        'quote', jsonb_build_object(
          'number', q.payload #> '{quote,number}',
          'clientName', q.payload #> '{quote,clientName}',
          'projectTitle', q.payload #> '{quote,projectTitle}',
          'scope', q.payload #> '{quote,scope}',
          'inclusions', q.payload #> '{quote,inclusions}',
          'exclusions', q.payload #> '{quote,exclusions}',
          'status', q.payload #> '{quote,status}',
          'validUntil', q.payload #> '{quote,validUntil}',
          'currency', q.payload #> '{quote,currency}',
          'paymentTerms', q.payload #> '{quote,paymentTerms}',
          'selectedOptionalIds', coalesce(q.payload #> '{quote,selectedOptionalIds}', '[]'::jsonb),
          'paymentPlan', q.payload #> '{quote,paymentPlan}',
          'paymentSchedule', q.payload #> '{quote,paymentSchedule}',
          'clientView', q.payload #> '{quote,clientView}',
          'photos', coalesce((
            select jsonb_agg(jsonb_build_object(
              'id', photo -> 'id',
              'dataUrl', photo -> 'dataUrl',
              'caption', photo -> 'caption',
              'kind', photo -> 'kind',
              'itemId', photo -> 'itemId'
            ))
            from jsonb_array_elements(
              case when jsonb_typeof(q.payload #> '{quote,photos}') = 'array'
                   then q.payload #> '{quote,photos}' else '[]'::jsonb end
            ) as photo
          ), '[]'::jsonb),
          'items', coalesce((
            select jsonb_agg(jsonb_build_object(
              'id', item -> 'id',
              'category', item -> 'category',
              'description', item -> 'description',
              'quantity', item -> 'quantity',
              'unit', item -> 'unit',
              'optional', coalesce(item -> 'optional', 'false'::jsonb),
              'section', item -> 'section'
            ))
            from jsonb_array_elements(
              case when jsonb_typeof(q.payload #> '{quote,items}') = 'array'
                   then q.payload #> '{quote,items}' else '[]'::jsonb end
            ) as item
          ), '[]'::jsonb)
        ),
        'settings', jsonb_build_object(
          'businessName', q.payload #> '{settings,businessName}',
          'ownerName', q.payload #> '{settings,ownerName}',
          'cityState', q.payload #> '{settings,cityState}',
          'trade', q.payload #> '{settings,trade}',
          'country', q.payload #> '{settings,country}',
          'locale', q.payload #> '{settings,locale}',
          'currency', q.payload #> '{settings,currency}',
          'logoDataUrl', q.payload #> '{settings,logoDataUrl}',
          'proposalFooterText', q.payload #> '{settings,proposalFooterText}',
          'contractClause', q.payload #> '{settings,contractClause}',
          'licenseNumber', q.payload #> '{settings,licenseNumber}',
          'insured', q.payload #> '{settings,insured}',
          'warrantyText', q.payload #> '{settings,warrantyText}',
          'reviewRating', q.payload #> '{settings,reviewRating}',
          'yearsInBusiness', q.payload #> '{settings,yearsInBusiness}'
        )
      ),
      'items', coalesce((
        select jsonb_agg(jsonb_build_object(
          'category', qi.category,
          'description', qi.description,
          'quantity', qi.quantity,
          'unit', qi.unit,
          'optional', qi.optional
        ) order by qi.sort_order)
        from public.quote_items qi
        where qi.quote_id = q.id
      ), '[]'::jsonb)
    ),
    q.payload -> 'quote',
    q.payload -> 'settings'
  into result, quote_payload, settings_payload
  from public.proposal_links pl
  join public.quotes q on q.id = pl.quote_id
  left join public.companies c on c.id = q.company_id
  where pl.token_hash = encode(extensions.digest(proposal_token, 'sha256'), 'hex')
    and pl.revoked_at is null
    and (pl.expires_at is null or pl.expires_at > now())
  limit 1;

  if result is null then
    return null;
  end if;

  -- Totals mirror src/lib/pricing.ts, computed here so costs and margin
  -- never need to reach the client's browser.
  items_payload := case
    when jsonb_typeof(quote_payload -> 'items') = 'array' then quote_payload -> 'items'
    else '[]'::jsonb
  end;

  select
    coalesce(sum(case when coalesce((item ->> 'optional')::boolean, false) then 0
      else greatest(0, public.safe_numeric(item -> 'quantity')) * greatest(0, public.safe_numeric(item -> 'unitCost')) end), 0),
    coalesce(sum(case when coalesce((item ->> 'optional')::boolean, false)
      then greatest(0, public.safe_numeric(item -> 'quantity')) * greatest(0, public.safe_numeric(item -> 'unitCost')) else 0 end), 0),
    coalesce(sum(case when coalesce((item ->> 'optional')::boolean, false)
        and coalesce(quote_payload -> 'selectedOptionalIds', '[]'::jsonb) @> jsonb_build_array(item ->> 'id')
      then greatest(0, public.safe_numeric(item -> 'quantity')) * greatest(0, public.safe_numeric(item -> 'unitCost')) else 0 end), 0)
  into direct_cost, optional_cost, selected_optional_cost
  from jsonb_array_elements(items_payload) as item;

  contingency_pct := least(greatest(public.safe_numeric(quote_payload -> 'contingencyPercent'), 0), 99.99);
  tax_pct := least(greatest(public.safe_numeric(quote_payload -> 'taxPercent'), 0), 99.99);
  deposit_pct := least(greatest(public.safe_numeric(quote_payload -> 'depositPercent'), 0), 99.99);
  total_cost := direct_cost * (1 + contingency_pct / 100);

  if coalesce(quote_payload ->> 'pricingMode', 'margin') = 'markup' then
    price_before_tax := total_cost * (1 + greatest(public.safe_numeric(quote_payload -> 'markupPercent'), 0) / 100);
  else
    price_before_tax := total_cost / (1 - least(greatest(public.safe_numeric(quote_payload -> 'marginPercent'), 0), 99.99) / 100);
  end if;

  sell_factor := case when total_cost > 0 then price_before_tax / total_cost else 1 end;
  tax_amount := price_before_tax * tax_pct / 100;
  total_amount := price_before_tax + tax_amount;
  selected_optional_total := selected_optional_cost
    * (1 + contingency_pct / 100) * sell_factor * (1 + tax_pct / 100);

  result := result || jsonb_build_object('totals', jsonb_build_object(
    'tax_amount', round(tax_amount, 2),
    'total', round(total_amount, 2),
    'deposit_due', round(total_amount * deposit_pct / 100, 2),
    'balance_due', round(total_amount - total_amount * deposit_pct / 100, 2),
    'selected_optional_total', round(selected_optional_total, 2),
    'grand_total', round(total_amount + selected_optional_total, 2)
  ));

  return result;
end;
$$;
revoke all on function public.get_public_proposal(text) from public;
grant execute on function public.get_public_proposal(text) to anon, authenticated;

-- View recording: no event spam from repeated calls with the same token.
create or replace function public.record_proposal_view(proposal_token text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  target_quote_id uuid;
  already_viewed boolean;
begin
  if proposal_token is null or length(proposal_token) < 32 or length(proposal_token) > 128 then
    return false;
  end if;
  select pl.quote_id, q.viewed_at is not null
  into target_quote_id, already_viewed
  from public.proposal_links pl
  join public.quotes q on q.id = pl.quote_id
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

  if not already_viewed and not exists (
    select 1 from public.quote_events
    where quote_id = target_quote_id
      and event_type = 'viewed'
      and created_at > now() - interval '1 hour'
  ) then
    insert into public.quote_events (quote_id, event_type, label)
    values (target_quote_id, 'viewed', 'Client opened the proposal link');
  end if;

  return true;
end;
$$;
revoke all on function public.record_proposal_view(text) from public;
grant execute on function public.record_proposal_view(text) to anon, authenticated;

-- Approval only from a live, undecided status; never overwrite an approval.
create or replace function public.approve_public_proposal(proposal_token text, signer_name text default null)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  target_quote_id uuid;
  clean_signer text := left(nullif(trim(coalesce(signer_name, '')), ''), 120);
begin
  if proposal_token is null or length(proposal_token) < 32 or length(proposal_token) > 128 then
    return false;
  end if;
  select pl.quote_id into target_quote_id
  from public.proposal_links pl
  join public.quotes q on q.id = pl.quote_id
  where pl.token_hash = encode(extensions.digest(proposal_token, 'sha256'), 'hex')
    and pl.revoked_at is null
    and (pl.expires_at is null or pl.expires_at > now())
    and q.status in ('sent', 'viewed', 'follow_up')
    and q.approved_at is null
  limit 1;

  if target_quote_id is null then
    return false;
  end if;

  update public.quotes
  set status = 'approved',
      approved_at = now(),
      viewed_at = coalesce(viewed_at, now()),
      updated_at = now()
  where id = target_quote_id
    and status in ('sent', 'viewed', 'follow_up')
    and approved_at is null;

  if not found then
    return false;
  end if;

  insert into public.quote_events (quote_id, event_type, label, metadata)
  values (
    target_quote_id,
    'approved',
    'Client approved the proposal online',
    jsonb_build_object('signer_name', coalesce(clean_signer, 'Client'))
  );

  return true;
end;
$$;
revoke all on function public.approve_public_proposal(text, text) from public;
grant execute on function public.approve_public_proposal(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Masked email hint: only the rate-limited Edge Function (service role)
--    may call it. Before this, anon could call the RPC directly and bypass
--    rate limiting/Turnstile entirely.
-- ---------------------------------------------------------------------------
revoke all on function public.masked_email_for_phone(text) from public, anon, authenticated;
grant execute on function public.masked_email_for_phone(text) to service_role;

revoke all on public.email_hint_attempts from public, anon, authenticated;
create index if not exists email_hint_attempts_ip_recent_idx
  on public.email_hint_attempts (ip, created_at desc);
create index if not exists email_hint_attempts_phone_recent_idx
  on public.email_hint_attempts (phone, created_at desc);

-- Membership helper is for signed-in RLS checks only.
revoke all on function public.is_company_member(uuid) from public, anon;
grant execute on function public.is_company_member(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Storage: bucket stays public for direct proposal image URLs, but anon
--    can no longer list every object. Owners manage only their own folder.
-- ---------------------------------------------------------------------------
drop policy if exists "proposal assets are public to read" on storage.objects;
drop policy if exists "users read own proposal assets" on storage.objects;
drop policy if exists "users update own proposal assets" on storage.objects;
create policy "users read own proposal assets" on storage.objects
  for select to authenticated
  using (bucket_id = 'proposal-assets' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "users update own proposal assets" on storage.objects
  for update to authenticated
  using (bucket_id = 'proposal-assets' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'proposal-assets' and auth.uid()::text = (storage.foldername(name))[1]);
