import { proposalUrl, supabase } from './supabase'
import { ensureCompanyId } from './quoteSync'
import type { AppState, Quote } from '../types'

/**
 * Secure public proposal links for the founding phase.
 *
 * The plain token is shown to the contractor exactly once, inside the
 * proposal URL (/p/<token>). Only its SHA-256 hex hash is stored in
 * public.proposal_links, matching encode(digest(token, 'sha256'), 'hex')
 * in supabase/schema.sql — the same lookup the public page already uses.
 *
 * Without Supabase configured, or without a signed-in user, this is a
 * no-op returning null, so the local alpha keeps sending exactly as before.
 */

export function generateProposalToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  // base64url without padding: safe inside a URL path.
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export async function hashProposalToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

/** A proposal stays approvable through the end of its validity date. */
export function isProposalExpired(validUntil?: string | null, now: Date = new Date()): boolean {
  if (!validUntil) return false
  // Date-only values (2026-12-19) expire at local end of day; full
  // timestamps expire at that instant.
  const expiry = /^\d{4}-\d{2}-\d{2}$/.test(validUntil)
    ? new Date(`${validUntil}T23:59:59`)
    : new Date(validUntil)
  return !Number.isNaN(expiry.getTime()) && expiry.getTime() < now.getTime()
}

function linkExpiry(quote: Quote): string | null {
  // Expire the link at the end of the proposal validity date when the
  // contractor set one; otherwise the link stays valid until revoked.
  if (!quote.validUntil) return null
  const date = new Date(`${quote.validUntil}T23:59:59`)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

/**
 * Creates a fresh public link for this quote: revokes any previous active
 * links, inserts the new token hash, and returns the full URL.
 * Returns null in the local alpha (no Supabase / not signed in) or on any
 * error — sending must never break because of the link.
 */
export async function createProposalLink(state: AppState, quote: Quote): Promise<string | null> {
  if (!supabase) return null
  try {
    const companyId = await ensureCompanyId(state)
    if (!companyId) return null

    const { data: row, error: lookupError } = await supabase
      .from('quotes')
      .select('id')
      .eq('company_id', companyId)
      .eq('local_id', quote.id)
      .limit(1)
      .maybeSingle()
    if (lookupError || !row?.id) return null
    const quoteId = row.id as string

    // One active link per quote: old links stop working immediately.
    await supabase
      .from('proposal_links')
      .update({ revoked_at: new Date().toISOString() })
      .eq('quote_id', quoteId)
      .is('revoked_at', null)

    const token = generateProposalToken()
    const tokenHash = await hashProposalToken(token)
    const { error } = await supabase.from('proposal_links').insert({
      quote_id: quoteId,
      token_hash: tokenHash,
      expires_at: linkExpiry(quote),
    })
    if (error) return null

    return proposalUrl(token)
  } catch {
    return null
  }
}
