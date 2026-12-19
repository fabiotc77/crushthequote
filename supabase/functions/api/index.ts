// CrushTheQuote public API v1 (Business plan).
// Auth: Authorization: Bearer ctq_live_...  (API key created in Settings)
// Endpoints:
//   GET /functions/v1/api/quotes            list quotes (?status=approved&limit=50)
//   GET /functions/v1/api/quotes/{local_id} one quote
//   GET /functions/v1/api/ping              check the key
// Secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (set in Supabase dashboard).
import { createClient } from 'jsr:@supabase/supabase-js@2'

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

function publicQuote(row: Record<string, unknown>) {
  const payload = (row.payload ?? {}) as { quote?: Record<string, unknown> }
  const quote = payload.quote ?? {}
  return {
    id: row.local_id,
    number: row.number,
    status: row.status,
    client: { name: row.client_name, email: row.client_email, phone: row.client_phone },
    project_title: row.project_title,
    address: row.job_address,
    currency: row.currency_code,
    valid_until: row.valid_until,
    sent_at: row.sent_at,
    viewed_at: row.viewed_at,
    items: Array.isArray(quote.items)
      ? (quote.items as Record<string, unknown>[]).map((item) => ({
          description: item.description,
          section: item.section ?? null,
          quantity: item.quantity,
          unit: item.unit,
          optional: Boolean(item.optional),
        }))
      : [],
    updated_at: row.updated_at,
  }
}


async function companyOnBusiness(admin: any, companyId: string): Promise<boolean> {
  let company: any = null
  const withTrial = await admin.from('companies')
    .select('plan, created_at, trial_ends_at').eq('id', companyId).maybeSingle()
  if (!withTrial.error) company = withTrial.data
  else {
    const fallback = await admin.from('companies')
      .select('plan, created_at').eq('id', companyId).maybeSingle()
    company = fallback.data
  }
  if (!company) return false
  if (company.plan === 'business') return true
  // 15-day trial unlocks Business.
  if (company.trial_ends_at) return new Date(company.trial_ends_at).getTime() > Date.now()
  return company.created_at
    ? Date.now() - new Date(company.created_at).getTime() < 15 * 86400000
    : false
}

Deno.serve(async (req) => {
  if (req.method !== 'GET') return Response.json({ error: 'method not allowed' }, { status: 405 })
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceKey) return Response.json({ error: 'api is not configured' }, { status: 503 })

  const auth = req.headers.get('Authorization') ?? ''
  const apiKey = auth.startsWith('Bearer ') ? auth.slice(7).trim() : ''
  if (!apiKey.startsWith('ctq_')) return Response.json({ error: 'missing or invalid api key' }, { status: 401 })

  const supabase = createClient(supabaseUrl, serviceKey)
  const { data: keyRow } = await supabase
    .from('api_keys')
    .select('id, company_id, revoked_at')
    .eq('key_hash', await sha256Hex(apiKey))
    .maybeSingle()
  if (!keyRow || keyRow.revoked_at) return Response.json({ error: 'invalid or revoked api key' }, { status: 401 })
  // API access is Business-only, including after a downgrade.
  if (!(await companyOnBusiness(supabase, keyRow.company_id))) {
    return Response.json({ error: 'api requires the Business plan' }, { status: 403 })
  }

  await supabase.from('api_keys').update({ last_used_at: new Date().toISOString() }).eq('id', keyRow.id)

  const url = new URL(req.url)
  const parts = url.pathname.split('/').filter(Boolean)
  const route = parts.slice(parts.indexOf('api') + 1)

  if (route[0] === 'ping') return Response.json({ ok: true, company_id: keyRow.company_id })

  if (route[0] === 'quotes' && route.length === 1) {
    const limit = Math.min(Math.max(Number(url.searchParams.get('limit') ?? 50) || 50, 1), 200)
    let query = supabase
      .from('quotes')
      .select('local_id, number, status, client_name, client_email, client_phone, project_title, job_address, currency_code, valid_until, sent_at, viewed_at, payload, updated_at')
      .eq('company_id', keyRow.company_id)
      .order('updated_at', { ascending: false })
      .limit(limit)
    const status = url.searchParams.get('status')
    if (status) query = query.eq('status', status)
    const { data, error } = await query
    if (error) return Response.json({ error: 'query failed', detail: error.message }, { status: 500 })
    return Response.json({ data: (data ?? []).map(publicQuote) })
  }

  if (route[0] === 'quotes' && route.length === 2) {
    const { data } = await supabase
      .from('quotes')
      .select('local_id, number, status, client_name, client_email, client_phone, project_title, job_address, currency_code, valid_until, sent_at, viewed_at, payload, updated_at')
      .eq('company_id', keyRow.company_id)
      .eq('local_id', decodeURIComponent(route[1]))
      .maybeSingle()
    if (!data) return Response.json({ error: 'quote not found' }, { status: 404 })
    return Response.json({ data: publicQuote(data) })
  }

  return Response.json({ error: 'not found', endpoints: ['GET /quotes', 'GET /quotes/{id}', 'GET /ping'] }, { status: 404 })
})
