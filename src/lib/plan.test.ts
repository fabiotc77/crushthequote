import { describe, expect, it } from 'vitest'
import type { AppState, CompanySettings, Quote } from '../types'
import { seedState } from '../data/seed'
import {
  applyServerPlan,
  canCreateAnotherQuote,
  effectivePlan,
  planAtLeast,
  planMemberLimit,
  quotesCreatedThisMonth,
  settingsForSync,
  starterLimitReached,
  trialDaysLeft,
  trialState,
  withPlanPreview,
} from './plan'

const NOW = new Date('2026-12-19T12:00:00Z')
const settings = (patch: Partial<CompanySettings> = {}): CompanySettings => ({
  ...seedState.settings,
  onboardingCompleted: true,
  ...patch,
})
const quoteAt = (createdAt: string, patch: Partial<Quote> = {}): Quote => ({
  ...seedState.quotes[0],
  id: `q-${createdAt}-${Math.random()}`,
  createdAt,
  ...patch,
})
const stateWith = (quotes: Quote[], patch: Partial<CompanySettings> = {}): AppState => ({
  ...seedState,
  quotes,
  settings: settings(patch),
})

describe('effectivePlan / trial expiry', () => {
  it('trial unlocks Business during the 15 days', () => {
    const s = settings({
      selectedPlan: 'trial',
      trialStartedAt: '2026-12-10T12:00:00Z',
      trialEndsAt: '2026-12-25T12:00:00Z',
    })
    expect(effectivePlan(s, NOW)).toBe('business')
    expect(trialState(s, NOW)).toBe('active')
    expect(trialDaysLeft(s, NOW)).toBe(6)
  })

  it('expired trial drops to Starter, never stays Business', () => {
    const s = settings({
      selectedPlan: 'trial',
      trialStartedAt: '2026-11-20T12:00:00Z',
      trialEndsAt: '2026-12-05T12:00:00Z',
    })
    expect(effectivePlan(s, NOW)).toBe('starter')
    expect(trialState(s, NOW)).toBe('expired')
    expect(trialDaysLeft(s, NOW)).toBe(0)
    expect(planAtLeast(s, 'pro', NOW)).toBe(false)
  })

  it('trial end derives from start (or choice) + 15 days when end is missing', () => {
    const fromStart = settings({ selectedPlan: 'trial', trialStartedAt: '2026-12-01T12:00:00Z' })
    expect(trialState(fromStart, NOW)).toBe('expired') // ends Dec 16
    const fromChoice = settings({ selectedPlan: 'trial', planSelectedAt: '2026-12-10T12:00:00Z' })
    expect(trialState(fromChoice, NOW)).toBe('active')
  })

  it('trial with no dates does not unlock Business forever', () => {
    expect(effectivePlan(settings({ selectedPlan: 'trial' }), NOW)).toBe('starter')
  })

  it('no plan chosen: Starter after onboarding, Business only for the demo seed', () => {
    expect(effectivePlan(settings({ selectedPlan: undefined }), NOW)).toBe('starter')
    expect(effectivePlan(settings({ selectedPlan: undefined, onboardingCompleted: false }), NOW)).toBe('business')
  })

  it('paid plans pass through; seats are Starter 1, Pro 2, Business 5', () => {
    expect(planMemberLimit(settings({ selectedPlan: 'starter' }), NOW)).toBe(1)
    expect(planMemberLimit(settings({ selectedPlan: 'pro' }), NOW)).toBe(2)
    expect(planMemberLimit(settings({ selectedPlan: 'business' }), NOW)).toBe(5)
    expect(planMemberLimit(settings({
      selectedPlan: 'trial', trialEndsAt: '2026-12-25T12:00:00Z',
    }), NOW)).toBe(5)
  })
})

