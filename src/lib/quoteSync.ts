import { supabase } from './supabase'
import type { AppState, Quote } from '../types'
import { canManageSettings, type Access } from './permissions'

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
let cachedUserId: string | null = null
let cachedRole: string | null = null

export async function ensureCompanyId(state: AppState): Promise<string | null> {
  if (!supabase) return null
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  if (cachedCompanyId && cachedUserId === user.id) return cachedCompanyId
  cachedCompanyId = null
  cachedUserId = user.id

  const { data: memberships } = await supabase.rpc('list_team_members')
  const mine = ((memberships ?? []) as { user_id: string; company_id?: string; role: string }[])
    .filter((row) => row.user_id === user.id)
  const all = mine as { company_id: string; role: string }[]
  const preferred = all.find((row) => row.role !== 'owner') ?? all[0]
  if (preferred?.company_id) {
    cachedCompanyId = preferred.company_id
    cachedRole = preferred.role
    return cachedCompanyId
  }

  // Atomic RPC: creates the company and the owner membership together.
  // Direct inserts into companies/company_members are blocked by RLS so a
  // signed-in user can never add themselves to someone else's company.
  const { data: companyId, error } = await supabase.rpc('create_company', {
    company_name: state.settings.businessName || 'CrushTheQuote',
    owner_name: state.settings.ownerName || null,
    company_email: user.email ?? state.settings.email ?? null,
    company_phone: state.settings.phone || null,
    company_city: state.settings.cityState || null,
    company_country_code: state.settings.country || 'US',
    company_locale: state.settings.locale,
    company_currency_code: state.settings.currency,
    company_trade: state.settings.trade || null,
  })
  if (error || !companyId) return null
  const company = { id: companyId as string }

  cachedCompanyId = company.id as string
  return cachedCompanyId
}

function isPermissionError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  return error.code === '42501'
    || /row-level security|permission denied|not allowed|approval|permission/i.test(error.message ?? '')
}

export async function syncQuotesToSupabase(state: AppState, access?: Access): Promise<void> {
  if (!supabase) return
  try {
    const companyId = await ensureCompanyId(state)
    if (!companyId) { window.dispatchEvent(new CustomEvent('ctq-sync-error', { detail: 'empresa não encontrada para sincronizar' })); return }

    const rows = state.quotes.filter((quote) => !['quote-kitchen','quote-panel','quote-bathroom','quote-deck','quote-office','quote-roof'].includes(quote.id)).map((quote) => ({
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
      ...(quote.createdById ? { created_by: quote.createdById } : {}),
      payload: { quote, settings: state.settings },
    }))

    // Only the owner / admin with manageSettings writes company settings;
    // members syncing quotes must never overwrite them.
    if (!access || canManageSettings(access)) {
    const { error: companyError } = await supabase.from('companies').update({
      name: state.settings.businessName === 'Apex Home Services' ? undefined : state.settings.businessName,
      owner_name: state.settings.ownerName === 'Mike Alvarez' ? undefined : state.settings.ownerName,
      email: state.settings.email || null,
      phone: state.settings.phone || null,
      city: state.settings.cityState || null,
      trade: state.settings.trade || null,
      ...(cachedRole === 'owner' ? { locale: state.settings.locale } : {}),
    }).eq('id', companyId)
    if (companyError && !isPermissionError(companyError)) window.dispatchEvent(new CustomEvent('ctq-sync-error', { detail: companyError.message }))
    }
    if (rows.length > 0) {
      const { error } = await supabase
        .from('quotes')
        .upsert(rows, { onConflict: 'company_id,local_id' })
      if (error) {
        // After the Fase 2 SQL, a member may only write some quotes
        // (their own / editable / approval decisions). One denied row
        // must not block the rest: retry row by row and stay silent
        // about permission denials for quotes they may not write.
        let firstRealError: string | null = null
        for (const row of rows) {
          const { error: rowError } = await supabase
            .from('quotes')
            .upsert([row], { onConflict: 'company_id,local_id' })
          if (rowError && !isPermissionError(rowError) && !firstRealError) {
            firstRealError = rowError.message
          }
        }
        if (firstRealError) window.dispatchEvent(new CustomEvent('ctq-sync-error', { detail: firstRealError }))
      }
    }

  } catch (error) {
    window.dispatchEvent(new CustomEvent('ctq-sync-error', { detail: String(error) }))
  }
}

export async function loadQuotesFromSupabase(state: AppState): Promise<Quote[] | null> {
  if (!supabase) return null
  try {
    const companyId = await ensureCompanyId(state)
    if (!companyId) return null
    const { data } = await supabase.from('quotes').select('payload').eq('company_id', companyId)
    if (!data) return null
    const remote = data.map((row: any) => row.payload?.quote).filter(Boolean) as Quote[]
    const byId = new Map<string, Quote>()
    for (const quote of [...state.quotes, ...remote]) {
      const current = byId.get(quote.id)
      if (!current || (quote.updatedAt ?? '') >= (current.updatedAt ?? '')) byId.set(quote.id, quote)
    }
    return [...byId.values()]
  } catch {
    return null
  }
}

export async function loadCompanySettings(state: AppState): Promise<{ businessName?: string; ownerName?: string; locale?: string } | null> {
  if (!supabase) return null
  try {
    const companyId = await ensureCompanyId(state)
    if (!companyId) return null
    const { data } = await supabase.from('companies').select('name, owner_name, locale').eq('id', companyId).maybeSingle()
    if (!data) return null
    return { businessName: data.name as string, ownerName: (data.owner_name as string) || undefined, locale: (data.locale as string) || undefined }
  } catch { return null }
}
