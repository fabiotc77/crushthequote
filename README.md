# CrushTheQuote Alpha

**Price it. Send it. Close it.**

CrushTheQuote is a lean web app for small US contractors to price jobs with visible profit, send professional proposals, follow up at the right time and close more of the opportunities they already have. It is not a lead-generation tool and not a full CRM.

## Alpha status

This alpha is a functional front-end product prototype with realistic demo data and browser persistence.

Included:

- First-access setup for language, country and workspace currency (USD, BRL, EUR or CAD)
- Today dashboard with follow-up queue, open pipeline, viewed quotes and close rate
- Quote pipeline with search and status filters
- Four-step quote builder: client/project, costs, price/terms, review
- Materials, labor and other costs with labeled quantity, unit, unit-cost and item-total fields
- Gross-margin and markup pricing modes
- Contingency, tax, deposit and payment terms
- Optional add-ons priced into the customer proposal
- Internal profit visibility that customers never see
- Customer proposal preview with approve, request changes and decline actions
- Print / save-as-PDF proposal view
- Generated proposal PDF attachment with WhatsApp, email and SMS sharing; native file share when supported, otherwise PDF download plus prefilled message
- Predefined selectors for quantity and common percentages instead of typing small numbers
- Follow-up dates and ready-to-copy follow-up messages
- Lost-reason capture and recovery playbooks
- Duplicate quotes
- Business settings and pricing defaults
- Full English, Português (BR), Español, Français (France) and Français (Québec) language list, including demo content, proposal and follow-up messages; first access detects the device language
- Country, locale and currency fields prepared for Canada and Europe
- JSON export and demo reset

Not connected yet:

- User accounts and multi-user workspaces
- Supabase persistence
- Public proposal links
- Real email/SMS sending
- Payments/subscriptions
- File/photo uploads
- Custom domain

Alpha data is stored in `localStorage` under `crushthequote-alpha-v1`.

## Run locally

```bash
npm install
npm run dev
```

## Verify

```bash
npm test
npm run build
npm run lint
```

## Architecture

- React + TypeScript + Vite
- `src/lib/pricing.ts` contains the pricing engine and tests
- `src/types.ts` defines the product data model
- `src/data/seed.ts` contains demo contractor data
- `supabase/schema.sql` is the first draft of the production database and row-level-security model

Production direction:

1. Supabase Auth, Postgres and Storage
2. Public, tokenized proposal pages
3. Transactional email
4. Stripe billing
5. Hosted frontend on a custom domain after the name/domain decision is finalized

## Pricing principles

- Gross margin and markup are calculated separately.
- Contingency is included in cost before margin/markup.
- Tax is applied after the pre-tax selling price.
- Optional add-ons use the same contingency, margin and tax logic.
- Customer proposals show selling prices, never contractor costs or profit.
