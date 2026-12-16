import { supabase } from './supabase'
import type { AppState } from '../types'

/**
 * Online sync for the beta phase.
 *
 * When Supabase is not configured, or nobody is signed in, this is a no-op
 * and the alpha keeps working from localStorage exactly as before.
 *
 * When signed in, every quote is upserted to public.quotes keyed by
 * (company_id, local_id). The full quote + settings travel in `payload`
 * so the public proposal page (/p/:token) renders exactly what the
 * contractor saved, including photos and payment options.
 */

let cachedCompanyId: string | null = null

export async function ensureCompanyId(state: AppState): Promise<string | null> {
  if (!supabase) return null
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  if (cachedCompanyId) return cachedCompanyId

  const { data: membership } = await supabase
    .from('company_members')
    .select('company_id')
    .eq('user_id', user.id)
    .limit(1)
    .maybeSingle()
  if (membership?.company_id) {
    cachedCompanyId = membership.company_id as string
    return cachedCompanyId
  }

  const { data: company, error } = await supabase
    .from('companies')
    .insert({
      name: state.settings.businessName || 'CrushTheQuote',
      owner_name: state.settings.ownerName || null,
      email: user.email ?? state.settings.email ?? null,
      phone: state.settings.phone || null,
      city: state.settings.cityState || null,
      country_code: state.settings.country || 'US',
      locale: state.settings.locale,
      currency_code: state.settings.currency,
      trade: state.settings.trade || null,
    })
    .select('id')
    .single()
  if (error || !company) return null

  const { error: memberError } = await supabase.from('company_members').insert({
    company_id: company.id,
    user_id: user.id,
    role: 'owner',
  })
  if (memberError) return null

  cachedCompanyId = company.id as string
  return cachedCompanyId
}

export async function syncQuotesToSupabase(state: AppState): Promise<void> {
  if (!supabase) return
  try {
    const companyId = await ensureCompanyId(state)
    if (!companyId) return

    const rows = state.quotes.map((quote) => ({
      company_id: companyId,
      local_id: quote.id,
      number: quote.number,
      client_name: quote.clientName || 'Client',
      client_email: quote.clientEmail || null,
      client_phone: quote.clientPhone || null,
      property_type: quote.propertyType,
      job_address: quote.address || null,
      project_title: quote.projectTitle || quote.number,
      scope: quote.scope || null,
      inclusions: quote.inclusions || null,
      exclusions: quote.exclusions || null,
      status: quote.status,
      currency_code: quote.currency ?? state.settings.currency,
      locale: state.settings.locale,
      valid_until: quote.validUntil || null,
      sent_at: quote.sentAt || null,
      viewed_at: quote.viewedAt || null,
      payload: { quote, settings: state.settings },
    }))

    if (rows.length > 0) {
      const { error } = await supabase
        .from('quotes')
        .upsert(rows, { onConflict: 'company_id,local_id' })
      if (error) return
    }

    // Remove rows deleted locally (archive stays, it is just a flag).
    const { data: existing } = await supabase
      .from('quotes')
      .select('id, local_id')
      .eq('company_id', companyId)
    if (existing) {
      const keep = new Set(state.quotes.map((quote) => quote.id))
      const staleIds = existing
        .filter((row) => row.local_id && !keep.has(row.local_id as string))
        .map((row) => row.id)
      if (staleIds.length > 0) {
        await supabase.from('quotes').delete().in('id', staleIds)
      }
    }
  } catch {
    // Sync must never break the local alpha/demo flow.
  }
}
