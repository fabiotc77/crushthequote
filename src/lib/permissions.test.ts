import { describe, expect, it } from 'vitest'
import {
  approvedBySuperior,
  canApproveQuote,
  canDeleteQuote,
  canEditQuote,
  canManageSettings,
  canRemoveMember,
  canSendQuote,
  canUseIntegrations,
  effectivePermissions,
  invitableRoles,
  needsInternalApproval,
  resolveAccess,
  sanitizeInvitePermissions,
  visiblePermissionKeys,
  type Access,
} from './permissions'
import { ROLE_PRESETS } from '../components/TeamView'
import type { CompanySettings, Quote, TeamPermissions } from '../types'

const settings = (selectedPlan: CompanySettings['selectedPlan']): CompanySettings => ({
  businessName: 'Big Alpha', ownerName: 'Fabio', email: '', phone: '', cityState: '',
  trade: '', country: 'US', locale: 'en-US', currency: 'USD', defaultMarginPercent: 38,
  defaultTaxPercent: 0, defaultDepositPercent: 40, proposalValidityDays: 14, selectedPlan,
  onboardingCompleted: true,
  trialEndsAt: new Date(Date.now() + 86400000).toISOString(),
})

const quote = (patch: Partial<Quote> = {}): Quote => ({
  id: 'q1', number: 'CTQ-1', clientName: 'Client', clientEmail: '', clientPhone: '',
  propertyType: 'residential', address: '', projectTitle: 'Job', scope: '', inclusions: '',
  exclusions: '', status: 'draft', createdAt: '', updatedAt: '', validUntil: '', items: [],
  pricingMode: 'margin', marginPercent: 38, markupPercent: 60, contingencyPercent: 5,
  taxPercent: 0, depositPercent: 40, paymentTerms: '', notes: '', selectedOptionalIds: [],
  activity: [], ...patch,
})

const access = (role: string, permissions?: Partial<TeamPermissions>, userId = 'u1', userName = 'Binho'): Access =>
  resolveAccess({ membership: { role, permissions }, membershipReady: true, userId, userName, local: false })

const owner = access('owner', undefined, 'owner1', 'Fabio')
const member = access('member', ROLE_PRESETS.member, 'binho1', 'Binho da Silva')
const manager = access('manager', ROLE_PRESETS.manager, 'mgr1', 'Maria Manager')
const admin = access('admin', ROLE_PRESETS.admin, 'adm1', 'Ana Admin')

describe('membership loading is fail-closed', () => {
  it('never treats a loading membership as owner', () => {
    const loading = resolveAccess({ membership: null, membershipReady: false, userId: 'x', userName: '', local: false })
    expect(loading.isOwner).toBe(false)
    expect(Object.values(loading.permissions).every((value) => value === false)).toBe(true)
    expect(canManageSettings(loading)).toBe(false)
    expect(canSendQuote(loading, quote())).toBe(false)
  })
  it('local demo and brand-new accounts are owners', () => {
    expect(resolveAccess({ membership: null, membershipReady: false, userId: null, userName: '', local: true }).isOwner).toBe(true)
    expect(resolveAccess({ membership: null, membershipReady: true, userId: 'new', userName: '', local: false }).isOwner).toBe(true)
  })
  it('unknown roles get nothing', () => {
    expect(Object.values(effectivePermissions('superuser', ROLE_PRESETS.admin)).every((v) => !v)).toBe(true)
  })
})

