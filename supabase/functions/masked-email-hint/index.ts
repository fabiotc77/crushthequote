// Masked email hint with rate limiting. Optional Turnstile captcha:
// set TURNSTILE_SECRET_KEY to require a valid captchaToken from the client.
// The masked_email_for_phone RPC is service-role only, so this function is
// the only path and its rate limit cannot be bypassed from the browser.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const ALLOWED_ORIGINS = new Set([
  'https://app.crushthequote.com',
  'https://crushthequote.com',
  'https://www.crushthequote.com',
  'http://localhost:5173',
])
const MAX_ATTEMPTS_PER_HOUR = 5

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') ?? ''
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.has(origin) ? origin : 'https://app.crushthequote.com',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

function clientIp(req: Request): string {
  const candidate = req.headers.get('cf-connecting-ip')
    ?? req.headers.get('x-real-ip')
    ?? req.headers.get('x-forwarded-for')?.split(',')[0]
    ?? ''
  const ip = candidate.trim()
  // Only accept plain IPv4/IPv6 shapes; anything else becomes a bucket of
  // its own instead of reaching a PostgREST filter string.
  return /^[0-9a-fA-F:.]{3,45}$/.test(ip) ? ip : 'unknown'
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req)
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return Response.json({ error: 'method not allowed' }, { status: 405, headers: cors })

  const body = await req.json().catch(() => null)
  const phone = String(body?.phone ?? '').replace(/\D/g, '')
  if (phone.length < 8 || phone.length > 15) {
    return Response.json({ error: 'invalid phone' }, { status: 400, headers: cors })
  }
  const ip = clientIp(req)

  const turnstileSecret = Deno.env.get('TURNSTILE_SECRET_KEY')
  if (turnstileSecret) {
    const verify = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: turnstileSecret, response: body?.captchaToken, remoteip: ip }),
      signal: AbortSignal.timeout(10_000),
    }).catch(() => null)
    const result = verify ? await verify.json().catch(() => null) : null
    if (!result?.success) return Response.json({ error: 'captcha required' }, { status: 403, headers: cors })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceRoleKey) {
    return Response.json({ error: 'lookup unavailable' }, { status: 503, headers: cors })
  }
  const supabase = createClient(supabaseUrl, serviceRoleKey)
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const [byIp, byPhone] = await Promise.all([
    supabase.from('email_hint_attempts').select('id', { count: 'exact', head: true })
      .eq('ip', ip).gte('created_at', since),
    supabase.from('email_hint_attempts').select('id', { count: 'exact', head: true })
      .eq('phone', phone).gte('created_at', since),
  ])
  if ((byIp.count ?? 0) >= MAX_ATTEMPTS_PER_HOUR || (byPhone.count ?? 0) >= MAX_ATTEMPTS_PER_HOUR) {
    return Response.json({ error: 'too many attempts' }, { status: 429, headers: cors })
  }

  await supabase.from('email_hint_attempts').insert({ ip, phone })
  const { data, error } = await supabase.rpc('masked_email_for_phone', { phone_number: phone })
  if (error) return Response.json({ error: 'lookup failed' }, { status: 500, headers: cors })
  return Response.json({ maskedEmail: data ?? null }, { headers: cors })
})
