import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BadgeCheck,
  FileText,
  Bell,
  LayoutDashboard,
  MoreHorizontal,
  Plus,
  UserRound,
  Settings,
  Users,
  Wrench,
  Hammer,
  Lightbulb,
  Droplet,
  AirVent,
  Zap,
  Drill,
} from 'lucide-react'
import { Onboarding } from './components/Onboarding'
import { MarketingSite } from './components/MarketingSite'
import { shouldShowMarketingSite } from './lib/siteRouting'
import { AuthView } from './components/AuthView'
import { PublicProposal } from './components/PublicProposal'
import { QuoteDetail, CustomerProposal } from './components/QuoteDetailProposal'
import { QuoteEditor } from './components/QuoteEditor'
import { SettingsView } from './components/SettingsView'
import { QuotesView, TodayView } from './components/TodayQuotes'
import { ToolsView } from './components/ToolsView'
import { TeamView } from './components/TeamView'
import { ChatView } from './components/ChatView'
import { NoticesView } from './components/NoticesView'
import { JoinTeam } from './components/JoinTeam'
import { ProfileView } from './components/ProfileView'
import { PlanLockProvider } from './components/PlanLock'
import { initials, isOpen, Logo, uid } from './components/shared'
import { seedState } from './data/seed'
import { canUseReadyTemplates, readyMadeTemplates } from './data/readyTemplates'
import { localizeDemoState } from './data/localizeDemo'
import {
  createTranslator,
  errorKeyForMessage,
  friendlyError,
  I18nProvider,
  detectDeviceLocale,
  detectDeviceRegion,
  normalizeLocale,
  regionForLocale,
  type SupportedLocale,
} from './lib/i18n'
import { addDays, formatCurrency } from './lib/pricing'
import {
  DEMO_QUOTE_IDS, deleteQuoteFromSupabase, ensureCompanyId, isCompanyCreationBlocked,
  loadCompanySettings, loadRemoteQuotes, mergeServerQuotes, setActiveCompany,
  syncQuotesToSupabase,
} from './lib/quoteSync'
import {
  LEGACY_STORAGE_KEY, chooseActiveMembership, hasTeamMemberHistory, loadScopedState,
  profileNameKey, readActiveCompanyPreference, rememberTeamMembership, scopedStateKey,
  type MembershipRow,
} from './lib/localState'
import { dispatchQuoteStatusWebhooks } from './lib/integrations'
import {
  applyServerPlan, canCreateAnotherQuote, effectivePlan, PLAN_LABELS, planAtLeast,
  quotesCreatedThisMonth, STARTER_MONTHLY_QUOTE_LIMIT, trialDaysLeft, trialState,
  withPlanPreview,
} from './lib/plan'
import type { SelectedPlan as PlanPreview } from './types'
import { supabase } from './lib/supabase'
import {
  canApproveQuote, canCreateQuotes, canDeleteQuote, canEditQuote, canInviteMembers,
  canManageSettings, canRemoveMembers, canSeeMetrics, canSendQuote, isOwnQuote,
  needsInternalApproval, resolveAccess,
} from './lib/permissions'
import type { AppState, CompanySettings, PriceTemplate, Quote, QuoteTemplate } from './types'


type View =
  | { name: 'today' }
  | { name: 'quotes' }
  | { name: 'tools' }
  | { name: 'team' }
  | { name: 'chat' }
  | { name: 'notices' }
  | { name: 'profile' }
  | { name: 'settings' }
  | { name: 'editor'; quoteId?: string }
  | { name: 'detail'; quoteId: string }
  | { name: 'proposal'; quoteId: string }

function withDetectedLocale(state: AppState): AppState {
  if (state.settings.onboardingCompleted || state.settings.onboardingLocaleChosen) {
    return state
  }
  const locale = detectDeviceLocale()
  return {
    ...state,
    settings: { ...state.settings, locale, ...(detectDeviceRegion() ?? regionForLocale(locale)) },
  }
}

function prepareState(parsed: AppState): AppState {
  return withDetectedLocale({
    ...parsed,
    settings: { ...parsed.settings, locale: normalizeLocale(parsed.settings.locale) },
    templates: parsed.templates ?? seedState.templates,
  })
}

function loadLegacyState(): AppState {
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!raw) return withDetectedLocale(seedState)
    const parsed = JSON.parse(raw) as AppState
    if (parsed.version !== 1 || !Array.isArray(parsed.quotes)) {
      return withDetectedLocale(seedState)
    }
    return prepareState(parsed)
  } catch {
    return withDetectedLocale(seedState)
  }
}

function loadState(): AppState {
  // With a signed-in session the real state is per account + company and
  // loads after membership resolves; never paint (or sync) another
  // account's legacy state in the meantime.
  const hasSession = Boolean(supabase)
    && Object.keys(window.localStorage).some((key) => key.startsWith('sb-') && key.includes('auth-token'))
  if (hasSession) return withDetectedLocale({ ...seedState })
  return loadLegacyState()
}

function nextQuoteNumber(quotes: Quote[]) {
  const max = quotes.reduce((highest, quote) => {
    const numeric = Number(quote.number.replace(/\D/g, ''))
    return Number.isFinite(numeric) ? Math.max(highest, numeric) : highest
  }, 1048)
  return `CTQ-${max + 1}`
}

function blankQuote(settings: CompanySettings, quotes: Quote[], creator?: { id: string | null; name: string }): Quote {
  const t = createTranslator(normalizeLocale(settings.locale))
  const now = new Date()
  const starter: Record<string, { title: string; scope: string; items: [string, string] }> = {
    Electrical: { title: t('Electrical panel upgrade'), scope: t('Replace the panel, label circuits, test and clean up.'), items: [t('Panel, breakers and materials'), t('Licensed electrician and helper')] },
    Plumbing: { title: t('Water heater replacement'), scope: t('Remove the old unit, install the new one, test for leaks and haul away debris.'), items: [t('Water heater and fittings'), t('Plumber and helper')] },
    HVAC: { title: t('HVAC system replacement'), scope: t('Remove the old system, install the new equipment, test airflow and thermostat.'), items: [t('Equipment and materials'), t('Installation crew')] },
    Roofing: { title: t('Roof replacement'), scope: t('Tear off, inspect decking, install underlayment and shingles, clean up.'), items: [t('Shingles and roofing materials'), t('Roofing crew')] },
    Painting: { title: t('Interior painting'), scope: t('Prep, protect floors, patch, prime and paint with two finish coats.'), items: [t('Paint and supplies'), t('Painting crew')] },
    Landscaping: { title: t('Landscape refresh'), scope: t('Clean beds, trim, install plants and mulch, final cleanup.'), items: [t('Plants, mulch and materials'), t('Landscape crew')] },
  }
  const guide = starter[settings.trade]
  return {
    id: uid('quote'),
    number: nextQuoteNumber(quotes),
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    propertyType: 'residential',
    address: '',
    projectTitle: guide?.title ?? '',
    scope: guide?.scope ?? '',
    inclusions: '',
    exclusions: '',
    status: 'draft',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    validUntil: addDays(now, settings.proposalValidityDays),
    items: [
      {
        id: uid('item'),
        category: 'materials',
        description: guide?.items[0] ?? '',
        quantity: 1,
        unit: 'lot',
        unitCost: 0,
        optional: false,
      },
      {
        id: uid('item'),
        category: 'labor',
        description: guide?.items[1] ?? '',
        quantity: 1,
        unit: 'hr',
        unitCost: 0,
        optional: false,
      },
    ],
    pricingMode: 'margin',
    marginPercent: settings.defaultMarginPercent,
    markupPercent: 60,
    contingencyPercent: 5,
    taxPercent: settings.includeTaxes === false ? 0 : settings.defaultTaxPercent,
    depositPercent: settings.defaultDepositPercent,
    currency: settings.currency,
    paymentTerms: t('{percent}% deposit to reserve the start date. Balance due at completion.', {
      percent: settings.defaultDepositPercent,
    }),
    notes: '',
    selectedOptionalIds: [],
    createdById: creator?.id ?? undefined,
    createdByName: creator?.name || undefined,
    activity: [
      {
        id: uid('activity'),
        type: 'created',
        label: t('Quote created'),
        createdAt: now.toISOString(),
      },
    ],
  }
}

