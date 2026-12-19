import { useEffect, useState } from 'react'
import { Crown, Mail, Shield, Trash2, User, Users } from 'lucide-react'
import { friendlyError, useI18n } from '../lib/i18n'
import { effectivePlan, planMemberLimit } from '../lib/plan'
import type { AppState, TeamInvite, TeamPermissions, TeamRole } from '../types'
import { Field, uid } from './shared'
import { usePlanLock } from './PlanLock'
import { supabase } from '../lib/supabase'
import {
  canInviteMembers, canRemoveMember, invitableRoles, sanitizeInvitePermissions,
  visiblePermissionKeys, type Access,
} from '../lib/permissions'

export const ROLE_PRESETS: Record<TeamRole, TeamPermissions> = {
  admin: { createQuotes: true, editOthersQuotes: true, approveQuotes: true, sendQuotes: true, deleteQuotes: true, seeCosts: true, seeMetrics: true, inviteMembers: true, removeMembers: true, manageSettings: true },
  manager: { createQuotes: true, editOthersQuotes: true, approveQuotes: true, sendQuotes: true, deleteQuotes: false, seeCosts: true, seeMetrics: false, inviteMembers: true, removeMembers: true, manageSettings: false },
  member: { createQuotes: true, editOthersQuotes: false, approveQuotes: false, sendQuotes: false, deleteQuotes: false, seeCosts: false, seeMetrics: false, inviteMembers: false, removeMembers: false, manageSettings: false },
}

const PERMISSION_LABELS: { key: keyof TeamPermissions; label: string }[] = [
  { key: 'createQuotes', label: 'Create quotes' },
  { key: 'editOthersQuotes', label: "Edit other people's quotes" },
  { key: 'approveQuotes', label: 'Approve quotes before sending' },
  { key: 'sendQuotes', label: 'Send quotes to clients' },
  { key: 'deleteQuotes', label: 'Delete quotes' },
  { key: 'seeCosts', label: 'See costs and margin' },
  { key: 'seeMetrics', label: 'See company results and metrics' },
  { key: 'inviteMembers', label: 'Invite team members' },
  { key: 'removeMembers', label: 'Remove team members' },
  { key: 'manageSettings', label: 'Manage company settings' },
]

