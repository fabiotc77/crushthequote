// Masked email hint with rate limiting. Optional Turnstile captcha:
// set TURNSTILE_SECRET_KEY to require a valid captchaToken from the client.
import { createClient } from 'jsr:@supabase/supabase-js@2'

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  const body = await req.json().catch(() => null)
  const phone = String(body?.phone ?? '').replace(/\D/g, '')
  if (phone.length < 8) return Response.json({ error: 'invalid phone' }, { status: 400 })

  const turnstileSecret = Deno.env.get('TURNSTILE_SECRET_KEY')
  if (turnstileSecret) {
    const verify = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: turnstileSecret, response: body?.captchaToken }),
    })
    const result = await verify.json().catch(() => null)
    if (!result?.success) return Response.json({ error: 'captcha required' }, { status: 403 })
  }

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const { count } = await supabase
    .from('email_hint_attempts')
    .select('id', { count: 'exact', head: true })
    .or(`ip.eq.${ip},phone.eq.${phone}`)
    .gte('created_at', since)
  if ((count ?? 0) >= 5) return Response.json({ error: 'too many attempts' }, { status: 429 })

  await supabase.from('email_hint_attempts').insert({ ip, phone })
  const { data, error } = await supabase.rpc('masked_email_for_phone', { phone_number: phone })
  if (error) return Response.json({ error: 'lookup failed' }, { status: 500 })
  return Response.json({ maskedEmail: data ?? null })
})
