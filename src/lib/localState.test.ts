import { beforeEach, describe, expect, it } from 'vitest'
import {
  LEGACY_STORAGE_KEY,
  chooseActiveMembership,
  hasTeamMemberHistory,
  loadScopedState,
  rememberTeamMembership,
  scopedStateKey,
  type MembershipRow,
} from './localState'
import { seedState } from '../data/seed'
import type { AppState } from '../types'

function stateFor(accountId?: string): AppState {
  return {
    ...seedState,
    settings: {
      ...seedState.settings,
      businessName: 'Big Alpha',
      onboardingCompleted: true,
      onboardingAccountId: accountId,
    },
  }
}

describe('chooseActiveMembership', () => {
  const rows: MembershipRow[] = [
    { user_id: 'u1', company_id: 'company-b', company_name: 'Other Team', role: 'member' },
    { user_id: 'u1', company_id: 'company-a', company_name: 'My Company', role: 'owner' },
  ]

  it('prefers the company the user owns over a team they joined', () => {
    expect(chooseActiveMembership(rows)?.company_id).toBe('company-a')
  })

  it('honours a persisted preference when still a member', () => {
    expect(chooseActiveMembership(rows, 'company-b')?.company_id).toBe('company-b')
    expect(chooseActiveMembership(rows, 'company-gone')?.company_id).toBe('company-a')
  })

  it('is deterministic regardless of row order', () => {
    const shuffled = [...rows].reverse()
    expect(chooseActiveMembership(shuffled)?.company_id).toBe('company-a')
    const twoTeams: MembershipRow[] = [
      { user_id: 'u1', company_id: 'c2', company_name: 'Beta', role: 'manager' },
      { user_id: 'u1', company_id: 'c1', company_name: 'Alpha', role: 'manager' },
    ]
    expect(chooseActiveMembership(twoTeams)?.company_id).toBe('c1')
    expect(chooseActiveMembership([...twoTeams].reverse())?.company_id).toBe('c1')
  })

  it('returns null without memberships', () => {
    expect(chooseActiveMembership([])).toBeNull()
  })
})

describe('loadScopedState migration', () => {
  beforeEach(() => window.localStorage.clear())

  it('migrates the legacy state to its owner account and removes the shared key', () => {
    window.localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(stateFor('owner-1')))
    const { state, migrated } = loadScopedState(window.localStorage, 'owner-1', 'company-a', { isOwner: true })
    expect(migrated).toBe(true)
    expect(state?.settings.businessName).toBe('Big Alpha')
    expect(window.localStorage.getItem(LEGACY_STORAGE_KEY)).toBeNull()
    expect(window.localStorage.getItem(scopedStateKey('owner-1', 'company-a'))).toBeTruthy()
  })

  it('never hands the legacy state to a different account', () => {
    window.localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(stateFor('owner-1')))
    const { state, migrated } = loadScopedState(window.localStorage, 'member-2', 'company-a', { isOwner: false })
    expect(state).toBeNull()
    expect(migrated).toBe(false)
    // Legacy copy stays put for its real owner.
    expect(window.localStorage.getItem(LEGACY_STORAGE_KEY)).toBeTruthy()
  })

  it('migrates an unclaimed completed state only for the company owner', () => {
    window.localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(stateFor(undefined)))
    expect(loadScopedState(window.localStorage, 'member-2', 'company-a', { isOwner: false }).state).toBeNull()
    expect(loadScopedState(window.localStorage, 'owner-1', 'company-a', { isOwner: true }).migrated).toBe(true)
  })

  it('keeps accounts and companies in separate keys', () => {
    window.localStorage.setItem(scopedStateKey('owner-1', 'company-a'), JSON.stringify(stateFor('owner-1')))
    expect(loadScopedState(window.localStorage, 'owner-1', 'company-b', { isOwner: true }).state).toBeNull()
    expect(loadScopedState(window.localStorage, 'other-9', 'company-a', { isOwner: false }).state).toBeNull()
    expect(loadScopedState(window.localStorage, 'owner-1', 'company-a', { isOwner: true }).state).toBeTruthy()
  })
})

describe('team member history', () => {
  beforeEach(() => window.localStorage.clear())

  it('remembers non-owner memberships only', () => {
    rememberTeamMembership(window.localStorage, 'u1', [
      { user_id: 'u1', company_id: 'c1', role: 'owner' },
    ])
    expect(hasTeamMemberHistory(window.localStorage, 'u1')).toBe(false)
    rememberTeamMembership(window.localStorage, 'u1', [
      { user_id: 'u1', company_id: 'c2', role: 'member' },
    ])
    expect(hasTeamMemberHistory(window.localStorage, 'u1')).toBe(true)
    expect(hasTeamMemberHistory(window.localStorage, 'someone-else')).toBe(false)
  })
})