export function TeamView({ state, access, onInvitesChange, realSettings }: {
  state: AppState
  access: Access
  onInvitesChange: (invites: TeamInvite[]) => void
  /** Real (non-preview) settings: invites obey the real plan/seats. */
  realSettings?: AppState['settings']
}) {
  const { t } = useI18n()
  const planLock = usePlanLock()
  const plan = effectivePlan(state.settings)
  const limit = planMemberLimit(state.settings)
  const invites = state.teamInvites ?? []
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<TeamRole>('member')
  const [permissions, setPermissions] = useState<TeamPermissions>(() => sanitizeInvitePermissions(access, 'member', ROLE_PRESETS.member))
  const [message, setMessage] = useState('')
  const [members, setMembers] = useState<{ user_id: string; email: string; role: string; display_name?: string }[]>([])
  useEffect(() => {
    if (!supabase) return
    void supabase.rpc('list_team_members').then(({ data }) => {
      if (data) setMembers(data as { user_id: string; email: string; role: string; display_name?: string }[])
    })
  }, [])
  const removeMember = async (member: { user_id: string; email: string; role: string }) => {
    if (!canRemoveMember(access, member.role, member.user_id)) return
    if (!window.confirm(t('Remove {email}? This deletes their access and login account. Their quotes stay with the company.', { email: member.email }))) return
    if (!supabase) return
    const { data, error } = await supabase.functions.invoke('remove-team-member', { body: { memberUserId: member.user_id } })
    if (error || data?.error) { setMessage(t('Could not remove the member: {error}', { error: friendlyError(t, data?.error ?? error ?? 'unknown') })); return }
    setMembers((current) => current.filter((row) => row.user_id !== member.user_id))
    setMessage(t('Member removed. Their quotes stay with the company.'))
  }

  const allowedRoles = invitableRoles(access)
  const pickRole = (next: TeamRole) => {
    if (!allowedRoles.includes(next)) return
    setRole(next)
    setPermissions(sanitizeInvitePermissions(access, next, ROLE_PRESETS[next]))
  }

  const pendingInvites = invites.filter((inviteRow) => !members.some((member) => member.email.toLowerCase() === inviteRow.email.toLowerCase()))
  const seatsUsed = Math.max(members.length, 1) + pendingInvites.length
  const invite = async () => {
    if (!canInviteMembers(access)) { setMessage(t('You do not have permission to invite team members.')); return }
    if (!allowedRoles.includes(role)) { setMessage(t('You do not have permission to invite team members.')); return }
    if (plan === 'starter') { planLock({ feature: t('Team'), plan: 'Pro' }); return }
    // A session preview never invites for real: real plan + seats rule.
    const realPlan = effectivePlan(realSettings ?? state.settings)
    if (realPlan === 'starter') { planLock({ feature: t('Team'), plan: 'Pro' }); return }
    if (!email.includes('@')) { setMessage(t('Enter a valid email.')); return }
    if (seatsUsed >= planMemberLimit(realSettings ?? state.settings)) { setMessage(t('Your plan member limit is full.')); return }
    const safePermissions = sanitizeInvitePermissions(access, role, permissions)
    setMessage(t('Sending invite...'))
    if (supabase) {
      const { data, error } = await supabase.functions.invoke('send-team-invite', {
        body: { email: email.trim(), role, permissions: safePermissions, locale: state.settings.locale },
      })
      if (error || data?.error) {
        setMessage(t('Could not send the invite: {error}', { error: friendlyError(t, data?.error ?? error ?? 'unknown') }))
        return
      }
    }
    onInvitesChange([...invites, { id: uid('invite'), email: email.trim(), role, permissions: safePermissions, status: 'pending', createdAt: new Date().toISOString() }])
    setEmail('')
    setMessage(t('Invite sent by email.'))
  }

  const roleMeta: { value: TeamRole; label: string; hint: string; icon: typeof Crown }[] = [
    { value: 'admin', label: t('Administrator'), hint: t('Does everything the owner does, except plan and billing.'), icon: Crown },
    { value: 'manager', label: t('Manager'), hint: t('Approves and sends quotes and sees costs and margin.'), icon: Shield },
    { value: 'member', label: t('Team member'), hint: t('Creates quotes. A manager approves before sending.'), icon: User },
  ]

  return (
    <div className="page">
      <section className="panel">
        <div className="section-title">
          <Users size={21} />
          <div>
            <h2>{t('Team')}</h2>
            <p>{plan === 'starter'
              ? t('Team is included in Pro (2 members) and Business (5 members).')
              : t('{count} of {limit} members used.', { count: seatsUsed, limit })}</p>
          </div>
        </div>

        <div className="team-owner-row">
          <span className="avatar">{state.settings.ownerName.slice(0, 2).toUpperCase()}</span>
          <span><strong>{state.settings.ownerName}</strong><small>{t('Owner')}</small></span>
        </div>
        {members.filter((member) => member.role !== 'owner').map((member) => (
          <div className="team-owner-row" key={member.user_id}>
            <span className="avatar">{(member.display_name || member.email).slice(0, 2).toUpperCase()}</span>
            <span><strong>{member.display_name || member.email}</strong><small>({t(member.role === 'admin' ? 'Administrator' : member.role === 'manager' ? 'Manager' : 'Team member')})</small></span>
            {canRemoveMember(access, member.role, member.user_id) ? (
            <button type="button" className="icon-button" aria-label={t('Remove member')} onClick={() => void removeMember(member)}>
              <Trash2 size={16} />
            </button>
            ) : null}
          </div>
        ))}
        {invites.filter((inviteRow) => !members.some((member) => member.email.toLowerCase() === inviteRow.email.toLowerCase())).map((inviteRow) => (
          <div className="team-owner-row" key={inviteRow.id}>
            <span className="avatar"><Mail size={16} /></span>
            <span><strong>{inviteRow.email}</strong><small>{t(roleMeta.find((item) => item.value === inviteRow.role)?.label ?? inviteRow.role)} · {t('Invite pending')}</small></span>
            {canInviteMembers(access) ? (
            <button type="button" className="icon-button" aria-label={t('Remove invite')}
              onClick={() => onInvitesChange(invites.filter((item) => item.id !== inviteRow.id))}>
              <Trash2 size={16} />
            </button>
            ) : null}
          </div>
        ))}

        {canInviteMembers(access) ? (
        <>
        <h3 style={{ marginTop: 24 }}>{t('Invite a team member')}</h3>
        <Field label={t('Email')}>
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@company.com" />
        </Field>
        <div className="role-picker">
          {roleMeta.filter((item) => allowedRoles.includes(item.value)).map((item) => (
            <button key={item.value} type="button" className={role === item.value ? 'role-card active' : 'role-card'} onClick={() => pickRole(item.value)}>
              <item.icon size={19} />
              <strong>{item.label}</strong>
              <small>{item.hint}</small>
            </button>
          ))}
        </div>
        <div className="permission-grid">
          {PERMISSION_LABELS.filter((item) => visiblePermissionKeys(role).includes(item.key)).map((item) => (
            <label key={item.key} className="permission-toggle">
              <span>{t(item.label)}</span>
              <input type="checkbox" checked={permissions[item.key]}
                disabled={!access.isOwner && !access.permissions[item.key]}
                onChange={(event) => setPermissions((current) => sanitizeInvitePermissions(access, role, { ...current, [item.key]: event.target.checked }))} />
            </label>
          ))}
        </div>
        <button type="button" className="primary-button" onClick={invite}>
          <Mail size={16} /> {t('Send invite')}
        </button>
        </>
        ) : null}
        {message ? <p className="fine-print" role="status">{message}</p> : null}
      </section>
    </div>
  )
}
