import type { AppState } from '../types'

/**
 * Per-account local state (audit 2026-12-19, Fase 3).
 *
 * Before this, every account on the same browser shared one localStorage
 * key, so signing in as another user (or another company) inherited the
 * previous account's quotes and settings. State now lives under a key
 * scoped by user + company. The legacy shared key is migrated exactly
 * once, and only into the account it belongs to, so the current owner's
 * data is never lost and never handed to somebody else.
 */

export const LEGACY_STORAGE_KEY = 'crushthequote-alpha-v1'

export function scopedStateKey(userId: string, companyId: string): string {
  return `${LEGACY_STORAGE_KEY}:${userId}:${companyId}`
}

export function activeCompanyKey(userId: string): string {
  return `ctq-active-company-${userId}`
}

export function wasMemberKey(userId: string): string {
  return `ctq-was-team-member-${userId}`
}

export function profileNameKey(userId: string): string {
  return `ctq-profile-name-${userId}`
}

export interface MembershipRow {
  user_id: string
  company_id?: string
  company_name?: string
  role: string
  permissions?: Record<string, boolean>
}

const ROLE_RANK: Record<string, number> = { owner: 0, admin: 1, manager: 2, member: 3 }

/**
 * Which company is active when a user belongs to more than one.
 * A persisted preference wins; otherwise the company the user OWNS comes
 * first (the old code preferred a non-owner membership, so an owner who
 * was also invited elsewhere could never reach their own company).
 * Ties break deterministically by company name, then id, so the choice
 * is stable across browsers and reloads.
 */
export function chooseActiveMembership(
  rows: MembershipRow[],
  preferredCompanyId?: string | null,
): MembershipRow | null {
  const mine = rows.filter((row) => row.company_id)
  if (mine.length === 0) return null
  if (preferredCompanyId) {
    const preferred = mine.find((row) => row.company_id === preferredCompanyId)
    if (preferred) return preferred
  }
  return [...mine].sort((a, b) => {
    const rank = (ROLE_RANK[a.role] ?? 4) - (ROLE_RANK[b.role] ?? 4)
    if (rank !== 0) return rank
    const name = (a.company_name ?? '').localeCompare(b.company_name ?? '')
    if (name !== 0) return name
    return (a.company_id ?? '').localeCompare(b.company_id ?? '')
  })[0]
}

export function parseStoredState(raw: string | null): AppState | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as AppState
    if (parsed.version !== 1 || !Array.isArray(parsed.quotes) || !parsed.settings) return null
    return parsed
  } catch {
    return null
  }
}

/**
 * Load this account+company's local state, migrating the legacy shared
 * state when — and only when — it belongs to this account:
 * - it records this user as the onboarding account, or
 * - it has no recorded account, onboarding was completed, and this user
 *   owns the active company (the pre-account owner case).
 * A member signing in on the owner's browser never inherits the legacy
 * state. Migration copies first and only then removes the legacy key,
 * so a failed write loses nothing.
 */
export function loadScopedState(
  storage: Storage,
  userId: string,
  companyId: string,
  options: { isOwner: boolean },
): { state: AppState | null; migrated: boolean } {
  const key = scopedStateKey(userId, companyId)
  const scoped = parseStoredState(storage.getItem(key))
  if (scoped) return { state: scoped, migrated: false }

  const legacy = parseStoredState(storage.getItem(LEGACY_STORAGE_KEY))
  if (!legacy) return { state: null, migrated: false }
  const belongsToUser = legacy.settings.onboardingAccountId === userId
  const unclaimedOwnerState = !legacy.settings.onboardingAccountId
    && legacy.settings.onboardingCompleted === true
    && options.isOwner
  if (!belongsToUser && !unclaimedOwnerState) return { state: null, migrated: false }

  try {
    storage.setItem(key, JSON.stringify(legacy))
    if (parseStoredState(storage.getItem(key))) {
      storage.removeItem(LEGACY_STORAGE_KEY)
    }
  } catch {
    // Quota/serialization failure: keep the legacy copy untouched and
    // still hand the state to this session so nothing is lost.
  }
  return { state: legacy, migrated: true }
}

/** Remember that this account joined a team as a non-owner. */
export function rememberTeamMembership(storage: Storage, userId: string, rows: MembershipRow[]): void {
  try {
    if (rows.some((row) => row.role !== 'owner')) {
      storage.setItem(wasMemberKey(userId), '1')
    }
  } catch { /* storage unavailable: server-side trap still applies */ }
}

/**
 * True when this account has a history of being a team member (joined via
 * invite / completed a member profile) — used to stop a removed member
 * from auto-creating a fresh company and becoming its owner.
 */
export function hasTeamMemberHistory(storage: Storage, userId: string): boolean {
  try {
    return storage.getItem(wasMemberKey(userId)) === '1'
      || storage.getItem(`ctq-profile-done-${userId}`) === '1'
  } catch {
    return false
  }
}

export function readActiveCompanyPreference(storage: Storage, userId: string): string | null {
  try {
    return storage.getItem(activeCompanyKey(userId))
  } catch {
    return null
  }
}

export function persistActiveCompanyPreference(storage: Storage, userId: string, companyId: string): void {
  try {
    storage.setItem(activeCompanyKey(userId), companyId)
  } catch { /* ignore */ }
}
