import { supabase } from './supabase'
import { ensureCompanyId } from './quoteSync'
import type { AppState, Quote } from '../types'
import { canUseIntegrations, type Access } from './permissions'
import { effectivePlan } from './plan'

/** API keys + Zapier webhooks (Business plan, trial included). */

function planAllowsIntegrations(state: AppState): boolean {
  // Expired trial = Starter: integrations close with the trial.
  return effectivePlan(state.settings) === 'business'
}

function integrationsAllowed(state: AppState, access?: Access): boolean {
  return access ? canUseIntegrations(access, state.settings) : planAllowsIntegrations(state)
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export interface ApiKeyRow { id: string; key_prefix: string; created_at: string; last_used_at: string | null }
export interface WebhookRow { id: string; url: string; created_at: string }

export async function listApiKeys(state: AppState, access?: Access): Promise<ApiKeyRow[]> {
  if (!supabase || !integrationsAllowed(state, access)) return []
  const companyId = await ensureCompanyId(state)
  if (!companyId) return []
  const { data } = await supabase
    .from('api_keys')
    .select('id, key_prefix, created_at, last_used_at')
    .eq('company_id', companyId)
    .is('revoked_at', null)
    .order('created_at', { ascending: false })
  return (data ?? []) as ApiKeyRow[]
}

/** Creates a key and returns it once — only its hash is stored. */
export async function createApiKey(state: AppState, access?: Access): Promise<string> {
  if (!integrationsAllowed(state, access)) throw new Error('API keys require the owner or an administrator with settings permission on the Business plan')
  if (!supabase) throw new Error('not configured')
  const companyId = await ensureCompanyId(state)
  if (!companyId) throw new Error('no signed-in company session — sign in at app.crushthequote.com/login first')
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  const secret = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  const key = `ctq_live_${secret}`
  const { error } = await supabase.from('api_keys').insert({
    company_id: companyId,
    key_hash: await sha256Hex(key),
    key_prefix: key.slice(0, 16),
  })
  if (error) throw error
  return key
}

export async function revokeApiKey(id: string): Promise<void> {
  if (!supabase) return
  await supabase.from('api_keys').update({ revoked_at: new Date().toISOString() }).eq('id', id)
}

export async function listWebhooks(state: AppState, access?: Access): Promise<WebhookRow[]> {
  if (!supabase || !integrationsAllowed(state, access)) return []
  const companyId = await ensureCompanyId(state)
  if (!companyId) return []
  const { data } = await supabase
    .from('webhook_endpoints')
    .select('id, url, created_at')
    .eq('company_id', companyId)
    .eq('active', true)
    .order('created_at', { ascending: false })
  return (data ?? []) as WebhookRow[]
}

export async function addWebhook(state: AppState, url: string, access?: Access): Promise<void> {
  if (!integrationsAllowed(state, access)) throw new Error('Webhooks require the owner or an administrator with settings permission on the Business plan')
  if (!supabase) throw new Error('not configured')
  const companyId = await ensureCompanyId(state)
  if (!companyId) throw new Error('no signed-in company session — sign in at app.crushthequote.com/login first')
  const { error } = await supabase.from('webhook_endpoints').insert({ company_id: companyId, url })
  if (error) throw error
}

export async function removeWebhook(id: string): Promise<void> {
  if (!supabase) return
  await supabase.from('webhook_endpoints').update({ active: false }).eq('id', id)
}

export type WebhookEvent = 'quote.created' | 'quote.sent' | 'quote.approved' | 'test'

export async function dispatchWebhook(event: WebhookEvent, quote?: Quote): Promise<{ sent: number; debug?: unknown }> {
  if (!supabase) return { sent: 0 }
  const { data, error } = await supabase.functions.invoke('dispatch-webhook', {
    body: {
      event,
      data: quote
        ? {
            id: quote.id,
            number: quote.number,
            status: quote.status,
            client_name: quote.clientName,
            client_email: quote.clientEmail,
            client_phone: quote.clientPhone,
            project_title: quote.projectTitle,
          }
        : { message: 'CrushTheQuote test event' },
    },
  })
  if (error) throw error
  const result = data as { sent?: number; debug?: unknown }
  return { sent: result?.sent ?? 0, debug: result?.debug }
}

const LEGACY_STATUS_KEY = 'ctq-webhook-statuses'

/** Fires quote.created/sent/approved once per status transition.
 *  Status memory is scoped per company so accounts sharing a browser
 *  never suppress (or replay) each other's webhook events. */
export function dispatchQuoteStatusWebhooks(state: AppState, access?: Access, companyId?: string | null): void {
  if (!integrationsAllowed(state, access)) return
  try {
    const statusKey = `ctq-webhook-statuses-${companyId ?? 'local'}`
    let raw = window.localStorage.getItem(statusKey)
    if (!raw) {
      // One-time claim of the legacy shared key so existing companies do
      // not replay every historical webhook after the upgrade.
      raw = window.localStorage.getItem(LEGACY_STATUS_KEY)
      if (raw) window.localStorage.removeItem(LEGACY_STATUS_KEY)
    }
    const previous = JSON.parse(raw ?? '{}') as Record<string, string>
    const next: Record<string, string> = {}
    for (const quote of state.quotes) {
      next[quote.id] = quote.status
      const before = previous[quote.id]
      if (before === quote.status) continue
      if (!before && quote.status === 'draft') void dispatchWebhook('quote.created', quote).catch(() => undefined)
      if (quote.status === 'sent' && before !== 'sent') void dispatchWebhook('quote.sent', quote).catch(() => undefined)
      if (quote.status === 'approved' && before !== 'approved') void dispatchWebhook('quote.approved', quote).catch(() => undefined)
    }
    window.localStorage.setItem(statusKey, JSON.stringify(next))
  } catch {
    // Webhooks must never break the app flow.
  }
}
