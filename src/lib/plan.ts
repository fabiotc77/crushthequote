import type { AppState, CompanySettings, SelectedPlan } from '../types'

export type EffectivePlan = 'starter' | 'pro' | 'business'

export const TRIAL_DAYS = 15
export const STARTER_MONTHLY_QUOTE_LIMIT = 10
/** Seats per plan, everywhere: Starter 1, Pro 2, Business 5. */
export const PLAN_MEMBER_LIMITS: Record<EffectivePlan, number> = {
  starter: 1,
  pro: 2,
  business: 5,
}

const DAY_MS = 86400000

function parseDate(value?: string): Date | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/**
 * When the 15-day trial ends, from the strongest date we have:
 * explicit trialEndsAt, else trialStartedAt + 15d, else the day the
 * trial plan was chosen + 15d. Null when no trial date is known.
 */
export function trialEndsAt(settings: CompanySettings): Date | null {
  const explicit = parseDate(settings.trialEndsAt)
  if (explicit) return explicit
  const started = parseDate(settings.trialStartedAt)
    ?? (settings.selectedPlan === 'trial' ? parseDate(settings.planSelectedAt) : null)
  return started ? new Date(started.getTime() + TRIAL_DAYS * DAY_MS) : null
}

export type TrialState = 'none' | 'active' | 'expired'

export function trialState(settings: CompanySettings, now = new Date()): TrialState {
  if (settings.selectedPlan !== 'trial') return 'none'
  const ends = trialEndsAt(settings)
  // A trial with no known start/end cannot be proven active: it does
  // not unlock Business forever (that was the audit hole). Onboarding
  // always stamps the dates, and the server stamps them too.
  if (!ends) return 'expired'
  return ends.getTime() > now.getTime() ? 'active' : 'expired'
}

export function trialDaysLeft(settings: CompanySettings, now = new Date()): number | null {
  if (settings.selectedPlan !== 'trial') return null
  const ends = trialEndsAt(settings)
  if (!ends) return 0
  return Math.max(0, Math.ceil((ends.getTime() - now.getTime()) / DAY_MS))
}

/**
 * The plan that actually gates features right now.
 * - starter/pro/business: as selected (server value wins when loaded,
 *   see applyServerPlan; a local choice is only payment intent until
 *   Stripe exists, and the server copy overrides it on load).
 * - trial: Business while the 15 days run, Starter after they expire.
 * - nothing chosen: Business only for the pre-onboarding demo seed;
 *   a completed workspace with no plan is Starter, never Business.
 */
export function effectivePlan(settings: CompanySettings, now = new Date()): EffectivePlan {
  switch (settings.selectedPlan) {
    case 'starter':
      return 'starter'
    case 'pro':
      return 'pro'
    case 'business':
      return 'business'
    case 'trial':
      return trialState(settings, now) === 'active' ? 'business' : 'starter'
    default:
      return settings.onboardingCompleted ? 'starter' : 'business'
  }
}

export function planAtLeast(
  settings: CompanySettings,
  minimum: EffectivePlan,
  now = new Date(),
): boolean {
  const rank: Record<EffectivePlan, number> = { starter: 1, pro: 2, business: 3 }
  return rank[effectivePlan(settings, now)] >= rank[minimum]
}

export function planMemberLimit(settings: CompanySettings, now = new Date()): number {
  return PLAN_MEMBER_LIMITS[effectivePlan(settings, now)]
}

/** Quotes created in the current calendar month (archived ones count:
 *  archiving must not reopen the Starter limit). */
export function quotesCreatedThisMonth(state: AppState, now = new Date()): number {
  return state.quotes.filter((quote) => {
    const created = parseDate(quote.createdAt)
    return created !== null
      && created.getFullYear() === now.getFullYear()
      && created.getMonth() === now.getMonth()
  }).length
}

export function starterLimitReached(state: AppState, now = new Date()): boolean {
  return effectivePlan(state.settings, now) === 'starter'
    && quotesCreatedThisMonth(state, now) >= STARTER_MONTHLY_QUOTE_LIMIT
}

/**
 * Single gate for EVERY way a new quote comes into existence: New
 * quote (desktop + mobile +), duplicate, own template, ready-made
 * template and change order all create a quote in the current month
 * and count toward the Starter limit. Editing an existing quote
 * never goes through here.
 */
export function canCreateAnotherQuote(state: AppState, now = new Date()): boolean {
  return !starterLimitReached(state, now)
}

export interface ServerPlan {
  /** companies.plan — only ever changed server-side (Stripe later). */
  plan?: string | null
  /** companies.trial_ends_at (Fase 2 SQL); may be absent before it runs. */
  trialEndsAt?: string | null
  /** companies.created_at — trial window fallback before the SQL runs. */
  companyCreatedAt?: string | null
}

/**
 * Fold the server's plan/trial into local settings. The server is the
 * source of truth: a locally edited selectedPlan (or an old preview
 * saved by the previous build) never survives a load. While the trial
 * window runs the workspace is on trial (Business); after it, the
 * server plan applies — Starter by default, so an expired trial
 * drops to Starter instead of staying Business.
 */
export function applyServerPlan(
  settings: CompanySettings,
  server: ServerPlan,
  now = new Date(),
): CompanySettings {
  const serverTrialEnd = parseDate(server.trialEndsAt ?? undefined)
    ?? (() => {
      const created = parseDate(server.companyCreatedAt ?? undefined)
      return created ? new Date(created.getTime() + TRIAL_DAYS * DAY_MS) : null
    })()
  if (serverTrialEnd && serverTrialEnd.getTime() > now.getTime()) {
    return {
      ...settings,
      selectedPlan: 'trial',
      trialStartedAt: new Date(serverTrialEnd.getTime() - TRIAL_DAYS * DAY_MS).toISOString(),
      trialEndsAt: serverTrialEnd.toISOString(),
    }
  }
  const plan: SelectedPlan = server.plan === 'pro' || server.plan === 'business'
    ? server.plan
    : 'starter'
  return {
    ...settings,
    selectedPlan: plan,
    ...(serverTrialEnd ? { trialEndsAt: serverTrialEnd.toISOString() } : {}),
  }
}

/**
 * Settings as they may travel to the server inside a quote payload:
 * plan/trial fields are stripped so a local choice or preview can
 * never sync as if it were the company's real plan. The server plan
 * lives in companies.plan / trial_ends_at only.
 */
export function settingsForSync(settings: CompanySettings): CompanySettings {
  const {
    selectedPlan: _plan,
    billingPeriod: _billing,
    planSelectedAt: _selectedAt,
    trialStartedAt: _trialStart,
    trialEndsAt: _trialEnd,
    ...rest
  } = settings
  return rest
}

/**
 * Session-only plan preview (owner, from Settings): returns display
 * settings gated as the previewed plan without touching the real
 * settings object, so nothing about the preview is persisted or
 * synced. Previewing 'trial' shows Business, like the real trial.
 */
export function withPlanPreview(
  settings: CompanySettings,
  preview: SelectedPlan | null,
  now = new Date(),
): CompanySettings {
  if (!preview) return settings
  if (preview === 'trial') {
    return {
      ...settings,
      selectedPlan: 'trial',
      trialStartedAt: now.toISOString(),
      trialEndsAt: new Date(now.getTime() + TRIAL_DAYS * DAY_MS).toISOString(),
    }
  }
  return { ...settings, selectedPlan: preview }
}

export const PLAN_LABELS: Record<SelectedPlan, string> = {
  trial: 'Trial (Business)',
  starter: 'Starter',
  pro: 'Pro',
  business: 'Business',
}
