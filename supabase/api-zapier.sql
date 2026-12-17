-- CrushTheQuote API + Zapier webhooks (Business plan)
-- Run once in Supabase SQL Editor. Safe to re-run.

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null default 'API key',
  key_hash text not null unique,
  key_prefix text not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);

create table if not exists public.webhook_endpoints (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  url text not null,
  events text[] not null default array['quote.approved','quote.sent','quote.created'],
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists api_keys_company_idx on public.api_keys(company_id);
create index if not exists webhook_endpoints_company_idx on public.webhook_endpoints(company_id);

alter table public.api_keys enable row level security;
alter table public.webhook_endpoints enable row level security;

drop policy if exists "members can manage api keys" on public.api_keys;
create policy "members can manage api keys"
on public.api_keys for all
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

drop policy if exists "members can manage webhook endpoints" on public.webhook_endpoints;
create policy "members can manage webhook endpoints"
on public.webhook_endpoints for all
using (public.is_company_member(company_id))
with check (public.is_company_member(company_id));

grant select, insert, update, delete on public.api_keys to authenticated;
grant select, insert, update, delete on public.webhook_endpoints to authenticated;
grant all on public.api_keys to service_role;
grant all on public.webhook_endpoints to service_role;
grant select on public.quotes to service_role;
