// Sends proposal email with PDF attachment via Resend.
// Secrets: RESEND_API_KEY, EMAIL_FROM, APP_URL, SUPABASE_URL, SUPABASE_ANON_KEY.
// Requires a signed-in user who belongs to the quote's company.
// Hardened: origin allowlist, input caps, recipient pinned to the quote's
// client email, reply-to pinned to company/user, per-user hourly cap, and
// provider responses are never echoed back to the browser.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const ALLOWED_ORIGINS = new Set([
  'https://app.crushthequote.com',
  'https://crushthequote.com',
  'https://www.crushthequote.com',
  'http://localhost:5173',
])
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const MAX_PDF_BASE64_CHARS = 10_000_000 // ~7.5 MB PDF
const MAX_EMAILS_PER_HOUR = 30

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') ?? ''
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.has(origin) ? origin : 'https://app.crushthequote.com',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!))
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req)
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return Response.json({ error: 'method not allowed' }, { status: 405, headers: cors })

  const resendKey = Deno.env.get('RESEND_API_KEY')
  const emailFrom = Deno.env.get('EMAIL_FROM')
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  if (!resendKey || !emailFrom || !supabaseUrl || !anonKey) {
    return Response.json({ error: 'email is not configured' }, { status: 503, headers: cors })
  }

  const authHeader = req.headers.get('Authorization') ?? ''
  if (!authHeader.startsWith('Bearer ')) return Response.json({ error: 'unauthorized' }, { status: 401, headers: cors })

  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  })
  const { data: userData, error: userError } = await supabase.auth.getUser()
  if (userError || !userData.user) return Response.json({ error: 'unauthorized' }, { status: 401, headers: cors })

  const body = await req.json().catch(() => null)
  const quoteLocalId = typeof body?.quoteLocalId === 'string' ? body.quoteLocalId.slice(0, 120) : ''
  const to = typeof body?.to === 'string' ? body.to.trim().toLowerCase() : ''
  const subject = typeof body?.subject === 'string' ? body.subject.replace(/[\r\n]+/g, ' ').slice(0, 200) : ''
  const text = typeof body?.text === 'string' ? body.text.slice(0, 5000) : ''
  if (!quoteLocalId || !EMAIL_RE.test(to) || !subject || !text) {
    return Response.json({ error: 'invalid request' }, { status: 400, headers: cors })
  }
  if (body.pdfBase64 !== undefined && body.pdfBase64 !== null) {
    if (typeof body.pdfBase64 !== 'string' || body.pdfBase64.length > MAX_PDF_BASE64_CHARS
      || !/^[A-Za-z0-9+/=]+$/.test(body.pdfBase64)) {
      return Response.json({ error: 'invalid attachment' }, { status: 400, headers: cors })
    }
  }
  let proposalLink: string | null = null
  if (body.proposalLink) {
    try {
      const url = new URL(String(body.proposalLink))
      if (url.origin !== 'https://app.crushthequote.com' || !url.pathname.startsWith('/p/')) throw new Error('bad link')
      proposalLink = url.toString()
    } catch {
      return Response.json({ error: 'invalid proposal link' }, { status: 400, headers: cors })
    }
  }

  // RLS + membership: user can only see quotes from companies they belong to.
  const { data: quote, error: quoteError } = await supabase
    .from('quotes')
    .select('id, company_id, client_email, status, created_by, payload, companies(email)')
    .eq('local_id', quoteLocalId)
    .limit(1)
    .maybeSingle()
  if (quoteError || !quote) return Response.json({ error: 'quote not found' }, { status: 404, headers: cors })

  // The sending domain must not become a spam/phishing relay: mail only goes
  // to the client email saved on the quote (when one is saved).
  // Internal approval (Fase 2): whoever has approveQuotes OFF — including
  // every simple user — only emails the client after a superior approved
  // this quote (or as a follow-up once it is already with the client).
  // Approvers still need the sendQuotes toggle. The owner always sends.
  const { data: membership } = await supabase
    .from('company_members')
    .select('role, permissions')
    .eq('company_id', quote.company_id)
    .eq('user_id', userData.user.id)
    .maybeSingle()
  if (!membership) return Response.json({ error: 'quote not found' }, { status: 404, headers: cors })
  const role = String(membership.role)
  const rawPerms = (membership.permissions ?? {}) as Record<string, unknown>
  const approveQuotes = role !== 'member' && rawPerms.approveQuotes === true
  const sendQuotes = role !== 'member' && rawPerms.sendQuotes === true
  const approval = ((quote.payload as { quote?: { internalApproval?: Record<string, unknown> } } | null)
    ?.quote?.internalApproval) ?? null
  const { data: profile } = await supabase
    .from('profiles').select('display_name').eq('user_id', userData.user.id).maybeSingle()
  const myName = String(profile?.display_name ?? '').trim().toLowerCase()
  const decidedBy = String(approval?.decidedBy ?? '')
  const decidedById = String(approval?.decidedById ?? '')
  const approvedBySuperior = approval?.status === 'approved' && decidedBy.length > 0
    && decidedById !== userData.user.id
    && (decidedById.length > 0 || decidedBy.trim().toLowerCase() !== myName)
  const alreadyWithClient = ['sent', 'viewed', 'follow_up', 'approved'].includes(String(quote.status))
  const canSend = role === 'owner'
    || (!approveQuotes ? (approvedBySuperior || alreadyWithClient) : sendQuotes)
  if (!canSend) {
    return Response.json(
      { error: 'quote needs internal approval before sending' },
      { status: 403, headers: cors },
    )
  }

  const clientEmail = typeof quote.client_email === 'string' ? quote.client_email.trim().toLowerCase() : ''
  if (clientEmail && clientEmail !== to) {
    return Response.json({ error: 'recipient must match the quote client email' }, { status: 403, headers: cors })
  }

  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const { count } = await supabase
    .from('quote_events')
    .select('id', { count: 'exact', head: true })
    .eq('actor_user_id', userData.user.id)
    .eq('event_type', 'email_attempt')
    .gte('created_at', since)
  if ((count ?? 0) >= MAX_EMAILS_PER_HOUR) {
    return Response.json({ error: 'too many emails, try again later' }, { status: 429, headers: cors })
  }
  await supabase.from('quote_events').insert({
    quote_id: quote.id,
    actor_user_id: userData.user.id,
    event_type: 'email_attempt',
    label: 'Proposal email attempted',
    metadata: { channel: 'email_server' },
  })

  const companyEmail = (quote as { companies?: { email?: string | null } }).companies?.email?.trim().toLowerCase()
  const requestedReplyTo = typeof body.replyTo === 'string' ? body.replyTo.trim().toLowerCase() : ''
  const replyTo = [companyEmail, userData.user.email?.toLowerCase()].includes(requestedReplyTo)
    ? requestedReplyTo
    : (companyEmail && EMAIL_RE.test(companyEmail) ? companyEmail : userData.user.email)

  const linkHtml = proposalLink
    ? `<p><a href="${escapeHtml(proposalLink)}">${escapeHtml(proposalLink)}</a></p>`
    : ''
  const html = `<p>${escapeHtml(text).replace(/\n/g, '<br>')}</p>${linkHtml}`
  const filename = String(body.pdfFilename ?? 'proposal.pdf').replace(/[^\w.-]+/g, '-').slice(0, 80)

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: emailFrom,
      to: [to],
      reply_to: replyTo,
      subject,
      html,
      attachments: body.pdfBase64
        ? [{ filename: filename.endsWith('.pdf') ? filename : `${filename}.pdf`, content: body.pdfBase64 }]
        : undefined,
    }),
    signal: AbortSignal.timeout(20_000),
  }).catch(() => null)

  if (!res?.ok) {
    return Response.json({ error: 'email could not be sent' }, { status: 502, headers: cors })
  }

  await supabase.from('quote_events').insert({
    quote_id: quote.id,
    actor_user_id: userData.user.id,
    event_type: 'sent',
    label: 'Proposal emailed from server',
    metadata: { channel: 'email_server', to },
  })
  await supabase.from('quotes').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', quote.id)
  return Response.json({ ok: true }, { headers: cors })
})
