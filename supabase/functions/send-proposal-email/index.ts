// Sends proposal email with PDF attachment via Resend.
// Secrets: RESEND_API_KEY, EMAIL_FROM, APP_URL, SUPABASE_URL, SUPABASE_ANON_KEY.
// Requires a signed-in user who belongs to the quote's company.
import { createClient } from 'jsr:@supabase/supabase-js@2'

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!))
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  const authHeader = req.headers.get('Authorization') ?? ''
  if (!authHeader.startsWith('Bearer ')) return Response.json({ error: 'unauthorized' }, { status: 401 })

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  })
  const { data: userData, error: userError } = await supabase.auth.getUser()
  if (userError || !userData.user) return Response.json({ error: 'unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => null)
  if (!body?.quoteLocalId || !body?.to || !body?.subject || !body?.text) {
    return Response.json({ error: 'quoteLocalId, to, subject and text are required' }, { status: 400 })
  }

  // RLS + membership: user can only see quotes from companies they belong to.
  const { data: quote, error: quoteError } = await supabase
    .from('quotes')
    .select('id, company_id, client_email')
    .eq('local_id', body.quoteLocalId)
    .limit(1)
    .maybeSingle()
  if (quoteError || !quote) return Response.json({ error: 'quote not found' }, { status: 404 })

  const linkHtml = body.proposalLink
    ? `<p><a href="${escapeHtml(body.proposalLink)}">${escapeHtml(body.proposalLink)}</a></p>`
    : ''
  const html = `<p>${escapeHtml(body.text).replace(/\n/g, '<br>')}</p>${linkHtml}`

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: Deno.env.get('EMAIL_FROM'),
      to: [body.to],
      reply_to: body.replyTo,
      subject: body.subject,
      html,
      attachments: body.pdfBase64 ? [{ filename: body.pdfFilename ?? 'proposal.pdf', content: body.pdfBase64 }] : undefined,
    }),
  })
  const payload = await res.text()
  if (res.ok) {
    await supabase.from('quote_events').insert({
      quote_id: quote.id,
      actor_user_id: userData.user.id,
      event_type: 'sent',
      label: 'Proposal emailed from server',
      metadata: { channel: 'email_server', to: body.to },
    })
    await supabase.from('quotes').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', quote.id)
  }
  return new Response(payload, { status: res.status, headers: { 'Content-Type': 'application/json' } })
})
