import { supabase } from './supabase'
import type { AppState, Quote } from '../types'
import { canManageSettings, type Access } from './permissions'
import { settingsForSync, type ServerPlan } from './plan'
import {
  chooseActiveMembership,
  hasTeamMemberHistory,
  persistActiveCompanyPreference,
  readActiveCompanyPreference,
  rememberTeamMembership,
  type MembershipRow,
} from './localState'

/**
 * Online sync (audit 2026-12-19, Fase 3 — sincronização e dados).
 *
 * Rules that keep two browsers / two teammates from undoing each other:
 * - Deleting a quote deletes the server row. A tombstone (per user +
 *   company) blocks resurrection while the delete is in flight or queued
 *   offline, and sync retries it until the server confirms.
 * - Quotes this device already synced but that vanished from the server
 *   were deleted elsewhere: they are dropped locally, never re-uploaded.
 * - A stale copy never overwrites newer server work: if the server
 *   payload's updatedAt is newer than the local quote's, the upload is
 *   skipped and the newer version wins on the next load.
 * - New quote numbers are reserved on the server (sequence per company)
 *   when the Fase 3 SQL is in place; without it, a colliding number gets
 *   a unique suffix instead of duplicating.
 * - Loads paginate past PostgREST's 1,000-row cap.
 * - The active company is deterministic: persisted preference first,
 *   then the company the user owns, never "some other team first".
 * - A removed team member never auto-creates a company.
 */

export const DEMO_QUOTE_IDS = new Set([
  'quote-kitchen', 'quote-panel', 'quote-bathroom', 'quote-deck', 'quote-office', 'quote-roof',
])

const PAGE_SIZE = 1000
const MAX_PAGES = 50
const TOMBSTONE_KEY = 'ctq-quote-tombstones-v1'

let cachedCompanyId: string | null = null
let cachedUserId: string | null = null
let cachedRole: string | null = null
let blockedUserId: string | null = null
const conflictNotified = new Set<string>()

export function setActiveCompany(userId: string, companyId: string, role: string): void {
  cachedUserId = userId
  cachedCompanyId = companyId
  cachedRole = role
  persistActiveCompanyPreference(window.localStorage, userId, companyId)
}

export function isCompanyCreationBlocked(userId: string | null): boolean {
  return Boolean(userId && blockedUserId === userId)
}

export async function ensureCompanyId(
  state: AppState,
  options?: { allowCreate?: boolean },
): Promise<string | null> {
  if (!supabase) return null
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  if (cachedCompanyId && cachedUserId === user.id) return cachedCompanyId
  cachedCompanyId = null
  cachedRole = null
  cachedUserId = user.id

  const { data: memberships } = await supabase.rpc('list_team_members')
  const mine = ((memberships ?? []) as MembershipRow[]).filter((row) => row.user_id === user.id)
  rememberTeamMembership(window.localStorage, user.id, mine)
  const active = chooseActiveMembership(mine, readActiveCompanyPreference(window.localStorage, user.id))
  if (active?.company_id) {
    setActiveCompany(user.id, active.company_id, active.role)
    return cachedCompanyId
  }

  // No membership. A removed team member must not silently recreate a
  // company and become its owner; only a genuinely new account creates one.
  if (options?.allowCreate === false || hasTeamMemberHistory(window.localStorage, user.id)) {
    blockedUserId = user.id
    return null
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
    company_country_code: ['US', 'BR', 'CA', 'PT', 'ES', 'FR'].includes(state.settings.country)
      ? state.settings.country
      : 'US',
    company_locale: state.settings.locale,
    company_currency_code: ['USD', 'BRL', 'EUR', 'CAD'].includes(state.settings.currency)
      ? state.settings.currency
      : 'USD',
    company_trade: state.settings.trade || null,
  })
  if (error || !companyId) {
    if (error && /team access|removed|invite/i.test(error.message ?? '')) {
      blockedUserId = user.id
    }
    return null
  }
  setActiveCompany(user.id, companyId as string, 'owner')
  return cachedCompanyId
}

