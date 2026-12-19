import { effectivePlan } from './plan'
import type { CompanySettings, Quote, TeamPermissions, TeamRole } from '../types'

/**
 * Single source of truth for team permissions (audit 2026-12-19, Fase 2).
 *
 * Rules decided by Fábio:
 * - Company settings: owner, or an administrator with manageSettings ON.
 *   Simple users and managers never see them.
 * - A simple user (member) never sends straight to the client, never sees
 *   company results/metrics, never invites/removes members and never
 *   manages settings — even if an old invite saved those toggles ON.
 * - Whoever has approveQuotes OFF sends the quote for internal approval
 *   first; client channels (email/WhatsApp/SMS/PDF/link) only unlock after
 *   a superior approves. Nobody approves their own quote.
 * - While the membership is still loading, access is fail-closed: nobody
 *   is treated as the owner.
 */

export type AccessRole = 'owner' | 'admin' | 'manager' | 'member' | 'none' | 'local' | 'loading'

export interface Membership {
  role: string
  permissions?: Partial<TeamPermissions> | Record<string, boolean>
}

export interface Access {
  role: AccessRole
  userId: string | null
  /** Real display name of the signed-in user (never the owner's name for a member). */
  userName: string
  permissions: TeamPermissions
  isOwner: boolean
}

const ALL_ON: TeamPermissions = {
  createQuotes: true, editOthersQuotes: true, approveQuotes: true, sendQuotes: true,
  deleteQuotes: true, seeCosts: true, seeMetrics: true, inviteMembers: true,
  removeMembers: true, manageSettings: true,
}
const ALL_OFF: TeamPermissions = {
  createQuotes: false, editOthersQuotes: false, approveQuotes: false, sendQuotes: false,
  deleteQuotes: false, seeCosts: false, seeMetrics: false, inviteMembers: false,
  removeMembers: false, manageSettings: false,
}

/** Hard caps per role, applied on top of the invite toggles. */
export function effectivePermissions(role: string, raw?: Partial<TeamPermissions> | Record<string, boolean> | null): TeamPermissions {
  if (role === 'owner' || role === 'none' || role === 'local') return { ...ALL_ON }
  if (role !== 'admin' && role !== 'manager' && role !== 'member') return { ...ALL_OFF }
  const merged: TeamPermissions = { ...ALL_OFF, ...(raw ?? {}) }
  if (role === 'member') {
    // Simple user: hard caps, whatever an old invite saved.
    merged.approveQuotes = false
    merged.sendQuotes = false
    merged.seeMetrics = false
    merged.inviteMembers = false
    merged.removeMembers = false
    merged.manageSettings = false
  }
  if (role === 'manager') {
    // Company settings are owner / admin-with-toggle only.
    merged.manageSettings = false
  }
  return merged
}

export function resolveAccess(input: {
  /** null membership + ready=false means "still loading" (fail-closed). */
  membership: Membership | null
  membershipReady: boolean
  userId: string | null
  userName: string
  /** Local alpha/demo without a signed-in account: the visitor is the owner. */
  local: boolean
}): Access {
  if (input.local) {
    return { role: 'local', userId: input.userId, userName: input.userName, permissions: { ...ALL_ON }, isOwner: true }
  }
  if (!input.membershipReady) {
    return { role: 'loading', userId: input.userId, userName: input.userName, permissions: { ...ALL_OFF }, isOwner: false }
  }
  if (!input.membership) {
    // Signed in, memberships loaded, none found: a brand-new account that
    // will own the company it creates during onboarding.
    return { role: 'none', userId: input.userId, userName: input.userName, permissions: { ...ALL_ON }, isOwner: true }
  }
  const role = input.membership.role as AccessRole
  return {
    role,
    userId: input.userId,
    userName: input.userName,
    permissions: effectivePermissions(role, input.membership.permissions),
    isOwner: role === 'owner',
  }
}

export const canSeeCosts = (access: Access) => access.permissions.seeCosts
export const canSeeMetrics = (access: Access) => access.permissions.seeMetrics
export const canCreateQuotes = (access: Access) => access.permissions.createQuotes
export const canInviteMembers = (access: Access) => access.isOwner || access.permissions.inviteMembers
export const canRemoveMembers = (access: Access) => access.isOwner || access.permissions.removeMembers

/** Owner, or administrator with the manageSettings toggle ON. Nobody else. */
export function canManageSettings(access: Access): boolean {
  return access.isOwner || (access.role === 'admin' && access.permissions.manageSettings)
}

/** Data export/reset: owner or admin with manageSettings only. */
export const canExportData = canManageSettings

/** API keys/webhooks: owner or admin with manageSettings, on Business (trial included). */
export function canUseIntegrations(access: Access, settings: CompanySettings): boolean {
  return canManageSettings(access) && effectivePlan(settings) === 'business'
}

function sameName(a?: string | null, b?: string | null): boolean {
  return Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase())
}

/**
 * Authorship. New quotes carry createdById; legacy quotes fall back to the
 * internal-approval requester (id first, then the real name recorded then).
 * Unknown authorship is treated as "someone else's" (fail-closed).
 */
