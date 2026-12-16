# CrushTheQuote online phase (free tier)

Goal: one-click proposal sending with no user configuration.

## Stack
- Frontend: Cloudflare Pages or Vercel free tier
- Auth/database/storage: Supabase Free
- Transactional email: Resend free tier (PDF attachment + secure proposal link)
- WhatsApp: wa.me deep link with message + proposal link (no API cost)
- SMS: device SMS deep link initially; server SMS only as paid add-on later
- Domain: crushthequote.com (to register), app subdomain + proposal links

## Flow
1. Contractor clicks Send proposal.
2. Server creates/reuses secure proposal link token.
3. Server emails client from CrushTheQuote domain, display name = contractor company, reply-to = contractor email, PDF attached, proposal link in body.
4. WhatsApp/SMS buttons open contractor's own apps with message + same link.
5. Client opens link, views, selects options, approves/signs or requests changes.
6. Contractor gets viewed/approved status in dashboard.

## Needed accounts (owner approval before signup)
- Domain registrar
- Supabase
- Cloudflare or Vercel
- Resend

## Code progress (2026-12-15 evening slice)

Done in code (not yet connected to live accounts):
- `src/lib/quoteSync.ts`: when signed in, mirrors quotes to Supabase
  `quotes` table upserted by (company_id, local_id), full quote+settings in
  `payload`; no-op without env vars/session, so the local alpha is unchanged.
- Public proposal page `/p/:token` now renders the full saved proposal
  (scope, inclusions/exclusions, items, totals, cash price + free-text
  second option, deposit/balance, photos, footer) in the contractor's
  language/currency, and records the view once per session.
- `supabase/schema.sql`: added `quotes.local_id` + `payload`, company/member
  insert policies, extended `get_public_proposal` (payload + items + company),
  new `record_proposal_view(token)` (viewed_at + status viewed + event) and
  `approve_public_proposal(token, signer_name)` (approved_at + event).
- Auth: optional TOTP 2FA settings UI, forgot-password by email, and
  forgot-email by phone showing only a masked hint (rate-limit/captcha
  still required before public launch).
- Proposal links on send (`src/lib/proposalLinks.ts`): generates a random
  32-byte token, stores only its SHA-256 hex hash in `proposal_links`
  (matching the SQL `digest()` lookup), revokes previous links for the
  quote, expires at the end of the proposal validity date, and appends
  the `/p/<token>` URL to the WhatsApp/email/SMS/Gmail message. The
  ready-to-send message panel has an "Add proposal link" button doing the
  same. No-op (null) without Supabase config or a signed-in user, so the
  local alpha is unchanged. Tests: 13 passed.

Also done in code (2026-12-15 night slices, tests 13 passed, build OK):
- Server email (`supabase/functions/send-proposal-email`): requires a signed-in
  user with access to the quote, sends via Resend with PDF attached + secure
  link, reply-to the company email, records the event and marks the quote sent.
- Login wired to the app: sign-up with email/password/username/phone (phone
  saved on the profile for the masked-email hint), persistent session, landing
  on the dashboard after sign-in, sign-out in Settings, optional TOTP 2FA in
  Settings when online is configured. No-op in the local alpha.
- Image storage (`src/lib/storage.ts`): logo/photos upload to the
  `proposal-assets` bucket under the user's own folder (2 MB limit, public
  read, own-folder write/delete policies in `schema.sql`); falls back to the
  local data URL in the alpha.

Still pending before beta:
- Create free accounts (Supabase/Cloudflare/Resend) with owner approval
- Apply schema.sql in Supabase and set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY / VITE_APP_URL
- Rate-limit/captcha on masked-email lookup
- Domain registered by Fábio himself; then point DNS / deploy to Cloudflare Pages

## E-mail pelo servidor
- Botão aparece quando online configurado.
- Edge Function exige usuário logado e acesso ao orçamento via RLS.
- Envia via Resend com PDF anexado e link seguro, registra evento e marca enviado.

## Onboarding pós-confirmação e planos (2026-12-16)
- Conta logada nova (ou conta diferente da que concluiu onboarding neste navegador) passa por perguntas curtas e depois escolha de plano antes do app.
- Free Trial: US$0 por 15 dias com Business completo liberado, sem cartão. Depois, assina plano pago ou para de usar.
- Planos pagos exibidos: Starter US$9.99/mês ou US$99/ano, Pro US$14.99/mês ou US$149/ano, Business US$29.99/mês ou US$299/ano.
- Por enquanto `selectedPlan`, `billingPeriod`, `planSelectedAt`, `trialStartedAt` e `trialEndsAt` ficam nas settings locais. Não há cobrança nem auto-upgrade no Supabase; amanhã a API de pagamento deve criar assinatura/trial autoritativos no servidor e só então liberar plano pago.
