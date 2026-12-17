// Sends a team invite email. Verify JWT stays ON.
// Secrets: RESEND_API_KEY, EMAIL_FROM, APP_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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

    const { email, role, permissions } = await request.json()
    if (!email?.includes('@') || !['admin', 'manager', 'member'].includes(role)) {
      return json({ error: 'invalid invite' }, 400)
    }

    const admin = createClient(supabaseUrl, serviceKey)
    const { data: memberships } = await admin
      .from('company_members').select('company_id, role, permissions').eq('user_id', user.id)
    const membership = (memberships ?? []).find((row: any) =>
      row.role === 'owner' || row.role === 'admin' || row.permissions?.inviteMembers === true)
    if (!membership) return json({ error: 'no permission to invite' }, 403)

    const { count } = await admin.from('company_members')
      .select('*', { count: 'exact', head: true }).eq('company_id', membership.company_id)
    if ((count ?? 0) >= 5) return json({ error: 'team limit reached' }, 400)

    const token = crypto.randomUUID() + crypto.randomUUID()
    const { error: insertError } = await admin.from('team_invites').insert({
      company_id: membership.company_id,
      email: String(email).trim().toLowerCase(),
      role,
      permissions: permissions ?? {},
      token_hash: await sha256Hex(token),
      invited_by: user.id,
    })
    if (insertError) return json({ error: insertError.message }, 500)

    const appUrl = Deno.env.get('APP_URL') ?? 'https://app.crushthequote.com'
    const link = `${appUrl}/join?token=${token}`
    const resendKey = Deno.env.get('RESEND_API_KEY')
    const emailFrom = Deno.env.get('EMAIL_FROM') ?? 'CrushTheQuote <register@crushthequote.com>'
    if (!resendKey) return json({ error: 'email not configured', link }, 500)
    const mail = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: emailFrom,
        to: [String(email).trim()],
        subject: 'You were invited to join a team on CrushTheQuote',
        html: `<p>You were invited to join a team on CrushTheQuote as <strong>${role}</strong>.</p><p><a href="${link}">Accept the invite</a></p><p>The link expires in 14 days.</p>`,
      }),
    })
    if (!mail.ok) return json({ error: 'email send failed: ' + (await mail.text()) }, 502)
    return json({ ok: true })
  } catch (error) {
    return json({ error: String(error) }, 500)
  }
})