export function isOwnQuote(access: Access, quote: Quote): boolean {
  if (quote.createdById) return Boolean(access.userId && quote.createdById === access.userId)
  if (quote.internalApproval?.requestedById) {
    return Boolean(access.userId && quote.internalApproval.requestedById === access.userId)
  }
  if (quote.createdByName) return sameName(quote.createdByName, access.userName)
  if (quote.internalApproval?.requestedBy) return sameName(quote.internalApproval.requestedBy, access.userName)
  return false
}

export function canEditQuote(access: Access, quote: Quote): boolean {
  if (access.isOwner) return true
  if (access.permissions.editOthersQuotes) return true
  return isOwnQuote(access, quote) && (access.permissions.createQuotes || access.permissions.editOthersQuotes)
}

export function canDeleteQuote(access: Access, quote: Quote): boolean {
  if (access.isOwner) return true
  if (!access.permissions.deleteQuotes) return false
  return isOwnQuote(access, quote) || access.permissions.editOthersQuotes
}

/** True when this user must get internal approval before anything reaches the client. */
export function needsInternalApproval(access: Access): boolean {
  return !access.isOwner && !access.permissions.approveQuotes
}

export function canApproveQuote(access: Access, quote: Quote): boolean {
  if (quote.internalApproval?.status !== 'pending') return false
  if (!access.isOwner && !access.permissions.approveQuotes) return false
  // Nobody approves their own quote (the owner is the top of the hierarchy).
  if (!access.isOwner && isOwnQuote(access, quote)) return false
  if (!access.isOwner && quote.internalApproval.requestedById && access.userId
    && quote.internalApproval.requestedById === access.userId) return false
  if (!access.isOwner && !quote.internalApproval.requestedById
    && sameName(quote.internalApproval.requestedBy, access.userName)) return false
  return true
}

/** Approval granted by a superior (not by the requester themselves). */
export function approvedBySuperior(access: Access, quote: Quote): boolean {
  const approval = quote.internalApproval
  if (approval?.status !== 'approved' || !approval.decidedBy) return false
  if (approval.decidedById && access.userId && approval.decidedById === access.userId) return false
  if (!approval.decidedById && sameName(approval.decidedBy, access.userName)) return false
  return true
}

/**
 * May this user put this quote in front of the client right now
 * (server email, WhatsApp, SMS, PDF download, proposal link, copy message)?
 * - Owner: always.
 * - Needs approval (approveQuotes OFF, incl. every simple user): only after
 *   a superior approved this quote — or for follow-ups once it was already
 *   sent to the client.
 * - Has approveQuotes: only with the sendQuotes toggle.
 */
export function canSendQuote(access: Access, quote: Quote): boolean {
  if (access.isOwner) return true
  const alreadyWithClient = ['sent', 'viewed', 'follow_up', 'approved'].includes(quote.status)
  if (needsInternalApproval(access)) {
    return approvedBySuperior(access, quote) || alreadyWithClient
  }
  return access.permissions.sendQuotes
}

/** Hierarchy for removing members: nobody removes the owner or themselves. */
export function canRemoveMember(access: Access, targetRole: string, targetUserId?: string): boolean {
  if (targetRole === 'owner') return false
  if (targetUserId && access.userId && targetUserId === access.userId) return false
  if (access.isOwner) return true
  if (!access.permissions.removeMembers) return false
  if (access.role === 'admin') return targetRole === 'manager' || targetRole === 'member'
  if (access.role === 'manager') return targetRole === 'member'
  return false
}

/** Roles this user may invite. Only the owner creates administrators. */
export function invitableRoles(access: Access): TeamRole[] {
  if (access.isOwner) return ['admin', 'manager', 'member']
  if (access.role === 'admin') return ['manager', 'member']
  if (access.role === 'manager') return ['member']
  return []
}

/** Permission toggles shown on the invite form for a role. */
export function visiblePermissionKeys(role: TeamRole): (keyof TeamPermissions)[] {
  const all: (keyof TeamPermissions)[] = [
    'createQuotes', 'editOthersQuotes', 'approveQuotes', 'sendQuotes', 'deleteQuotes',
    'seeCosts', 'seeMetrics', 'inviteMembers', 'removeMembers', 'manageSettings',
  ]
  if (role === 'member') {
    // Simple users never approve/send direct, see metrics, invite/remove or
    // manage settings — do not even offer those toggles.
    return all.filter((key) => !['approveQuotes', 'sendQuotes', 'seeMetrics', 'inviteMembers', 'removeMembers', 'manageSettings'].includes(key))
  }
  if (role === 'manager') return all.filter((key) => key !== 'manageSettings')
  return all
}

/**
 * Sanitize invite permissions: role caps plus, for non-owners, never grant
 * a permission the inviter does not have themselves.
 */
export function sanitizeInvitePermissions(
  access: Access,
  role: TeamRole,
  permissions: TeamPermissions,
): TeamPermissions {
  const capped = effectivePermissions(role, permissions)
  if (access.isOwner) return capped
  const result = { ...capped }
  ;(Object.keys(result) as (keyof TeamPermissions)[]).forEach((key) => {
    if (!access.permissions[key]) result[key] = false
  })
  return result
}