describe('role hard caps', () => {
  it('simple user caps override saved toggles', () => {
    const sneaky = access('member', { ...ROLE_PRESETS.admin })
    expect(sneaky.permissions.seeMetrics).toBe(false)
    expect(sneaky.permissions.manageSettings).toBe(false)
    expect(sneaky.permissions.approveQuotes).toBe(false)
    expect(sneaky.permissions.sendQuotes).toBe(false)
    expect(sneaky.permissions.inviteMembers).toBe(false)
    expect(sneaky.permissions.removeMembers).toBe(false)
  })
  it('manager never manages company settings; admin needs the toggle', () => {
    expect(canManageSettings(access('manager', { ...ROLE_PRESETS.manager, manageSettings: true }))).toBe(false)
    expect(canManageSettings(admin)).toBe(true)
    expect(canManageSettings(access('admin', { ...ROLE_PRESETS.admin, manageSettings: false }))).toBe(false)
    expect(canManageSettings(owner)).toBe(true)
    expect(canManageSettings(member)).toBe(false)
  })
  it('integrations need settings permission and Business', () => {
    expect(canUseIntegrations(owner, settings('business'))).toBe(true)
    expect(canUseIntegrations(owner, settings('trial'))).toBe(true)
    expect(canUseIntegrations(owner, settings('pro'))).toBe(false)
    expect(canUseIntegrations(admin, settings('business'))).toBe(true)
    expect(canUseIntegrations(manager, settings('business'))).toBe(false)
    expect(canUseIntegrations(member, settings('business'))).toBe(false)
  })
})

describe('edit and delete by authorship', () => {
  const own = quote({ createdById: 'binho1' })
  const others = quote({ createdById: 'owner1' })
  const legacyOwn = quote({ internalApproval: { status: 'pending', requestedBy: 'Binho da Silva', requestedAt: '' } })
  const unknown = quote()
  it('member edits own, not others or unknown', () => {
    expect(canEditQuote(member, own)).toBe(true)
    expect(canEditQuote(member, legacyOwn)).toBe(true)
    expect(canEditQuote(member, others)).toBe(false)
    expect(canEditQuote(member, unknown)).toBe(false)
  })
  it('editOthers toggle unlocks others', () => {
    expect(canEditQuote(manager, others)).toBe(true)
    expect(canEditQuote(access('member', { ...ROLE_PRESETS.member, editOthersQuotes: true }, 'binho1'), others)).toBe(true)
  })
  it('delete needs the toggle and own-or-editOthers', () => {
    expect(canDeleteQuote(member, own)).toBe(false)
    const deleter = access('member', { ...ROLE_PRESETS.member, deleteQuotes: true }, 'binho1', 'Binho da Silva')
    expect(canDeleteQuote(deleter, own)).toBe(true)
    expect(canDeleteQuote(deleter, others)).toBe(false)
    expect(canDeleteQuote(manager, own)).toBe(false)
    expect(canDeleteQuote(admin, others)).toBe(true)
    expect(canDeleteQuote(owner, others)).toBe(true)
  })
})

