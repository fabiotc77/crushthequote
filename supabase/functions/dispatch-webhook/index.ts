// Sends CrushTheQuote events to the company's webhook endpoints (Zapier etc).
// Called by the signed-in app when a quote is created/sent/approved, and by
// the "Send test" button in Settings. Payload:
//   { event: "quote.approved", created_at, data: { id, number, status,
//     client_name, client_email, project_title } }
// Secrets: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const ALLOWED_ORIGINS = new Set([
  'https://app.crushthequote.com',
  'https://crushthequote.com',
  'https://www.crushthequote.com',
  'http://localhost:5173',
])
const EVENTS = new Set(['quote.created', 'quote.sent', 'quote.approved', 'test'])

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') ?? ''
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.has(origin) ? origin : 'https://app.crushthequote.com',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req)
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return Response.json({ error: 'method not allowed' }, { status: 405, headers: cors })

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !anonKey || !serviceKey) {
    return Response.json({ error: 'webhooks are not configured' }, { status: 503, headers: cors })
  }

  const authHeader = req.headers.get('Authorization') ?? ''
  if (!authHeader.startsWith('Bearer ')) return Response.json({ error: 'unauthorized' }, { status: 401, headers: cors })

  const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } })
  const { data: userData } = await userClient.auth.getUser()
  if (!userData.user) return Response.json({ error: 'unauthorized' }, { status: 401, headers: cors })

  const body = await req.json().catch(() => null) as { event?: string; data?: Record<string, unknown> } | null
  const event = body?.event ?? ''
  if (!EVENTS.has(event)) return Response.json({ error: 'unknown event' }, { status: 400, headers: cors })

  const { data: memberships } = await userClient
    .from('company_members')
    .select('company_id')
    .eq('user_id', userData.user.id)
  const companyIds = (memberships ?? []).map((row) => row.company_id)
  if (companyIds.length === 0) return Response.json({ error: 'no company' }, { status: 400, headers: cors })

  const admin = createClient(supabaseUrl, serviceKey)
  const { data: endpoints, error: endpointsError } = await admin
    .from('webhook_endpoints')
    .select('url, events')
    .in('company_id', companyIds)
    .eq('active', true)

  const payload = { event, created_at: new Date().toISOString(), data: body?.data ?? {} }
  const targets = (endpoints ?? []).filter((endpoint) =>
    event === 'test' || (endpoint.events as string[]).includes(event))

  const results = await Promise.all(targets.map(async (endpoint) => {
    try {
      const response = await fetch(endpoint.url as string, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000),
      })
      return { url: endpoint.url, status: response.status, ok: response.ok }
    } catch {
      return { url: endpoint.url, status: 0, ok: false }
    }
  }))

  return Response.json({ sent: results.length, results, debug: { companies: companyIds.length, endpoints: endpoints?.length ?? 0, error: endpointsError?.message ?? null } }, { headers: cors })
})