function isPermissionError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  return error.code === '42501'
    || /row-level security|permission denied|not allowed|approval|permission|starter.*limit|monthly quote limit/i.test(error.message ?? '')
}

function isUniqueViolation(error: { code?: string; message?: string } | null): boolean {
  return Boolean(error && (error.code === '23505' || /duplicate key|unique/i.test(error.message ?? '')))
}

// ---------------------------------------------------------------------------
// Tombstones + known-synced ids (scoped by user + company)
// ---------------------------------------------------------------------------

interface Tombstone { userId: string; companyId: string; localId: string; at: number }

function readTombstones(): Tombstone[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(TOMBSTONE_KEY) ?? '[]') as Tombstone[]
    const cutoff = Date.now() - 180 * 24 * 60 * 60 * 1000
    return Array.isArray(parsed) ? parsed.filter((entry) => entry.at > cutoff) : []
  } catch {
    return []
  }
}

function writeTombstones(entries: Tombstone[]): void {
  try {
    window.localStorage.setItem(TOMBSTONE_KEY, JSON.stringify(entries))
  } catch { /* ignore */ }
}

export function addQuoteTombstone(userId: string, companyId: string, localId: string): void {
  const entries = readTombstones().filter(
    (entry) => !(entry.userId === userId && entry.companyId === companyId && entry.localId === localId),
  )
  entries.push({ userId, companyId, localId, at: Date.now() })
  writeTombstones(entries)
}

function clearQuoteTombstones(userId: string, companyId: string, localIds: string[]): void {
  writeTombstones(readTombstones().filter(
    (entry) => !(entry.userId === userId && entry.companyId === companyId && localIds.includes(entry.localId)),
  ))
}

function tombstonedIds(userId: string, companyId: string): Set<string> {
  return new Set(
    readTombstones()
      .filter((entry) => entry.userId === userId && entry.companyId === companyId)
      .map((entry) => entry.localId),
  )
}

function knownSyncedKey(userId: string, companyId: string): string {
  return `ctq-synced-quotes-v1:${userId}:${companyId}`
}

function readKnownSynced(userId: string, companyId: string): Set<string> {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(knownSyncedKey(userId, companyId)) ?? '[]') as string[]
    return new Set(Array.isArray(parsed) ? parsed : [])
  } catch {
    return new Set()
  }
}