describe('internal approval and sending', () => {
  const pendingOwn = quote({
    createdById: 'binho1',
    internalApproval: { status: 'pending', requestedBy: 'Binho da Silva', requestedById: 'binho1', requestedAt: '' },
  })
  const approvedByManager = quote({
    createdById: 'binho1',
    internalApproval: { status: 'approved', requestedBy: 'Binho da Silva', requestedById: 'binho1', requestedAt: '', decidedBy: 'Maria Manager', decidedById: 'mgr1', decidedAt: '' },
  })
  it('member and approve-off users need approval; owner/approvers do not', () => {
    expect(needsInternalApproval(member)).toBe(true)
    expect(needsInternalApproval(access('manager', { ...ROLE_PRESETS.manager, approveQuotes: false }))).toBe(true)
    expect(needsInternalApproval(manager)).toBe(false)
    expect(needsInternalApproval(owner)).toBe(false)
  })
  it('member cannot send before approval, can after a superior approves', () => {
    expect(canSendQuote(member, quote({ createdById: 'binho1' }))).toBe(false)
    expect(canSendQuote(member, pendingOwn)).toBe(false)
    expect(canSendQuote(member, approvedByManager)).toBe(true)
    expect(approvedBySuperior(member, approvedByManager)).toBe(true)
  })
  it('self-approved legacy quotes do not unlock sending', () => {
    const selfApproved = quote({
      internalApproval: { status: 'approved', requestedBy: 'Binho da Silva', requestedAt: '', decidedBy: 'Binho da Silva', decidedAt: '' },
    })
    expect(canSendQuote(member, selfApproved)).toBe(false)
  })
  it('follow-ups unlock once the quote is already with the client', () => {
    expect(canSendQuote(member, quote({ status: 'sent' }))).toBe(true)
    expect(canSendQuote(member, quote({ status: 'viewed' }))).toBe(true)
  })
  it('approver still needs the send toggle', () => {
    const approverNoSend = access('manager', { ...ROLE_PRESETS.manager, sendQuotes: false }, 'mgr1', 'Maria Manager')
    expect(canSendQuote(approverNoSend, quote())).toBe(false)
    expect(canSendQuote(manager, quote())).toBe(true)
    expect(canSendQuote(owner, quote())).toBe(true)
  })
  it('nobody approves their own quote', () => {
    expect(canApproveQuote(manager, pendingOwn)).toBe(true)
    expect(canApproveQuote(owner, pendingOwn)).toBe(true)
    expect(canApproveQuote(member, pendingOwn)).toBe(false)
    const managerOwn = quote({
      createdById: 'mgr1',
      internalApproval: { status: 'pending', requestedBy: 'Maria Manager', requestedById: 'mgr1', requestedAt: '' },
    })
    expect(canApproveQuote(manager, managerOwn)).toBe(false)
    expect(canApproveQuote(admin, managerOwn)).toBe(true)
  })
})

describe('team hierarchy', () => {
  it('only the owner invites administrators', () => {
    expect(invitableRoles(owner)).toEqual(['admin', 'manager', 'member'])
    expect(invitableRoles(admin)).toEqual(['manager', 'member'])
    expect(invitableRoles(manager)).toEqual(['member'])
    expect(invitableRoles(member)).toEqual([])
  })
  it('removal respects hierarchy and never removes owner/self', () => {
    expect(canRemoveMember(owner, 'admin', 'adm1')).toBe(true)
    expect(canRemoveMember(owner, 'owner', 'owner1')).toBe(false)
    expect(canRemoveMember(admin, 'admin', 'adm2')).toBe(false)
    expect(canRemoveMember(admin, 'manager', 'mgr1')).toBe(true)
    expect(canRemoveMember(manager, 'manager', 'mgr2')).toBe(false)
    expect(canRemoveMember(manager, 'member', 'binho1')).toBe(true)
    expect(canRemoveMember(manager, 'member', 'mgr1')).toBe(false)
    expect(canRemoveMember(member, 'member', 'x')).toBe(false)
  })
  it('invite form hides capped toggles for simple users and managers', () => {
    expect(visiblePermissionKeys('member')).not.toContain('seeMetrics')
    expect(visiblePermissionKeys('member')).not.toContain('manageSettings')
    expect(visiblePermissionKeys('member')).not.toContain('inviteMembers')
    expect(visiblePermissionKeys('manager')).not.toContain('manageSettings')
    expect(visiblePermissionKeys('admin')).toContain('manageSettings')
  })
  it('non-owners cannot grant permissions they do not have', () => {
    const granted = sanitizeInvitePermissions(manager, 'member', { ...ROLE_PRESETS.member, seeCosts: true, seeMetrics: true, manageSettings: true })
    expect(granted.seeCosts).toBe(true) // manager has seeCosts
    expect(granted.seeMetrics).toBe(false)
    expect(granted.manageSettings).toBe(false)
    const noCostsManager = access('manager', { ...ROLE_PRESETS.manager, seeCosts: false }, 'mgr1')
    expect(sanitizeInvitePermissions(noCostsManager, 'member', { ...ROLE_PRESETS.member, seeCosts: true }).seeCosts).toBe(false)
  })
})
