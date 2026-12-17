import type { AppState, CompanySettings, SelectedPlan } from '../types'

export type EffectivePlan = 'starter' | 'pro' | 'business'

/** Trial unlocks Business. No plan chosen yet (legacy/demo) also sees everything. */
export function effectivePlan(settings: CompanySettings): EffectivePlan {
  if (settings.selectedPlan === 'starter') return 'starter'
  if (settings.selectedPlan === 'pro') return 'pro'
  return 'business'
}

export function planAtLeast(settings: CompanySettings, minimum: EffectivePlan): boolean {
  const rank: Record<EffectivePlan, number> = { starter: 1, pro: 2, business: 3 }
  return rank[effectivePlan(settings)] >= rank[minimum]
}

export const STARTER_MONTHLY_QUOTE_LIMIT = 10

export function quotesCreatedThisMonth(state: AppState, now = new Date()): number {
  return state.quotes.filter((quote) => {
    const created = new Date(quote.createdAt)
    return created.getFullYear() === now.getFullYear() && created.getMonth() === now.getMonth()
  }).length
}

export function starterLimitReached(state: AppState): boolean {
  return effectivePlan(state.settings) === 'starter'
    && quotesCreatedThisMonth(state) >= STARTER_MONTHLY_QUOTE_LIMIT
}

export const PLAN_LABELS: Record<SelectedPlan, string> = {
  trial: 'Trial (Business)',
  starter: 'Starter',
  pro: 'Pro',
  business: 'Business',
}