export default function App() {
  if (shouldShowMarketingSite(window.location.hostname, window.location.pathname)) {
    return <MarketingSite />
  }
  const publicToken = window.location.pathname.match(/^\/p\/([^/]+)/)?.[1]
  if (publicToken) {
    return <I18nProvider locale="en-US"><PublicProposal token={decodeURIComponent(publicToken)} /></I18nProvider>
  }
  if (window.location.pathname === '/login') {
    const lang = new URLSearchParams(window.location.search).get('lang')
    const locale = (['en-US', 'pt-BR', 'es-ES', 'fr-FR'] as const).includes(lang as never) ? (lang as 'en-US' | 'pt-BR' | 'es-ES' | 'fr-FR') : 'en-US'
    return <I18nProvider locale={locale}><AuthView /></I18nProvider>
  }
  if (window.location.pathname === '/join') {
    return <I18nProvider locale={normalizeLocale(new URLSearchParams(window.location.search).get('lang') ?? undefined)}><JoinTeam /></I18nProvider>
  }
  return <AppWorkspace />
}

function AppWorkspace() {
  const [state, setState] = useState<AppState>(loadState)
  const stateRef = useRef(state)
  stateRef.current = state
  const [view, setView] = useState<View>({ name: 'today' })
  const [templateDraft, setTemplateDraft] = useState<Quote | null>(null)
  const [toast, setToast] = useState('')
  useEffect(() => {
    const translate = (text: string, vars?: Record<string, string | number>) =>
      createTranslator(normalizeLocale(stateRef.current.settings.locale))(text, vars)
    const onSyncError = (event: Event) => {
      const detail = (event as CustomEvent).detail as string
      const key = errorKeyForMessage(detail)
      setToast(translate(key === 'Something went wrong. Please try again in a moment.'
        ? 'Sync failed. Your work is saved on this device and will sync when the connection returns.'
        : key))
    }
    const onQuoteNumber = (event: Event) => {
      const { id, number, previousNumber } = (event as CustomEvent).detail as { id: string; number: string; previousNumber: string }
      setState((current) => ({
        ...current,
        quotes: current.quotes.map((quote) => (quote.id === id ? { ...quote, number } : quote)),
      }))
      // Reserved numbers change silently; only a collision suffix (the
      // number the user saw was already taken) is worth a toast.
      if (!/^CTQ-\d+$/.test(number)) {
        setToast(translate('Quote number {previous} was already used, so this quote is now {number}.', { previous: previousNumber, number }))
      }
    }
    const onQuoteConflict = (event: Event) => {
      const { number } = (event as CustomEvent).detail as { number: string }
      setToast(translate('A newer version of {number} was saved by a teammate, so your older copy was not sent over it.', { number }))
    }
    const onDeletedRemotely = (event: Event) => {
      const { id } = (event as CustomEvent).detail as { id: string }
      setState((current) => ({ ...current, quotes: current.quotes.filter((quote) => quote.id !== id) }))
    }
    const onDeleteDenied = () => setToast(translate('The server did not delete this quote. It is back in your list.'))
    window.addEventListener('ctq-sync-error', onSyncError)
    window.addEventListener('ctq-quote-number', onQuoteNumber)
    window.addEventListener('ctq-quote-conflict', onQuoteConflict)
    window.addEventListener('ctq-quote-deleted-remotely', onDeletedRemotely)
    window.addEventListener('ctq-quote-delete-denied', onDeleteDenied)
    return () => {
      window.removeEventListener('ctq-sync-error', onSyncError)
      window.removeEventListener('ctq-quote-number', onQuoteNumber)
      window.removeEventListener('ctq-quote-conflict', onQuoteConflict)
      window.removeEventListener('ctq-quote-deleted-remotely', onDeletedRemotely)
      window.removeEventListener('ctq-quote-delete-denied', onDeleteDenied)
    }
  }, [])
  const [authUserId, setAuthUserId] = useState<string | null>(null)
  const [authEmail, setAuthEmail] = useState('')
  const [membership, setMembership] = useState<{ role: string; permissions?: Record<string, boolean> } | null>(null)
  const [membershipReady, setMembershipReady] = useState(false)
  const [membershipError, setMembershipError] = useState(false)
  const [accessRemoved, setAccessRemoved] = useState(false)
  const [serverReady, setServerReady] = useState(false)
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [unreadChat, setUnreadChat] = useState(0)
  const [moreOpen, setMoreOpen] = useState(false)
  // Session-only plan preview (owner): never persisted, never synced.
  const [planPreview, setPlanPreview] = useState<PlanPreview | null>(null)
  const chatCountLegacyRef = useRef(false)
  useEffect(() => {
    if (!supabase || !companyId || !authUserId) return
    const check = async () => {
      if (!chatCountLegacyRef.current) {
        const { data, error } = await supabase!.rpc('ctq_unread_chat_count', {
          target_company_id: companyId,
        })
        if (!error && typeof data === 'number') { setUnreadChat(data); return }
        // chat_reads not created yet (SQL block 20 pending): count with
        // the legacy global read_at, as before, and stop asking.
        chatCountLegacyRef.current = true
      }
      const { count } = await supabase!.from('team_messages').select('id', { count: 'exact', head: true })
        .eq('company_id', companyId).neq('sender_id', authUserId).is('read_at', null)
        .or(`recipient_id.is.null,recipient_id.eq.${authUserId}`)
      setUnreadChat(count ?? 0)
    }
    void check()
    const timer = window.setInterval(() => { void check() }, 3000)
    return () => window.clearInterval(timer)
  }, [companyId, authUserId, view.name])
  const [authChecked, setAuthChecked] = useState(() => !supabase || !Object.keys(window.localStorage).some((key) => key.startsWith('sb-') && key.includes('auth-token')))
  const [loadingTimedOut, setLoadingTimedOut] = useState(false)

  useEffect(() => {
    if (!supabase) return
    let active = true
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setAuthUserId(data.session?.user.id ?? null)
      setAuthEmail(data.session?.user.email ?? '')
      setAuthChecked(true)
      const joinToken = window.localStorage.getItem('ctq-join-token')
      window.localStorage.removeItem('ctq-can-send')
      if (!data.session) {
        // Local alpha on this browser: legacy key, as before.
        setState(loadLegacyState())
        return
      }
      const userId = data.session.user.id
      void (async () => {
        try {
          let joinFailed = false
          if (joinToken) {
            window.localStorage.removeItem('ctq-join-token')
            const { error: joinError } = await supabase!.rpc('accept_team_invite', { invite_token: joinToken })
            joinFailed = Boolean(joinError)
          }
          const { data: memberships, error: membershipsError } = await supabase!.rpc('list_team_members')
          if (membershipsError) throw membershipsError
          const rows = ((memberships ?? []) as MembershipRow[]).filter((row) => row.user_id === userId)
          rememberTeamMembership(window.localStorage, userId, rows)
          // Deterministic active company: persisted preference, then the
          // company this user owns — never "another team first".
          const activeMembership = chooseActiveMembership(
            rows,
            readActiveCompanyPreference(window.localStorage, userId),
          )

          let companyId = activeMembership?.company_id ?? null
          let role = activeMembership?.role ?? 'owner'
          if (!companyId) {
            // No membership. A removed team member (or a failed invite)
            // must not auto-create a company and become its owner.
            if (joinFailed || hasTeamMemberHistory(window.localStorage, userId)) {
              setMembership(null)
              setMembershipReady(true)
              setAccessRemoved(true)
              return
            }
            companyId = await ensureCompanyId(stateRef.current)
            if (!companyId) {
              if (isCompanyCreationBlocked(userId)) {
                setMembership(null)
                setMembershipReady(true)
                setAccessRemoved(true)
                return
              }
              throw new Error('company creation failed')
            }
            role = 'owner'
          }
          setActiveCompany(userId, companyId, role)
          setCompanyId(companyId)
          setMembership(activeMembership ?? { role: 'owner' })
          setMembershipReady(true)

          // Local state scoped to this account + company, migrating the
          // legacy shared state only when it belongs to this account.
          const scoped = loadScopedState(window.localStorage, userId, companyId, {
            isOwner: activeMembership?.role === 'owner',
          })
          let baseState: AppState = scoped.state
            ? prepareState(scoped.state)
            : {
                ...seedState,
                quotes: [],
                settings: {
                  ...seedState.settings,
                  businessName: activeMembership?.company_name ?? '',
                  ownerName: '',
                  email: '',
                  phone: '',
                  cityState: '',
                  trade: '',
                  onboardingCompleted: Boolean(activeMembership),
                  onboardingAccountId: activeMembership ? userId : undefined,
                },
              }

          const { data: profileRow } = await supabase!
            .from('profiles')
            .select('display_name, phone, photo_url')
            .eq('user_id', userId)
            .maybeSingle()
          if (profileRow?.display_name) {
            window.localStorage.setItem(profileNameKey(userId), profileRow.display_name as string)
            baseState = {
              ...baseState,
              profile: {
                name: profileRow.display_name as string,
                phone: (profileRow.phone as string) || baseState.profile?.phone || '',
                photo: (profileRow.photo_url as string) || baseState.profile?.photo,
              },
            }
          }
          const companySettings = await loadCompanySettings(baseState)
          if (companySettings) {
            baseState = {
              ...baseState,
              settings: applyServerPlan({
                ...baseState.settings,
                businessName: companySettings.businessName || baseState.settings.businessName,
                ownerName: companySettings.ownerName || baseState.settings.ownerName,
                locale: companySettings.locale || baseState.settings.locale,
              }, companySettings.serverPlan ?? {}),
            }
          }
          const remoteQuotes = await loadRemoteQuotes(baseState)
          if (remoteQuotes) {
            baseState = {
              ...baseState,
              quotes: mergeServerQuotes(baseState.quotes, remoteQuotes)
                .filter((quote) => !DEMO_QUOTE_IDS.has(quote.id)),
            }
          }
          if (activeMembership) {
            baseState = {
              ...baseState,
              settings: {
                ...baseState.settings,
                onboardingCompleted: true,
                onboardingAccountId: userId,
              },
            }
          }
          if (!active) return
          setState(baseState)
          setServerReady(true)
          const isTeamMember = Boolean(activeMembership && activeMembership.role !== 'owner')
          if (isTeamMember && !window.localStorage.getItem('ctq-profile-done-' + userId)) {
            setView({ name: 'profile' })
          }
        } catch {
          // Fail closed: without a confirmed membership nobody is
          // treated as the owner. The error screen offers retry/sign out.
          if (active) setMembershipError(true)
        }
      })()
    }).catch(() => { if (active) setAuthChecked(true) })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return
      setAuthUserId(session?.user.id ?? null)
      setAuthChecked(true)
    })
    return () => { active = false; listener.subscription.unsubscribe() }
  }, [])

  const access = resolveAccess({
    membership,
    membershipReady,
    userId: authUserId,
    userName: state.profile?.name
      || (!membership || membership.role === 'owner' ? state.settings.ownerName : authEmail),
    local: !supabase || !authUserId,
  })

  // Where local state persists: the legacy key in the local alpha, or a
  // per-account+company key once membership resolves. Null = do not write
  // yet (signed-in session still resolving), so one account's state can
  // never land in another account's key.
  const storageScope = companyId && authUserId
    ? scopedStateKey(authUserId, companyId)
    : (!supabase || (authChecked && !authUserId) ? LEGACY_STORAGE_KEY : null)

  useEffect(() => {
    if (storageScope) {
      try {
        window.localStorage.setItem(storageScope, JSON.stringify(state))
      } catch { /* quota: server copy remains the source of truth */ }
    }
    // founding: when signed in with Supabase configured, mirror quotes to the
    // database. No-op in the local alpha (no env vars / no session).
    if (!serverReady) return
    const timer = window.setTimeout(() => {
      void syncQuotesToSupabase(state, access)
      dispatchQuoteStatusWebhooks(state, access, companyId)
    }, 800)
    return () => window.clearTimeout(timer)
    // access is read at sync time; membership is set before serverReady.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, serverReady])

  useEffect(() => {
    if (!serverReady) return
    const timer = window.setInterval(() => {
      void loadCompanySettings(stateRef.current).then((companySettings) => {
        if (!companySettings) return
        setState((current) => {
          const next = applyServerPlan(
            companySettings.locale
              ? { ...current.settings, locale: companySettings.locale }
              : current.settings,
            companySettings.serverPlan ?? {},
          )
          return JSON.stringify(next) === JSON.stringify(current.settings)
            ? current
            : { ...current, settings: next }
        })
      })
      void loadRemoteQuotes(stateRef.current).then((remoteQuotes) => {
        if (!remoteQuotes) return
        // Merge against the CURRENT state so an edit made during the
        // fetch survives, and a server deletion is honoured.
        setState((current) => ({
          ...current,
          quotes: mergeServerQuotes(current.quotes, remoteQuotes)
            .filter((quote) => !DEMO_QUOTE_IDS.has(quote.id)),
        }))
      })
    }, 15000)
    return () => window.clearInterval(timer)
  }, [serverReady])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 15000)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [view])

  useEffect(() => {
    const isField = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)

    const updateKeyboardHeight = () => {
      const viewport = window.visualViewport
      const keyboardHeight = viewport
        ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
        : 0
      document.documentElement.style.setProperty(
        '--keyboard-height',
        `${keyboardHeight}px`,
      )
      document.body.classList.toggle('keyboard-open', keyboardHeight > 120)
    }

    const onFocusIn = (event: FocusEvent) => {
      if (!isField(event.target)) return
      document.body.classList.add('keyboard-open')
      const field = event.target as HTMLElement
      window.setTimeout(() => {
        field.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
      }, 320)
    }

    const onFocusOut = (event: FocusEvent) => {
      if (!isField(event.target)) return
      window.setTimeout(() => {
        if (!isField(document.activeElement)) {
          document.body.classList.remove('keyboard-open')
        }
      }, 80)
    }

    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('focusout', onFocusOut)
    window.visualViewport?.addEventListener('resize', updateKeyboardHeight)
    window.visualViewport?.addEventListener('scroll', updateKeyboardHeight)
    updateKeyboardHeight()

    return () => {
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('focusout', onFocusOut)
      window.visualViewport?.removeEventListener('resize', updateKeyboardHeight)
      window.visualViewport?.removeEventListener('scroll', updateKeyboardHeight)
      document.body.classList.remove('keyboard-open')
    }
  }, [])

  // A hung session/membership request must not spin the loading screen
  // forever: after 15s the user gets retry/sign-out instead.
  const waitingForWorkspace = !authChecked
    || Boolean(authUserId && !serverReady && !membershipError && !accessRemoved)
  useEffect(() => {
    if (!waitingForWorkspace) return
    const timer = window.setTimeout(() => setLoadingTimedOut(true), 15000)
    return () => window.clearTimeout(timer)
  }, [waitingForWorkspace])

  const locale = normalizeLocale(state.settings.locale)
  const t = createTranslator(locale)
  const baseDisplayState = useMemo(() => localizeDemoState(state, locale), [locale, state])
  const displayState = access.isOwner && planPreview
    ? { ...baseDisplayState, settings: withPlanPreview(baseDisplayState.settings, planPreview) }
    : baseDisplayState
  const money = (value: number) =>
    formatCurrency(value, state.settings.currency, locale)
  const moneyForQuote = (quote?: Quote) => (value: number) =>
    formatCurrency(value, quote?.currency ?? state.settings.currency, locale)
  const changeLanguage = (nextLocale: SupportedLocale) => {
    if (supabase && canManageSettings(access)) {
      void supabase.rpc('set_company_locale', { new_locale: nextLocale })
        .then(({ error }) => { if (error) setToast(friendlyError(t, error)) })
    }
    setState((current) => ({
      ...current,
      settings: {
        ...current.settings,
        locale: nextLocale,
        onboardingLocaleChosen: current.settings.onboardingCompleted
          ? current.settings.onboardingLocaleChosen
          : true,
      },
    }))
  }

  const updateQuote = (
    quote: Quote,
    activityLabel?: string,
    activityType: Quote['activity'][number]['type'] = 'updated',
  ) => {
    const now = new Date().toISOString()
    const nextQuote: Quote = {
      ...quote,
      updatedAt: now,
      activity: activityLabel
        ? [
            ...quote.activity,
            {
              id: uid('activity'),
              type: activityType,
              label: activityLabel,
              createdAt: now,
            },
          ]
        : quote.activity,
    }
    setState((current) => {
      const exists = current.quotes.some((item) => item.id === nextQuote.id)
      return {
        ...current,
        quotes: exists
          ? current.quotes.map((item) => (item.id === nextQuote.id ? nextQuote : item))
          : [nextQuote, ...current.quotes],
      }
    })
    return nextQuote
  }

  const deleteQuote = (quote: Quote) => {
    if (!canDeleteQuote(access, quote)) {
      setToast(t('You do not have permission to delete this quote.'))
      return
    }
    setState((current) => ({ ...current, quotes: current.quotes.filter((item) => item.id !== quote.id) }))
    setToast(t('Quote deleted.'))
    // Real server delete (tombstone covers offline/queued retries). If
    // the server refuses for permission/authorship, restore the quote.
    void deleteQuoteFromSupabase(stateRef.current, quote.id).then((result) => {
      if (result === 'denied') {
        setState((current) => (current.quotes.some((item) => item.id === quote.id)
          ? current
          : { ...current, quotes: [quote, ...current.quotes] }))
        setToast(t('The server did not delete this quote. It is back in your list.'))
      }
    })
  }

  const selectedQuote =
    view.name === 'detail' || view.name === 'proposal'
      ? displayState.quotes.find((quote) => quote.id === view.quoteId)
      : undefined
  const editingQuote =
    view.name === 'editor' && view.quoteId
      ? displayState.quotes.find((quote) => quote.id === view.quoteId)
      : undefined

  const accountNeedsOnboarding = Boolean(authUserId && state.settings.onboardingAccountId !== authUserId)
  if (loadingTimedOut && waitingForWorkspace) {
    return (
      <main className="onboarding-page"><section className="onboarding-card"><Logo />
        <p className="onboarding-intro">{t('This is taking longer than usual. Check your connection and try again.')}</p>
        <div className="inline-actions">
          <button type="button" className="primary-button" onClick={() => window.location.reload()}>{t('Try again')}</button>
          <button type="button" className="secondary-button" onClick={() => { void supabase?.auth.signOut().then(() => window.location.assign('/login')) }}>{t('Sign out')}</button>
        </div>
      </section></main>
    )
  }
  if (!authChecked) {
    return <main className="ctq-loading"><div className="ctq-loading-inner"><div className="ctq-loading-lockup"><Logo /><div className="ctq-loading-bar"><span /></div></div><small className="ctq-loading-tag">Price it · Send it · Close it</small></div></main>
  }
  if (supabase && !authUserId && /(^|\.)crushthequote\.com$/.test(window.location.hostname)) {
    window.location.replace('https://crushthequote.com/')
    return <main className="ctq-loading"><div className="ctq-loading-inner"><div className="ctq-loading-lockup"><Logo /><div className="ctq-loading-bar"><span /></div></div><small className="ctq-loading-tag">Price it · Send it · Close it</small></div></main>
  }
  if (authUserId && accessRemoved) {
    return (
      <main className="onboarding-page"><section className="onboarding-card"><Logo />
        <p className="onboarding-intro">{t('Your team access was removed. Ask the company owner to invite you again.')}</p>
        <div className="inline-actions">
          <button type="button" className="secondary-button" onClick={() => { void supabase?.auth.signOut().then(() => window.location.assign('/login')) }}>{t('Sign out')}</button>
        </div>
      </section></main>
    )
  }
  if (authUserId && membershipError) {
    return (
      <main className="onboarding-page"><section className="onboarding-card"><Logo />
        <p className="onboarding-intro">{t('We could not confirm your team permissions. Check your connection and try again.')}</p>
        <div className="inline-actions">
          <button type="button" className="primary-button" onClick={() => window.location.reload()}>{t('Try again')}</button>
          <button type="button" className="secondary-button" onClick={() => { void supabase?.auth.signOut().then(() => window.location.assign('/login')) }}>{t('Sign out')}</button>
        </div>
      </section></main>
    )
  }
  if (authUserId && !serverReady) {
    const LoadingIcon = [Hammer, Lightbulb, Wrench, Droplet, AirVent, Zap, Drill][Math.floor(Math.random() * 7)]
    return <main className="ctq-loading"><div className="ctq-loading-inner"><div className="ctq-loading-icon"><LoadingIcon size={62} strokeWidth={1.15} /></div><div className="ctq-loading-lockup"><Logo /><div className="ctq-loading-bar"><span /></div></div><small className="ctq-loading-tag">Price it · Send it · Close it</small></div></main>
  }
  if (!state.settings.onboardingCompleted || accountNeedsOnboarding) {
    const onboardingSettings = accountNeedsOnboarding
      ? { ...displayState.settings, onboardingCompleted: false, businessName: '', ownerName: '', selectedPlan: undefined, billingPeriod: undefined, planSelectedAt: undefined, trialStartedAt: undefined, trialEndsAt: undefined }
      : displayState.settings
    return (
      <Onboarding
        settings={onboardingSettings}
        onComplete={(settings) => {
          setState((current) => ({ ...current, settings: { ...settings, onboardingAccountId: authUserId ?? settings.onboardingAccountId } }))
          setView({ name: 'today' })
        }}
      />
    )
  }

  const seenApprovals = new Set(JSON.parse(window.localStorage.getItem('ctq-seen-approvals-' + (authUserId ?? '')) || '[]') as string[])
  // Seen keys carry the decision status, so a quote approved once and
  // later sent back with changes requested counts as a fresh notice.
  const noticeSeen = (quote: Quote) => seenApprovals.has(quote.id)
    || seenApprovals.has(`${quote.id}:${quote.internalApproval?.status}:${quote.internalApproval?.decidedAt ?? ''}`)
  const notificationCount = (access.isOwner || access.permissions.approveQuotes)
    ? state.quotes.filter((quote) => canApproveQuote(access, quote)).length
    : state.quotes.filter((quote) => (quote.internalApproval?.status === 'approved' || quote.internalApproval?.status === 'changes_requested') && isOwnQuote(access, quote) && !noticeSeen(quote)).length
  const plan = state.settings.selectedPlan ?? 'starter'
  const trial = trialState(state.settings)
  const daysLeft = trialDaysLeft(state.settings)
  // Every creation path (new, mobile +, duplicate, templates, change
  // order, editor save of a brand-new quote) goes through this gate,
  // always against the REAL plan — a preview never creates for free.
  const creationAllowed = () => {
    if (!canCreateQuotes(access)) { setToast(t('Your team permissions do not include creating quotes.')); return false }
    if (!canCreateAnotherQuote(state)) { setToast(t('Starter includes 10 quotes a month. Upgrade to Pro for unlimited quotes.')); return false }
    return true
  }
  const openQuotes = state.quotes.filter((quote) => isOpen(quote) && !quote.archived)
  const canSeeTeam = canInviteMembers(access) || canRemoveMembers(access)
  const openNotices = () => {
    const decidedIds = state.quotes
      .filter((quote) => quote.internalApproval?.status === 'approved' || quote.internalApproval?.status === 'changes_requested')
      .map((quote) => `${quote.id}:${quote.internalApproval?.status}:${quote.internalApproval?.decidedAt ?? ''}`)
    window.localStorage.setItem('ctq-seen-approvals-' + (authUserId ?? ''), JSON.stringify(decidedIds))
    setMoreOpen(false)
    setView({ name: 'notices' })
  }
  const goMobile = (next: View) => { setMoreOpen(false); setView(next) }
  const startNewQuote = () => {
    if (!creationAllowed()) return
    setMoreOpen(false)
    setTemplateDraft(null)
    setView({ name: 'editor' })
  }

  return (
    <I18nProvider locale={locale}>
    <PlanLockProvider onSeePlans={() => canManageSettings(access) ? setView({ name: 'settings' }) : setToast(t('Ask the owner or an administrator to change company settings.'))}>
    <div className="app-shell">
      <aside className="sidebar">
        <Logo />
        <p className="tagline">{t('Price it. Send it. Close it.')}</p>
        <button type="button" className="sidebar-user sidebar-user-card" onClick={() => setView({ name: 'profile' })} aria-label={t('My profile')}>
          <span className="avatar">{initials(state.settings.ownerName)}</span>
          <span>
            <strong>{state.profile?.name || state.settings.ownerName}</strong>
            <small>{state.settings.businessName}{membership ? ` · ${t(membership.role === 'owner' ? 'Owner' : membership.role === 'admin' ? 'Administrator' : membership.role === 'manager' ? 'Manager' : 'Team member')}` : ''}</small>
          </span>
          <Settings size={18} className="sidebar-user-gear" />
        </button>
        <nav className="side-nav" aria-label={t('Main navigation')}>
          <button
            className={view.name === 'today' ? 'active' : ''}
            onClick={() => setView({ name: 'today' })}
          >
            <LayoutDashboard size={19} /> {t('Today')}
          </button>
          <button
            className={view.name === 'quotes' ? 'active' : ''}
            onClick={() => setView({ name: 'quotes' })}
          >
            <FileText size={19} /> {t('Quotes')}
            <span className="nav-count">{state.quotes.filter(isOpen).length}</span>
          </button>
          <button
            className={view.name === 'tools' ? 'active' : ''}
            onClick={() => setView({ name: 'tools' })}
          >
            <Wrench size={19} /> {t('Tools')}
          </button>
          {canSeeTeam ? (
          <button
            className={view.name === 'team' ? 'active' : ''}
            onClick={() => setView({ name: 'team' })}
          >
            <Users size={19} /> {t('Team')}
          </button>
          ) : null}
          {canManageSettings(access) ? (
            <button
              className={view.name === 'settings' ? 'active' : ''}
              onClick={() => setView({ name: 'settings' })}
            >
              <Settings size={19} /> {t('Company settings')}
            </button>
          ) : null}
          <button className={view.name === 'notices' ? 'active' : ''} onClick={openNotices}>
            <Bell size={19} /> {t('Notifications')}
            {notificationCount > 0 ? <span className="nav-count">{notificationCount}</span> : null}
          </button>
          <button className={view.name === 'chat' ? 'active' : ''} onClick={() => setView({ name: 'chat' })}>
            <span className={unreadChat > 0 ? 'chat-icon active' : 'chat-icon'}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path className="bubble-back" d="M17.5 4.5c2.8.7 4.5 2.9 4.5 5.7 0 3.4-2.7 6.1-6.1 6.1h-1l-2.7 2.4v-2.6" />
                <path className="bubble-front" d="M6.8 3.2h7.4c3 0 5.3 2.3 5.3 5.2v4.2c0 2.9-2.3 5.2-5.3 5.2H9.4L5 21.5v-3.9C3.5 16.7 2.5 15 2.5 12.6V8.4c0-2.9 1.9-5.2 4.3-5.2z" />
                <path className="bubble-line line-1" d="M6.5 8h9" />
                <path className="bubble-line line-2" d="M6.5 11.4h9" />
                <path className="bubble-line line-3" d="M6.5 14.8h6" />
              </svg>
            </span> {t('Team chat')}
            {unreadChat > 0 ? <span className="nav-count">{unreadChat}</span> : null}
          </button>
        </nav>
        {canCreateQuotes(access) ? (
        <button
          className="primary-button sidebar-cta"
          onClick={startNewQuote}
        >
          <Plus size={19} /> {t('New quote')}
        </button>
        ) : null}
        {!access.isOwner ? (
          <div className="alpha-card plan-usage-card">
            <button type="button" className="secondary-button" style={{ width: '100%' }} onClick={() => { void supabase?.auth.signOut().then(() => window.location.assign('/login')) }}>{t('Sign out')}</button>
          </div>
        ) : (
        <div className="alpha-card plan-usage-card">
          {effectivePlan(displayState.settings) === 'starter' ? (
            <>
              <span className="alpha-badge">STARTER</span>
              <strong>{quotesCreatedThisMonth(state)} {t('of')} {STARTER_MONTHLY_QUOTE_LIMIT} {t('quotes this month')}</strong>
              <div className="plan-usage-bar"><span style={{ width: `${Math.min(100, (quotesCreatedThisMonth(state) / STARTER_MONTHLY_QUOTE_LIMIT) * 100)}%` }} /></div>
              <p>{t('Pro removes the limit and unlocks the closing tools.')}</p>
              <button type="button" className="primary-button" onClick={() => setView({ name: 'settings' })}>{t('Upgrade to Pro')}</button>
            </>
          ) : trial === 'active' && !planPreview ? (
            <>
              <span className="alpha-badge">TRIAL</span>
              <strong>{daysLeft !== null ? `${daysLeft} ${t('days of Business left')}` : t('Business unlocked')}</strong>
              <p>{t('Then your plan renews. Cancel anytime before day 16.')}</p>
              <button type="button" className="primary-button" onClick={() => setView({ name: 'settings' })}>{t('Choose my plan')}</button>
            </>
          ) : (
            <>
              <span className="alpha-badge">{PLAN_LABELS[planPreview ?? plan].toUpperCase()}</span>
              <strong>{openQuotes.length} {t('quotes waiting for an answer')}</strong>
              <p>{t('Open the Rescue Center to bring them back.')}</p>
              <button type="button" className="secondary-button" onClick={() => setView({ name: 'tools' })}>{t('Tools')}</button>
            </>
          )}
        </div>
        )}
      </aside>

      <main className="main">
        {access.isOwner && planPreview ? (
          <div className="trial-banner">
            <span>{t('Previewing {plan} — this does not change your plan.', { plan: PLAN_LABELS[planPreview] })}</span>
            <button type="button" onClick={() => setPlanPreview(null)}>{t('Exit preview')}</button>
          </div>
        ) : access.isOwner && trial === 'active' ? (
          <div className="trial-banner">
            <span>{t('Trial')} · Business{daysLeft !== null ? ` · ${daysLeft} ${t('days left')}` : ''} · {t('Card upfront, then your plan renews on day 16 unless you cancel or change plan.')}</span>
            <button type="button" onClick={() => setView({ name: 'settings' })}>{t('Choose my plan')}</button>
          </div>
        ) : access.isOwner && trial === 'expired' ? (
          <div className="trial-banner">
            <span>{t('Your 15-day trial ended. You are on Starter now.')}</span>
            <button type="button" onClick={() => setView({ name: 'settings' })}>{t('Choose my plan')}</button>
          </div>
        ) : null}
        <header className="mobile-header">
          <Logo />
          <button
            className="icon-button"
            onClick={() => setView(canManageSettings(access) ? { name: 'settings' } : { name: 'profile' })}
            aria-label={canManageSettings(access) ? t('Company settings') : t('My profile')}
          >
            <Settings size={20} />
          </button>
        </header>

        {view.name === 'today' && (
          <TodayView
            state={{ ...displayState, quotes: displayState.quotes.filter((quote) => !quote.archived) }}
            money={money}
            access={access}
            onNew={startNewQuote}
            onOpen={(quoteId) => setView({ name: 'detail', quoteId })}
            onQuotes={() => setView({ name: 'quotes' })}
            hideCompanyResults={!canSeeMetrics(access)}
            onGoalsChange={(monthlyRevenueGoal, annualRevenueGoal) => {
              if (!canSeeMetrics(access)) return
              setState((current) => ({
                ...current,
                settings: { ...current.settings, monthlyRevenueGoal, annualRevenueGoal },
              }))
            }}
          />
        )}

        {view.name === 'quotes' && (
          <QuotesView
            state={displayState}
            money={money}
            access={access}
            onNew={startNewQuote}
            onOpen={(quoteId) => setView({ name: 'detail', quoteId })}
            onDelete={deleteQuote}
            onUseTemplate={(templateId) => {
              if (!creationAllowed()) return
              const template = state.quoteTemplates?.find((item) => item.id === templateId)
              if (!template) return
              const now = new Date()
              setTemplateDraft({ ...template.quote, id: uid('quote'), number: nextQuoteNumber(state.quotes), clientName: '', clientEmail: '', clientPhone: '', address: '', status: 'draft', createdAt: now.toISOString(), updatedAt: now.toISOString(), sentAt: undefined, viewedAt: undefined, followUpAt: undefined, validUntil: addDays(now, state.settings.proposalValidityDays), selectedOptionalIds: [], signatureName: undefined, signedAt: undefined, archived: false, internalApproval: undefined, invoice: undefined, createdById: access.userId ?? undefined, createdByName: access.userName, activity: [{ id: uid('activity'), type: 'created', label: t('Created from template {name}', { name: template.name }), createdAt: now.toISOString() }] })
              setView({ name: 'editor' })
            }}
            readyTemplates={readyMadeTemplates(state.settings)}
            readyTemplatesLocked={!canUseReadyTemplates(displayState.settings)}
            onUseReadyTemplate={(template) => {
              if (!creationAllowed()) return
              if (!canUseReadyTemplates(displayState.settings)) { setToast(t('Ready-made templates are included in Pro and Business.')); return }
              const now = new Date()
              setTemplateDraft({ ...template.quote, items: template.quote.items.map((item) => ({ ...item, id: uid('item') })), id: uid('quote'), number: nextQuoteNumber(state.quotes), clientName: '', clientEmail: '', clientPhone: '', address: '', status: 'draft', createdAt: now.toISOString(), updatedAt: now.toISOString(), validUntil: addDays(now, state.settings.proposalValidityDays), selectedOptionalIds: [], internalApproval: undefined, invoice: undefined, createdById: access.userId ?? undefined, createdByName: access.userName, activity: [{ id: uid('activity'), type: 'created', label: t('Created from template {name}', { name: template.name }), createdAt: now.toISOString() }] })
              setView({ name: 'editor' })
            }}
            onArchive={(quote) => {
              if (!canEditQuote(access, quote)) { setToast(t('You do not have permission to edit this quote.')); return }
              setState((current) => ({ ...current, quotes: current.quotes.map((item) => item.id === quote.id ? { ...item, archived: !item.archived, updatedAt: new Date().toISOString() } : item) }))
              setToast(quote.archived ? t('Quote restored.') : t('Quote archived. Find it in Archived.'))
            }}
          />
        )}

        {view.name === 'profile' && (
          <ProfileView state={displayState} email={authEmail} onSave={(profile) => {
            setState((current) => ({ ...current, profile }))
            if (supabase && authUserId) void supabase.from('profiles').upsert({ user_id: authUserId, display_name: profile.name, phone: profile.phone, photo_url: profile.photo || null }).then(({ error }) => { if (error) setToast(friendlyError(t, error)) })
            if (authUserId) window.localStorage.setItem('ctq-profile-done-' + authUserId, '1')
            if (authUserId) window.localStorage.setItem(profileNameKey(authUserId), profile.name)
            setView({ name: 'today' })
          }} />
        )}

        {view.name === 'notices' && (
          <NoticesView quotes={(access.isOwner || access.permissions.approveQuotes) ? state.quotes : state.quotes.filter((quote) => isOwnQuote(access, quote))} userId={authUserId} seen={seenApprovals} onOpen={(quoteId) => setView({ name: 'detail', quoteId })} />
        )}

        {view.name === 'chat' && (
          <ChatView companyId={companyId} userId={authUserId} userName={state.profile?.name || state.settings.ownerName} />
        )}

        {view.name === 'team' && (
          <TeamView state={displayState} realSettings={state.settings} access={access} onInvitesChange={(teamInvites) => setState((current) => ({ ...current, teamInvites }))} />
        )}

        {view.name === 'tools' && (
          <ToolsView
            state={{ ...displayState, quotes: displayState.quotes.filter((quote) => !quote.archived) }}
            money={money}
            access={access}
            onOpen={(quoteId) => setView({ name: 'detail', quoteId })}
            onTemplatesChange={(templates: PriceTemplate[]) => {
              if (!access.permissions.seeCosts || !planAtLeast(state.settings, 'pro')) return
              setState((current) => ({ ...current, templates }))
            }}
          />
        )}

        {view.name === 'editor' && ((editingQuote && !canEditQuote(access, editingQuote)) || (!editingQuote && !canCreateQuotes(access))) && (
          <section className="panel">
            <p>{t('You do not have permission to edit this quote.')}</p>
            <button type="button" className="secondary-button" onClick={() => setView(editingQuote ? { name: 'detail', quoteId: editingQuote.id } : { name: 'quotes' })}>{t('Back')}</button>
          </section>
        )}
        {view.name === 'editor' && !(editingQuote && !canEditQuote(access, editingQuote)) && (editingQuote || canCreateQuotes(access)) && (
          <QuoteEditor
            key={editingQuote?.id ?? templateDraft?.id ?? 'new-quote'}
            initialQuote={editingQuote ?? templateDraft ?? blankQuote(displayState.settings, displayState.quotes, { id: access.userId, name: access.userName })}
            settings={displayState.settings}
            templates={displayState.templates ?? []}
            onTemplatesChange={(templates: PriceTemplate[]) => { if (access.permissions.seeCosts && planAtLeast(state.settings, 'pro')) setState((current) => ({ ...current, templates })) }}
            photoLibrary={displayState.photoLibrary ?? []}
            onPhotoLibraryChange={(photoLibrary) => setState((current) => ({ ...current, photoLibrary }))}
            money={money}
            access={access}
            onCancel={() =>
              editingQuote
                ? setView({ name: 'detail', quoteId: editingQuote.id })
                : setView({ name: 'quotes' })
            }
            onSave={(quote, destination) => {
              if (!editingQuote && !state.quotes.some((item) => item.id === quote.id) && !creationAllowed()) return
              if (editingQuote ? !canEditQuote(access, editingQuote) : !canCreateQuotes(access)) {
                setToast(t('You do not have permission to edit this quote.'))
                return
              }
              let toSave = quote
              if (!toSave.createdById && (!editingQuote || isOwnQuote(access, toSave))) {
                toSave = { ...toSave, createdById: access.userId ?? undefined, createdByName: access.userName }
              }
              // Editing an approved quote sends it back for approval:
              // the superior approved the old content, not the new one.
              if (needsInternalApproval(access)
                && editingQuote?.internalApproval?.status === 'approved'
                && toSave.internalApproval?.status === 'approved') {
                const strip = (value: Quote) => {
                  const { internalApproval: _a, activity: _b, updatedAt: _c, status: _d, sentAt: _e, followUpAt: _f, ...rest } = value
                  return JSON.stringify(rest)
                }
                if (strip(editingQuote) !== strip(toSave)) {
                  toSave = {
                    ...toSave,
                    status: 'draft',
                    internalApproval: {
                      status: 'pending', requestedBy: access.userName,
                      requestedById: access.userId ?? undefined, requestedAt: new Date().toISOString(),
                    },
                  }
                }
              }
              if (toSave.status === 'sent' && !canSendQuote(access, toSave)) {
                setToast(t('Waiting for approval from a manager or the owner. Sending unlocks after approval.'))
                return
              }
              const saved = updateQuote(
                toSave,
                toSave.status === 'sent'
                  ? t('Proposal sent to {name}', { name: toSave.clientName || t('Client') })
                  : undefined,
                toSave.status === 'sent' ? 'sent' : 'updated',
              )
              setTemplateDraft(null)
              setToast(
                toSave.status === 'sent' ? t('Proposal marked as sent.') : t('Draft saved.'),
              )
              setView(
                destination === 'proposal'
                  ? { name: 'proposal', quoteId: saved.id }
                  : { name: 'detail', quoteId: saved.id },
              )
            }}
          />
        )}

        {view.name === 'detail' && selectedQuote && (
          <QuoteDetail
            quote={selectedQuote}
            settings={displayState.settings}
            money={moneyForQuote(selectedQuote)}
            access={access}
            onBack={() => setView({ name: 'quotes' })}
            onEdit={() => setView({ name: 'editor', quoteId: selectedQuote.id })}
            onProposal={() => setView({ name: 'proposal', quoteId: selectedQuote.id })}
            onUpdate={(quote, label, type) => {
              const approvalDecision = canApproveQuote(access, selectedQuote)
                && quote.internalApproval?.status !== 'pending'
              const requestingApproval = quote.internalApproval?.status === 'pending'
                && (canEditQuote(access, quote) || isOwnQuote(access, quote))
              const sendingApproved = quote.status === 'sent' && canSendQuote(access, selectedQuote)
              if (!canEditQuote(access, selectedQuote) && !approvalDecision && !requestingApproval && !sendingApproved) {
                setToast(t('You do not have permission to edit this quote.'))
                return
              }
              if (quote.status === 'sent' && selectedQuote.status !== 'sent' && !canSendQuote(access, selectedQuote)) {
                setToast(t('Waiting for approval from a manager or the owner. Sending unlocks after approval.'))
                return
              }
              updateQuote(quote, label, type)
              if (label) setToast(label)
            }}
            onDuplicate={() => {
              if (!creationAllowed()) return
              const now = new Date()
              const copy: Quote = {
                ...selectedQuote,
                id: uid('quote'),
                number: nextQuoteNumber(state.quotes),
                status: 'draft',
                createdAt: now.toISOString(),
                updatedAt: now.toISOString(),
                sentAt: undefined,
                viewedAt: undefined,
                followUpAt: undefined,
                validUntil: addDays(now, state.settings.proposalValidityDays),
                lostReason: undefined,
                selectedOptionalIds: [],
                internalApproval: undefined,
                invoice: undefined,
                signatureName: undefined,
                signedAt: undefined,
                createdById: access.userId ?? undefined,
                createdByName: access.userName,
                activity: [
                  {
                    id: uid('activity'),
                    type: 'created',
                    label: t('Duplicated from {number}', { number: selectedQuote.number }),
                    createdAt: now.toISOString(),
                  },
                ],
              }
              updateQuote(copy)
              setToast(t('Quote duplicated as a new draft.'))
              setView({ name: 'editor', quoteId: copy.id })
            }}
            onSaveTemplate={() => {
              if (!access.permissions.seeCosts) { setToast(t('Costs and margin are hidden by your team permissions.')); return }
              if (!planAtLeast(displayState.settings, 'pro')) { setToast(t('Templates are included in Pro and Business.')); return }
              const template: QuoteTemplate = { id: uid('qtemplate'), name: selectedQuote.projectTitle || selectedQuote.number, createdAt: new Date().toISOString(), quote: { ...selectedQuote, clientName: '', clientEmail: '', clientPhone: '', address: '', signatureName: undefined, signedAt: undefined } }
              setState((current) => ({ ...current, quoteTemplates: [template, ...(current.quoteTemplates ?? [])] }))
              setToast(t('Template saved. Use it from Quotes.'))
            }}
            onChangeOrder={() => {
              if (!creationAllowed()) return
              if (!planAtLeast(displayState.settings, 'pro')) { setToast(t('Change orders are included in Pro and Business.')); return }
              const now = new Date()
              const copy: Quote = { ...selectedQuote, id: uid('quote'), number: nextQuoteNumber(state.quotes), projectTitle: `${t('Change order')} — ${selectedQuote.projectTitle}`, status: 'draft', createdAt: now.toISOString(), updatedAt: now.toISOString(), sentAt: undefined, viewedAt: undefined, followUpAt: undefined, validUntil: addDays(now, state.settings.proposalValidityDays), selectedOptionalIds: [], signatureName: undefined, signedAt: undefined, archived: false, internalApproval: undefined, invoice: undefined, createdById: access.userId ?? undefined, createdByName: access.userName, activity: [{ id: uid('activity'), type: 'created', label: t('Change order from {number}', { number: selectedQuote.number }), createdAt: now.toISOString() }] }
              updateQuote(copy)
              setToast(t('Change order created as a new draft.'))
              setView({ name: 'editor', quoteId: copy.id })
            }}
            onDelete={() => {
              deleteQuote(selectedQuote)
              setView({ name: 'quotes' })
            }}
          />
        )}

        {view.name === 'proposal' && selectedQuote && (
          <CustomerProposal
            quote={selectedQuote}
            settings={displayState.settings}
            money={moneyForQuote(selectedQuote)}
            access={access}
            onBack={() => setView({ name: 'detail', quoteId: selectedQuote.id })}
            onUpdate={(quote, label, type) => {
              const requestingApproval = quote.internalApproval?.status === 'pending'
                && (canEditQuote(access, quote) || isOwnQuote(access, quote))
              const sendingApproved = quote.status === 'sent' && canSendQuote(access, selectedQuote)
              if (!canEditQuote(access, selectedQuote) && !requestingApproval && !sendingApproved) {
                setToast(t('You do not have permission to edit this quote.'))
                return
              }
              updateQuote(quote, label, type)
              if (label) setToast(label)
            }}
          />
        )}

        {view.name === 'settings' && (
          <SettingsView
            state={baseDisplayState}
            access={access}
            planPreview={planPreview}
            onPlanPreview={(preview) => { if (access.isOwner) setPlanPreview(preview) }}
            onLanguageChange={changeLanguage}
            onSave={(settings) => {
              if (!canManageSettings(access)) { setToast(t('Ask the owner or an administrator to change company settings.')); return }
              // Plan/trial are never written from Settings (preview or
              // otherwise); the server copy is the source of truth.
              setState((current) => ({
                ...current,
                settings: {
                  ...settings,
                  selectedPlan: current.settings.selectedPlan,
                  billingPeriod: current.settings.billingPeriod,
                  planSelectedAt: current.settings.planSelectedAt,
                  trialStartedAt: current.settings.trialStartedAt,
                  trialEndsAt: current.settings.trialEndsAt,
                },
              }))
              setToast(t('Settings saved.'))
            }}
            onReset={() => {
              if (!canManageSettings(access)) { setToast(t('Ask the owner or an administrator to change company settings.')); return }
              setState({
                ...seedState,
                settings: {
                  ...seedState.settings,
                  locale,
                  country: state.settings.country,
                  currency: state.settings.currency,
                  onboardingCompleted: true,
                },
              })
              setView({ name: 'today' })
              setToast(t('Demo data reset.'))
            }}
          />
        )}
      </main>

      {moreOpen ? (
        <div className="mobile-more-backdrop" onClick={() => setMoreOpen(false)}>
          <div
            className="mobile-more-sheet"
            role="dialog"
            aria-label={t('More')}
            onClick={(event) => event.stopPropagation()}
          >
            <button type="button" className={view.name === 'chat' ? 'active' : ''} onClick={() => goMobile({ name: 'chat' })}>
              <span className={unreadChat > 0 ? 'chat-icon active' : 'chat-icon'}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path className="bubble-back" d="M17.5 4.5c2.8.7 4.5 2.9 4.5 5.7 0 3.4-2.7 6.1-6.1 6.1h-1l-2.7 2.4v-2.6" />
                  <path className="bubble-front" d="M6.8 3.2h7.4c3 0 5.3 2.3 5.3 5.2v4.2c0 2.9-2.3 5.2-5.3 5.2H9.4L5 21.5v-3.9C3.5 16.7 2.5 15 2.5 12.6V8.4c0-2.9 1.9-5.2 4.3-5.2z" />
                  <path className="bubble-line line-1" d="M6.5 8h9" />
                  <path className="bubble-line line-2" d="M6.5 11.4h9" />
                  <path className="bubble-line line-3" d="M6.5 14.8h6" />
                </svg>
              </span>
              <span>{t('Team chat')}</span>
              {unreadChat > 0 ? <span className="nav-count">{unreadChat}</span> : null}
            </button>
            <button type="button" className={view.name === 'notices' ? 'active' : ''} onClick={openNotices}>
              <Bell size={20} />
              <span>{t('Notifications')}</span>
              {notificationCount > 0 ? <span className="nav-count">{notificationCount}</span> : null}
            </button>
            {canSeeTeam ? (
              <button type="button" className={view.name === 'team' ? 'active' : ''} onClick={() => goMobile({ name: 'team' })}>
                <Users size={20} />
                <span>{t('Team')}</span>
              </button>
            ) : null}
            <button type="button" className={view.name === 'profile' ? 'active' : ''} onClick={() => goMobile({ name: 'profile' })}>
              <UserRound size={20} />
              <span>{t('My profile')}</span>
            </button>
          </div>
        </div>
      ) : null}

      <nav className="mobile-nav" aria-label={t('Mobile navigation')}>
        <button
          className={view.name === 'today' ? 'active' : ''}
          onClick={() => goMobile({ name: 'today' })}
        >
          <LayoutDashboard size={20} />
          <span>{t('Today')}</span>
        </button>
        <button
          className={view.name === 'quotes' ? 'active' : ''}
          onClick={() => goMobile({ name: 'quotes' })}
        >
          <FileText size={20} />
          <span>{t('Quotes')}</span>
        </button>
        <button
          className="mobile-new"
          onClick={startNewQuote}
          aria-label={t('New quote')}
        >
          <Plus size={24} />
        </button>
        <button
          className={view.name === 'tools' ? 'active' : ''}
          onClick={() => goMobile({ name: 'tools' })}
        >
          <Wrench size={20} />
          <span>{t('Tools')}</span>
        </button>
        <button
          className={moreOpen || ['chat', 'notices', 'team', 'profile'].includes(view.name) ? 'active' : ''}
          onClick={() => setMoreOpen((open) => !open)}
          aria-expanded={moreOpen}
          aria-haspopup="dialog"
        >
          <MoreHorizontal size={20} />
          <span>{t('More')}</span>
          {unreadChat + notificationCount > 0 ? (
            <span className="mobile-nav-badge">{unreadChat + notificationCount}</span>
          ) : null}
        </button>
      </nav>

      {toast ? (
        <div className="toast" role="status">
          <BadgeCheck size={18} /> {toast}
        </div>
      ) : null}
    </div>
    </PlanLockProvider>
    </I18nProvider>
  )
}