function writeKnownSynced(userId: string, companyId: string, ids: Set<string>): void {
  try {
    window.localStorage.setItem(knownSyncedKey(userId, companyId), JSON.stringify([...ids]))
  } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
// Pure merge / numbering helpers (unit-tested)
// ---------------------------------------------------------------------------

/**
 * Merge local and server quotes without resurrecting deletions:
 * - tombstoned ids never come back;
 * - a quote this device synced before but that is gone from the server
 *   was deleted elsewhere and is dropped;
 * - a local-only quote (never synced, e.g. created offline) is kept;
 * - when both sides have it, the newer updatedAt wins.
 */
export function mergeQuotes(
  local: Quote[],
  remote: Quote[],
  knownSyncedIds: Set<string>,
  tombstones: Set<string>,
): Quote[] {
  const remoteById = new Map(remote.map((quote) => [quote.id, quote]))
  const merged: Quote[] = []
  const seen = new Set<string>()
  for (const quote of local) {
    if (tombstones.has(quote.id) || seen.has(quote.id)) continue
    seen.add(quote.id)
    const server = remoteById.get(quote.id)
    if (!server) {
      if (knownSyncedIds.has(quote.id)) continue // deleted on the server
      merged.push(quote)
    } else {
      merged.push((quote.updatedAt ?? '') > (server.updatedAt ?? '') ? quote : server)
    }
  }
  for (const quote of remote) {
    if (tombstones.has(quote.id) || seen.has(quote.id)) continue
    seen.add(quote.id)
    merged.push(quote)
  }
  return merged
}

/** True when the server copy is newer than the local one (stale upload). */
export function isStaleCopy(localUpdatedAt: string | undefined, remoteUpdatedAt: string | null | undefined): boolean {
  if (!remoteUpdatedAt) return false
  return (localUpdatedAt ?? '') < remoteUpdatedAt
}

/** Make a quote number unique against the numbers already taken. */
export function uniqueQuoteNumber(number: string, quoteId: string, taken: Set<string>): string {
  if (!taken.has(number)) return number
  const fragment = quoteId.replace(/[^a-z0-9]/gi, '').slice(-4).toUpperCase() || 'X'
  let candidate = `${number}-${fragment}`
  let counter = 2
  while (taken.has(candidate)) {
    candidate = `${number}-${fragment}-${counter}`
    counter += 1
  }
  return candidate
}

// ---------------------------------------------------------------------------
// Paginated server reads (PostgREST caps a response at 1,000 rows)
// ---------------------------------------------------------------------------

async function fetchAllPages<T>(
  page: (from: number, to: number) => Promise<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[] | null> {
  const rows: T[] = []
  for (let index = 0; index < MAX_PAGES; index += 1) {
    const from = index * PAGE_SIZE
    const { data, error } = await page(from, from + PAGE_SIZE - 1)
    if (error || !data) return null
    rows.push(...data)
    if (data.length < PAGE_SIZE) return rows
  }
  return rows
}

interface RemoteMeta { number: string; quoteUpdatedAt: string | null; status: string }

async function fetchRemoteMeta(companyId: string): Promise<Map<string, RemoteMeta> | null> {
  if (!supabase) return null
  const withPayloadTime = await fetchAllPages<{ local_id: string; number: string; status: string; remote_updated_at: string | null }>(
    async (from, to) => supabase!
      .from('quotes')
      .select('local_id, number, status, remote_updated_at:payload->quote->>updatedAt')
      .eq('company_id', companyId)
      .order('local_id', { ascending: true })
      .range(from, to),
  )
  if (withPayloadTime) {
    return new Map(withPayloadTime
      .filter((row) => row.local_id)
      .map((row) => [row.local_id, { number: row.number, status: row.status, quoteUpdatedAt: row.remote_updated_at }]))
  }
  // Older PostgREST without JSON-path aliases: fall back to plain columns.
  const plain = await fetchAllPages<{ local_id: string; number: string; status: string }>(
    async (from, to) => supabase!
      .from('quotes')
      .select('local_id, number, status')
      .eq('company_id', companyId)
      .order('local_id', { ascending: true })
      .range(from, to),
  )
  if (!plain) return null
  return new Map(plain
    .filter((row) => row.local_id)
    .map((row) => [row.local_id, { number: row.number, status: row.status, quoteUpdatedAt: null }]))
}

/** Reserve the next CTQ number on the server; null when unavailable. */
async function reserveQuoteNumber(companyId: string): Promise<string | null> {
  if (!supabase) return null
  try {
    const { data, error } = await supabase.rpc('reserve_quote_number', {
      target_company_id: companyId,
    })
    if (error || typeof data !== 'string' || !/^CTQ-\d+$/.test(data)) return null
    return data
  } catch {
    return null
  }
}

function dispatch(name: string, detail: unknown): void {
  window.dispatchEvent(new CustomEvent(name, { detail }))
}

// ---------------------------------------------------------------------------
// Delete (real server delete + tombstone while in flight / offline)
// ---------------------------------------------------------------------------

export type DeleteResult = 'deleted' | 'denied' | 'queued' | 'local'

export async function deleteQuoteFromSupabase(state: AppState, quoteId: string): Promise<DeleteResult> {
  if (!supabase || DEMO_QUOTE_IDS.has(quoteId)) return 'local'
  const companyId = await ensureCompanyId(state)
  if (!companyId || !cachedUserId) return 'local'
  const userId = cachedUserId
  addQuoteTombstone(userId, companyId, quoteId)
  const { error } = await supabase
    .from('quotes')
    .delete()
    .eq('company_id', companyId)
    .eq('local_id', quoteId)
  if (!error) {
    clearQuoteTombstones(userId, companyId, [quoteId])
    const known = readKnownSynced(userId, companyId)
    known.delete(quoteId)
    writeKnownSynced(userId, companyId, known)
    return 'deleted'
  }
  if (isPermissionError(error)) {
    // The server refused (role/authorship): the quote still exists, so
    // drop the tombstone and let the caller restore it locally.
    clearQuoteTombstones(userId, companyId, [quoteId])
    return 'denied'
  }
  return 'queued' // tombstone stays; sync retries the delete
}

/** Retry queued deletes. Returns ids the server refused to delete. */
async function processTombstones(userId: string, companyId: string): Promise<string[]> {
  if (!supabase) return []
  const ids = [...tombstonedIds(userId, companyId)]
  if (ids.length === 0) return []
  const { error } = await supabase
    .from('quotes')
    .delete()
    .eq('company_id', companyId)
    .in('local_id', ids)
  if (!error) {
    clearQuoteTombstones(userId, companyId, ids)
    return []
  }
  if (isPermissionError(error)) {
    clearQuoteTombstones(userId, companyId, ids)
    return ids
  }
  return [] // offline/transient: keep tombstones, retry next sync
}

// ---------------------------------------------------------------------------
// Sync up / load down
// ---------------------------------------------------------------------------

export async function syncQuotesToSupabase(state: AppState, access?: Access): Promise<void> {
  if (!supabase) return
  try {
    const companyId = await ensureCompanyId(state)
    if (!companyId || !cachedUserId) {
      if (!isCompanyCreationBlocked(cachedUserId)) {
        dispatch('ctq-sync-error', 'Sync could not find your company.')
      }
      return
    }
    const userId = cachedUserId

    const deniedDeletes = await processTombstones(userId, companyId)
    if (deniedDeletes.length > 0) dispatch('ctq-quote-delete-denied', { ids: deniedDeletes })
    const tombstones = tombstonedIds(userId, companyId)

    // Server truth first: without it we cannot tell a new offline quote
    // from one deleted elsewhere, nor spot a stale copy. Abort offline.
    const meta = await fetchRemoteMeta(companyId)
    if (!meta) return
    const known = readKnownSynced(userId, companyId)
    const takenNumbers = new Set([...meta.values()].map((entry) => entry.number))
    const managesSettings = Boolean(access && canManageSettings(access))

    const rows: Record<string, unknown>[] = []
    const rowQuoteIds: string[] = []
    for (const quote of state.quotes) {
      if (DEMO_QUOTE_IDS.has(quote.id) || tombstones.has(quote.id)) continue
      const remote = meta.get(quote.id)
      if (!remote && known.has(quote.id)) {
        // Deleted on the server by someone else: drop, never resurrect.
        dispatch('ctq-quote-deleted-remotely', { id: quote.id })
        continue
      }
      if (remote && isStaleCopy(quote.updatedAt, remote.quoteUpdatedAt)) {
        const key = `${quote.id}:${remote.quoteUpdatedAt}`
        if (!conflictNotified.has(key)) {
          conflictNotified.add(key)
          dispatch('ctq-quote-conflict', { id: quote.id, number: remote.number })
        }
        continue
      }
      // Unchanged quote and this user does not manage settings: nothing
      // to upload (also avoids permission noise on teammates' quotes).
      if (remote && !managesSettings && remote.quoteUpdatedAt
        && quote.updatedAt === remote.quoteUpdatedAt && quote.number === remote.number) {
        continue
      }

      let effective = quote
      if (remote) {
        // The server number is authoritative (reserved / de-duplicated).
        if (quote.number !== remote.number) {
          effective = { ...quote, number: remote.number }
          dispatch('ctq-quote-number', { id: quote.id, number: remote.number, previousNumber: quote.number })
        }
      } else if (quote.status === 'draft' || takenNumbers.has(quote.number)) {
        // First sync of a new quote: reserve a number on the server so
        // two devices/members can never mint the same CTQ number. A
        // quote already sent keeps its number unless it collides.
        const reserved = await reserveQuoteNumber(companyId)
        const number = reserved ?? uniqueQuoteNumber(quote.number, quote.id, takenNumbers)
        if (number !== quote.number) {
          effective = { ...quote, number }
          dispatch('ctq-quote-number', { id: quote.id, number, previousNumber: quote.number })
        }
      }
      if (remote?.status === 'approved' && effective.status !== 'approved'
        && ['sent', 'viewed', 'follow_up'].includes(effective.status)) {
        // The client approved via the public link (server column); a
        // local copy that has not seen it yet must not demote it back.
        effective = { ...effective, status: 'approved' }
      }
      takenNumbers.add(effective.number)

      rowQuoteIds.push(effective.id)
      rows.push({
        company_id: companyId,
        local_id: effective.id,
        number: effective.number,
        client_name: effective.clientName || 'Client',
        client_email: effective.clientEmail || null,
        client_phone: effective.clientPhone || null,
        property_type: effective.propertyType,
        job_address: effective.address || null,
        project_title: effective.projectTitle || effective.number,
        scope: effective.scope || null,
        inclusions: effective.inclusions || null,
        exclusions: effective.exclusions || null,
        status: effective.status,
        currency_code: effective.currency ?? state.settings.currency,
        locale: state.settings.locale,
        valid_until: effective.validUntil || null,
        sent_at: effective.sentAt || null,
        viewed_at: effective.viewedAt || null,
        ...(effective.createdById ? { created_by: effective.createdById } : {}),
        payload: { quote: effective, settings: settingsForSync(state.settings) },
      })
    }

    // Only the owner / admin with manageSettings writes company settings;
    // members syncing quotes must never overwrite them.
    if (managesSettings) {
      const { error: companyError } = await supabase.from('companies').update({
        name: state.settings.businessName === 'Apex Home Services' ? undefined : state.settings.businessName,
        owner_name: state.settings.ownerName === 'Mike Alvarez' ? undefined : state.settings.ownerName,
        email: state.settings.email || null,
        phone: state.settings.phone || null,
        city: state.settings.cityState || null,
        trade: state.settings.trade || null,
        ...(cachedRole === 'owner' ? { locale: state.settings.locale } : {}),
      }).eq('id', companyId)
      if (companyError && !isPermissionError(companyError)) {
        dispatch('ctq-sync-error', companyError.message)
      }
    }

    const upserted = new Set<string>()
    let firstRealError: string | null = null
    const upsertRow = async (row: Record<string, unknown>): Promise<void> => {
      const { error } = await supabase!
        .from('quotes')
        .upsert([row], { onConflict: 'company_id,local_id' })
      if (!error) {
        upserted.add(row.local_id as string)
        return
      }
      if (isUniqueViolation(error)) {
        // Number was taken between our check and the insert (unique
        // constraint per company): suffix it and retry once.
        const number = uniqueQuoteNumber(
          row.number as string,
          row.local_id as string,
          new Set([...takenNumbers, row.number as string]),
        )
        const payload = row.payload as { quote: Quote; settings: AppState['settings'] }
        const retry = {
          ...row,
          number,
          payload: { ...payload, quote: { ...payload.quote, number } },
        }
        const { error: retryError } = await supabase!
          .from('quotes')
          .upsert([retry], { onConflict: 'company_id,local_id' })
        if (!retryError) {
          upserted.add(row.local_id as string)
          takenNumbers.add(number)
          dispatch('ctq-quote-number', { id: row.local_id, number, previousNumber: row.number })
          return
        }
        if (!isPermissionError(retryError) && !firstRealError) firstRealError = retryError.message
        return
      }
      // Permission denials are expected for quotes this member may not
      // write (Fase 2); one denied row must not block the rest.
      if (!isPermissionError(error) && !firstRealError) firstRealError = error.message
    }

    for (let index = 0; index < rows.length; index += 200) {
      const chunk = rows.slice(index, index + 200)
      const { error } = await supabase
        .from('quotes')
        .upsert(chunk, { onConflict: 'company_id,local_id' })
      if (!error) {
        chunk.forEach((row) => upserted.add(row.local_id as string))
      } else {
        for (const row of chunk) await upsertRow(row)
      }
    }
    if (firstRealError) dispatch('ctq-sync-error', firstRealError)

    const nextKnown = new Set<string>([...meta.keys(), ...upserted])
    tombstones.forEach((id) => nextKnown.delete(id))
    writeKnownSynced(userId, companyId, nextKnown)
  } catch (error) {
    dispatch('ctq-sync-error', String(error))
  }
}

/** Raw server quotes (paginated), or null when unavailable/offline. */
export async function loadRemoteQuotes(state: AppState): Promise<Quote[] | null> {
  if (!supabase) return null
  try {
    const companyId = await ensureCompanyId(state)
    if (!companyId || !cachedUserId) return null
    const data = await fetchAllPages<{
      payload: { quote?: Quote } | null
      status: string
      viewed_at: string | null
      approved_at: string | null
    }>(
      async (from, to) => supabase!
        .from('quotes')
        .select('payload, status, viewed_at, approved_at')
        .eq('company_id', companyId)
        .order('local_id', { ascending: true })
        .range(from, to),
    )
    if (!data) return null
    return data
      .map((row) => {
        const quote = row.payload?.quote
        if (!quote) return null
        // Public-link approval/view stamps live in columns, not in the
        // payload; overlay them so the app sees the client's decision.
        let overlaid = quote
        if (row.status === 'approved' && quote.status !== 'approved') {
          overlaid = { ...overlaid, status: 'approved' as const }
        }
        if (row.viewed_at && !overlaid.viewedAt) {
          overlaid = { ...overlaid, viewedAt: row.viewed_at }
        }
        return overlaid
      })
      .filter(Boolean) as Quote[]
  } catch {
    return null
  }
}

/**
 * Merge freshly fetched server quotes into the CURRENT local list.
 * Call this inside the state updater so an edit made while the fetch
 * was in flight is not reverted by the merge.
 */
export function mergeServerQuotes(local: Quote[], remote: Quote[]): Quote[] {
  if (!cachedUserId || !cachedCompanyId) return mergeQuotes(local, remote, new Set(), new Set())
  const merged = mergeQuotes(
    local,
    remote,
    readKnownSynced(cachedUserId, cachedCompanyId),
    tombstonedIds(cachedUserId, cachedCompanyId),
  )
  writeKnownSynced(cachedUserId, cachedCompanyId, new Set(remote.map((quote) => quote.id)))
  return merged
}

export async function loadQuotesFromSupabase(state: AppState): Promise<Quote[] | null> {
  const remote = await loadRemoteQuotes(state)
  return remote ? mergeServerQuotes(state.quotes, remote) : null
}

export interface CompanyServerSettings {
  businessName?: string
  ownerName?: string
  locale?: string
  /** Server plan/trial (Fase 4): the source of truth for gating. */
  serverPlan?: ServerPlan
}

export async function loadCompanySettings(state: AppState): Promise<CompanyServerSettings | null> {
  if (!supabase) return null
  try {
    const companyId = await ensureCompanyId(state)
    if (!companyId) return null
    // trial_ends_at arrives with the Fase 2 SQL; before it runs the
    // select fails, so fall back to plan + created_at (trial window =
    // creation + 15 days). The client works before and after the SQL.
    const full = await supabase
      .from('companies')
      .select('name, owner_name, locale, plan, trial_ends_at, created_at')
      .eq('id', companyId)
      .maybeSingle()
    const data = full.data ?? (await supabase
      .from('companies')
      .select('name, owner_name, locale, plan, created_at')
      .eq('id', companyId)
      .maybeSingle()).data
    if (!data) return null
    const row = data as Record<string, unknown>
    return {
      businessName: row.name as string,
      ownerName: (row.owner_name as string) || undefined,
      locale: (row.locale as string) || undefined,
      serverPlan: {
        plan: (row.plan as string) ?? null,
        trialEndsAt: (row.trial_ends_at as string) ?? null,
        companyCreatedAt: (row.created_at as string) ?? null,
      },
    }
  } catch { return null }
}