describe('applyServerPlan (server wins over local edits)', () => {
  it('active server trial overrides a locally edited plan', () => {
    const local = settings({ selectedPlan: 'starter' })
    const merged = applyServerPlan(local, {
      plan: 'starter',
      trialEndsAt: '2026-12-28T00:00:00Z',
      companyCreatedAt: '2026-12-13T00:00:00Z',
    }, NOW)
    expect(merged.selectedPlan).toBe('trial')
    expect(effectivePlan(merged, NOW)).toBe('business')
  })

  it('expired trial + server starter demotes a locally saved Business preview', () => {
    const local = settings({ selectedPlan: 'business' })
    const merged = applyServerPlan(local, {
      plan: 'starter',
      trialEndsAt: '2026-12-01T00:00:00Z',
      companyCreatedAt: '2026-11-16T00:00:00Z',
    }, NOW)
    expect(merged.selectedPlan).toBe('starter')
    expect(effectivePlan(merged, NOW)).toBe('starter')
  })

  it('before the Fase 2 SQL, trial window falls back to company creation + 15d', () => {
    const merged = applyServerPlan(settings({ selectedPlan: 'business' }), {
      plan: 'starter',
      trialEndsAt: null,
      companyCreatedAt: '2026-12-16T00:00:00Z',
    }, NOW)
    expect(merged.selectedPlan).toBe('trial')
    expect(trialDaysLeft(merged, NOW)).toBe(12)
  })

  it('server paid plan applies after the trial', () => {
    const merged = applyServerPlan(settings({ selectedPlan: 'trial' }), {
      plan: 'pro',
      trialEndsAt: '2026-12-01T00:00:00Z',
      companyCreatedAt: '2026-11-16T00:00:00Z',
    }, NOW)
    expect(merged.selectedPlan).toBe('pro')
    expect(planMemberLimit(merged, NOW)).toBe(2)
  })

  it('unknown server plan values fall back to Starter', () => {
    const merged = applyServerPlan(settings({ selectedPlan: 'business' }), {
      plan: 'enterprise',
      trialEndsAt: '2026-12-01T00:00:00Z',
    }, NOW)
    expect(merged.selectedPlan).toBe('starter')
  })
})

describe('Starter monthly limit', () => {
  const tenThisMonth = Array.from({ length: 10 }, (_, i) =>
    quoteAt(`2026-12-${String(i + 1).padStart(2, '0')}T10:00:00`))

  it('counts by creation month only', () => {
    const state = stateWith([
      ...tenThisMonth,
      quoteAt('2026-11-30T10:00:00'),
      quoteAt('2027-01-01T10:00:00'),
    ], { selectedPlan: 'starter' })
    expect(quotesCreatedThisMonth(state, NOW)).toBe(10)
  })

  it('archived quotes still count (no archive bypass)', () => {
    const state = stateWith(
      tenThisMonth.map((quote) => ({ ...quote, archived: true })),
      { selectedPlan: 'starter' },
    )
    expect(starterLimitReached(state, NOW)).toBe(true)
    expect(canCreateAnotherQuote(state, NOW)).toBe(false)
  })

  it('9 this month still allows one more; Pro/trial are unlimited', () => {
    expect(canCreateAnotherQuote(
      stateWith(tenThisMonth.slice(0, 9), { selectedPlan: 'starter' }), NOW,
    )).toBe(true)
    expect(canCreateAnotherQuote(
      stateWith(tenThisMonth, { selectedPlan: 'pro' }), NOW,
    )).toBe(true)
    expect(canCreateAnotherQuote(
      stateWith(tenThisMonth, { selectedPlan: 'trial', trialEndsAt: '2026-12-25T00:00:00Z' }), NOW,
    )).toBe(true)
  })

  it('expired trial is Starter and hits the limit', () => {
    const state = stateWith(tenThisMonth, {
      selectedPlan: 'trial', trialEndsAt: '2026-12-05T00:00:00Z',
    })
    expect(canCreateAnotherQuote(state, NOW)).toBe(false)
  })
})

describe('preview never persists or syncs as the real plan', () => {
  it('withPlanPreview gates as the previewed plan without mutating settings', () => {
    const real = settings({ selectedPlan: 'starter' })
    const preview = withPlanPreview(real, 'business', NOW)
    expect(effectivePlan(preview, NOW)).toBe('business')
    expect(real.selectedPlan).toBe('starter')
    expect(withPlanPreview(real, null, NOW)).toBe(real)
  })

  it('settingsForSync strips every plan/trial field', () => {
    const synced = settingsForSync(settings({
      selectedPlan: 'business',
      billingPeriod: 'monthly',
      planSelectedAt: '2026-12-19T00:00:00Z',
      trialStartedAt: '2026-12-19T00:00:00Z',
      trialEndsAt: '2027-01-03T00:00:00Z',
    }))
    expect(synced.selectedPlan).toBeUndefined()
    expect(synced.billingPeriod).toBeUndefined()
    expect(synced.planSelectedAt).toBeUndefined()
    expect(synced.trialStartedAt).toBeUndefined()
    expect(synced.trialEndsAt).toBeUndefined()
    expect(synced.businessName).toBe(seedState.settings.businessName)
  })
})
