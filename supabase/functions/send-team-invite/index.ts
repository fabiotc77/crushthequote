// Sends a team invite email. Verify JWT stays ON.
// Secrets: RESEND_API_KEY, EMAIL_FROM, APP_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Fase 5: invite email in the company language. The client sends the
// company locale; anything unknown falls back to English.
const INVITE_COPY: Record<string, { subject: string; body: string; accept: string; expires: string; roles: Record<string, string> }> = {
  'en-US': {
    subject: 'You were invited to join a team on CrushTheQuote',
    body: 'You were invited to join a team on CrushTheQuote as',
    accept: 'Accept the invite',
    expires: 'The link expires in 14 days.',
    roles: { admin: 'Administrator', manager: 'Manager', member: 'Team member' },
  },
  'pt-BR': {
    subject: 'Você foi convidado para uma equipe no CrushTheQuote',
    body: 'Você foi convidado para entrar numa equipe no CrushTheQuote como',
    accept: 'Aceitar o convite',
    expires: 'O link expira em 14 dias.',
    roles: { admin: 'Administrador', manager: 'Gerente', member: 'Usuário simples' },
  },
  'es-ES': {
    subject: 'Te invitaron a un equipo en CrushTheQuote',
    body: 'Te invitaron a unirte a un equipo en CrushTheQuote como',
    accept: 'Aceptar la invitación',
    expires: 'El enlace vence en 14 días.',
    roles: { admin: 'Administrador', manager: 'Gerente', member: 'Miembro' },
  },
  'fr-FR': {
    subject: "Vous êtes invité à rejoindre une équipe sur CrushTheQuote",
    body: "Vous êtes invité à rejoindre une équipe sur CrushTheQuote en tant que",
    accept: "Accepter l'invitation",
    expires: 'Le lien expire dans 14 jours.',
    roles: { admin: 'Administrateur', manager: 'Manager', member: 'Membre' },
  },
}

function inviteCopy(locale: unknown) {
  const value = String(locale ?? '').toLowerCase()
  if (value.startsWith('pt')) return { lang: 'pt-BR', copy: INVITE_COPY['pt-BR'] }
  if (value.startsWith('es')) return { lang: 'es-ES', copy: INVITE_COPY['es-ES'] }
  if (value.startsWith('fr')) return { lang: 'fr-FR', copy: INVITE_COPY['fr-FR'] }
  return { lang: 'en-US', copy: INVITE_COPY['en-US'] }
}

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const authHeader = request.headers.get('Authorization') ?? ''
    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: userData } = await userClient.auth.getUser()
    const user = userData?.user
    if (!user) return json({ error: 'not signed in' }, 401)

    const { email, role, permissions, locale } = await request.json()
    if (!email?.includes('@') || !['admin', 'manager', 'member'].includes(role)) {
      return json({ error: 'invalid invite' }, 400)
    }

    const admin = createClient(supabaseUrl, serviceKey)
    const { data: memberships } = await admin
      .from('company_members').select('company_id, role, permissions').eq('user_id', user.id)
    // Simple users never invite, even if an old invite saved the toggle ON.
    const membership = (memberships ?? []).find((row: any) =>
      row.role === 'owner'
      || ((row.role === 'admin' || row.role === 'manager') && row.permissions?.inviteMembers === true))
    if (!membership) return json({ error: 'no permission to invite' }, 403)

    // Hierarchy: only the owner creates administrators; managers invite
    // simple users only. Nobody grants a permission they do not have.
    const invitable = membership.role === 'owner'
      ? ['admin', 'manager', 'member']
      : membership.role === 'admin' ? ['manager', 'member'] : ['member']
    if (!invitable.includes(role)) return json({ error: 'no permission to invite this role' }, 403)
    const safePermissions: Record<string, boolean> = { ...(permissions ?? {}) }
    if (role === 'member') {
      for (const key of ['approveQuotes', 'sendQuotes', 'seeMetrics', 'inviteMembers', 'removeMembers', 'manageSettings']) {
        safePermissions[key] = false
      }
    }
    if (role === 'manager') safePermissions.manageSettings = false
    if (membership.role !== 'owner') {
      for (const key of Object.keys(safePermissions)) {
        if (membership.permissions?.[key] !== true) safePermissions[key] = false
      }
    }

    // Plan limit counts members + pending invites (Starter 1, Pro 2,
    // Business 5). The 15-day trial unlocks Business.
    let company: any = null
    const withTrial = await admin.from('companies')
      .select('plan, created_at, trial_ends_at').eq('id', membership.company_id).maybeSingle()
    if (!withTrial.error) company = withTrial.data
    else {
      const fallback = await admin.from('companies')
        .select('plan, created_at').eq('id', membership.company_id).maybeSingle()
      company = fallback.data
    }
    const trialActive = company?.trial_ends_at
      ? new Date(company.trial_ends_at).getTime() > Date.now()
      : company?.created_at
        ? Date.now() - new Date(company.created_at).getTime() < 15 * 86400000
        : false
    const effectivePlan = trialActive ? 'business' : (company?.plan ?? 'starter')
    const limit = effectivePlan === 'business' ? 5 : effectivePlan === 'pro' ? 2 : 1
    const { count: memberCount } = await admin.from('company_members')
      .select('*', { count: 'exact', head: true }).eq('company_id', membership.company_id)
    const { count: pendingCount } = await admin.from('team_invites')
      .select('*', { count: 'exact', head: true })
      .eq('company_id', membership.company_id)
      .eq('status', 'pending')
      .gt('expires_at', new Date().toISOString())
      .neq('email', String(email).trim().toLowerCase())
    if ((memberCount ?? 0) + (pendingCount ?? 0) >= limit) {
      return json({ error: 'team limit reached for your plan' }, 400)
    }
    // Re-inviting the same email replaces the old pending invite.
    await admin.from('team_invites').update({ status: 'revoked' })
      .eq('company_id', membership.company_id)
      .eq('status', 'pending')
      .eq('email', String(email).trim().toLowerCase())

    const token = crypto.randomUUID() + crypto.randomUUID()
    const { error: insertError } = await admin.from('team_invites').insert({
      company_id: membership.company_id,
      email: String(email).trim().toLowerCase(),
      role,
      permissions: safePermissions,
      token_hash: await sha256Hex(token),
      invited_by: user.id,
    })
    if (insertError) return json({ error: insertError.message }, 500)

    const appUrl = Deno.env.get('APP_URL') ?? 'https://app.crushthequote.com'
    const link = `${appUrl}/join?token=${token}`
    const { lang, copy } = inviteCopy(locale)
    const localizedLink = `${link}&lang=${lang}`
    const resendKey = Deno.env.get('RESEND_API_KEY')
    const emailFrom = Deno.env.get('EMAIL_FROM') ?? 'CrushTheQuote <register@crushthequote.com>'
    if (!resendKey) return json({ error: 'email not configured', link: localizedLink }, 500)
    const mail = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: emailFrom,
        to: [String(email).trim()],
        subject: copy.subject,
        html: `<p>${copy.body} <strong>${copy.roles[role] ?? role}</strong>.</p><p><a href="${localizedLink}">${copy.accept}</a></p><p>${copy.expires}</p>`,
      }),
    })
    if (!mail.ok) return json({ error: 'email send failed: ' + (await mail.text()) }, 502)
    return json({ ok: true })
  } catch (error) {
    return json({ error: String(error) }, 500)
  }
})
