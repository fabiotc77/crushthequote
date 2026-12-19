import { useEffect, useMemo, useState } from 'react'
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
  I18nProvider,
  detectDeviceLocale,
  detectDeviceRegion,
  normalizeLocale,
  regionForLocale,
  type SupportedLocale,
} from './lib/i18n'
import { addDays, formatCurrency } from './lib/pricing'
import { loadCompanySettings, loadQuotesFromSupabase, syncQuotesToSupabase } from './lib/quoteSync'
import { dispatchQuoteStatusWebhooks } from './lib/integrations'
import { effectivePlan, PLAN_LABELS, quotesCreatedThisMonth, STARTER_MONTHLY_QUOTE_LIMIT, starterLimitReached } from './lib/plan'
import { supabase } from './lib/supabase'
import type { AppState, CompanySettings, PriceTemplate, Quote, QuoteTemplate } from './types'

const STORAGE_KEY = 'crushthequote-alpha-v1'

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

function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return withDetectedLocale(seedState)
    const parsed = JSON.parse(raw) as AppState
    if (parsed.version !== 1 || !Array.isArray(parsed.quotes)) {
      return withDetectedLocale(seedState)
    }
    return withDetectedLocale({ ...parsed, settings: { ...parsed.settings, locale: normalizeLocale(parsed.settings.locale) }, templates: parsed.templates ?? seedState.templates })
  } catch {
    return withDetectedLocale(seedState)
  }
}

function nextQuoteNumber(quotes: Quote[]) {
  const max = quotes.reduce((highest, quote) => {
    const numeric = Number(quote.number.replace(/\D/g, ''))
    return Number.isFinite(numeric) ? Math.max(highest, numeric) : highest
  }, 1048)
  return `CTQ-${max + 1}`
}

function blankQuote(settings: CompanySettings, quotes: Quote[]): Quote {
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
    return <I18nProvider locale="en-US"><JoinTeam /></I18nProvider>
  }
  const [state, setState] = useState<AppState>(loadState)
  const [view, setView] = useState<View>({ name: 'today' })
  const [templateDraft, setTemplateDraft] = useState<Quote | null>(null)
  const [toast, setToast] = useState('')
  useEffect(() => {
    const handler = (event: Event) => setToast((event as CustomEvent).detail as string)
    window.addEventListener('ctq-sync-error', handler)
    return () => window.removeEventListener('ctq-sync-error', handler)
  }, [])
  const [authUserId, setAuthUserId] = useState<string | null>(null)
  const [authEmail, setAuthEmail] = useState('')
  const [membership, setMembership] = useState<{ role: string; permissions?: Record<string, boolean> } | null>(null)
  const [serverReady, setServerReady] = useState(false)
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [unreadChat, setUnreadChat] = useState(0)
  const [moreOpen, setMoreOpen] = useState(false)
  useEffect(() => {
    if (!supabase || !companyId || !authUserId) return
    const check = async () => {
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

  useEffect(() => {
    if (!supabase) return
    let active = true
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setAuthUserId(data.session?.user.id ?? null)
      setAuthEmail(data.session?.user.email ?? '')
      setAuthChecked(true)
      const joinToken = window.localStorage.getItem('ctq-join-token')
      if (data.session) {
        void (async () => {
          if (joinToken) {
            window.localStorage.removeItem('ctq-join-token')
            await supabase!.rpc('accept_team_invite', { invite_token: joinToken })
          }
          const { data: memberships } = await supabase!.rpc('list_team_members')
          const allRows = (memberships ?? []) as { user_id: string; role: string; permissions?: Record<string, boolean> }[]
          const rows = allRows.filter((row) => row.user_id === data.session!.user.id)
          const companyRow = rows.find((row: any) => row.role !== 'owner') ?? rows[0]
          if ((companyRow as any)?.company_id) setCompanyId((companyRow as any).company_id)
          if ((companyRow as any)?.company_name) {
            setState((current) => ({ ...current, settings: { ...current.settings, businessName: (companyRow as any).company_name } }))
          }
          const myMembership = rows.find((row) => row.role !== 'owner') ?? rows[0] ?? null
          setMembership(myMembership)
          window.localStorage.setItem('ctq-can-send', !myMembership || myMembership.role === 'owner' || (myMembership.role !== 'member' && (myMembership.permissions?.approveQuotes || myMembership.permissions?.sendQuotes)) ? '1' : '0')
          if (supabase) {
            const { data: profileRow } = await supabase.from('profiles').select('display_name, phone, photo_url').eq('user_id', data.session!.user.id).maybeSingle()
            if (profileRow?.display_name) {
              window.localStorage.setItem('ctq-profile-name', profileRow.display_name as string)
              setState((current) => ({ ...current, profile: { name: profileRow.display_name as string, phone: (profileRow.phone as string) || current.profile?.phone || '', photo: (profileRow.photo_url as string) || current.profile?.photo } }))
            }
          }
          const companySettings = await loadCompanySettings(state)
          if (companySettings) setState((current) => ({ ...current, settings: { ...current.settings, businessName: companySettings.businessName || current.settings.businessName, ownerName: companySettings.ownerName || current.settings.ownerName, locale: companySettings.locale || current.settings.locale } }))
          const remoteQuotes = await loadQuotesFromSupabase(state)
          if (remoteQuotes) setState((current) => ({ ...current, quotes: remoteQuotes.filter((quote) => !['quote-kitchen','quote-panel','quote-bathroom','quote-deck','quote-office','quote-roof'].includes(quote.id)) }))
          setServerReady(true)
          const isTeamMember = rows.some((row) => row.role !== 'owner')
          if (rows.length > 0) {
            setState((current) => ({
              ...current,
              settings: { ...current.settings, onboardingCompleted: true, onboardingAccountId: data.session!.user.id },
            }))
          }
          if (isTeamMember) {
            setState((current) => ({
              ...current,
              settings: { ...current.settings, onboardingCompleted: true, onboardingAccountId: data.session!.user.id },
            }))
            if (!window.localStorage.getItem('ctq-profile-done-' + data.session!.user.id)) {
              setView({ name: 'profile' })
            }
          }
        })()
      }
    }).catch(() => { if (active) setAuthChecked(true) })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return
      setAuthUserId(session?.user.id ?? null)
      setAuthChecked(true)
    })
    return () => { active = false; listener.subscription.unsubscribe() }
  }, [])

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    // Beta: when signed in with Supabase configured, mirror quotes to the
    // database. No-op in the local alpha (no env vars / no session).
    if (!serverReady) return
    const timer = window.setTimeout(() => {
      void syncQuotesToSupabase(state)
      dispatchQuoteStatusWebhooks(state)
    }, 800)
    return () => window.clearTimeout(timer)
  }, [state, serverReady])

  useEffect(() => {
    if (!serverReady) return
    const timer = window.setInterval(() => {
      void loadCompanySettings(state).then((companySettings) => {
        if (companySettings?.locale) setState((current) => current.settings.locale === companySettings.locale ? current : { ...current, settings: { ...current.settings, locale: companySettings.locale as string } })
      })
      void loadQuotesFromSupabase(state).then((remoteQuotes) => {
        if (remoteQuotes) setState((current) => ({ ...current, quotes: remoteQuotes.filter((quote) => !['quote-kitchen','quote-panel','quote-bathroom','quote-deck','quote-office','quote-roof'].includes(quote.id)) }))
      })
    }, 15000)
    return () => window.clearInterval(timer)
  }, [serverReady, state])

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

  const locale = normalizeLocale(state.settings.locale)
  const t = createTranslator(locale)
  const displayState = useMemo(() => localizeDemoState(state, locale), [locale, state])
  const money = (value: number) =>
    formatCurrency(value, state.settings.currency, locale)
  const moneyForQuote = (quote?: Quote) => (value: number) =>
    formatCurrency(value, quote?.currency ?? state.settings.currency, locale)
  const changeLanguage = (nextLocale: SupportedLocale) => {
    if (supabase && (!membership || membership.role === 'owner')) {
      void supabase.rpc('set_company_locale', { new_locale: nextLocale })
        .then(({ error }) => { if (error) setToast(error.message) })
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

  const selectedQuote =
    view.name === 'detail' || view.name === 'proposal'
      ? displayState.quotes.find((quote) => quote.id === view.quoteId)
      : undefined
  const editingQuote =
    view.name === 'editor' && view.quoteId
      ? displayState.quotes.find((quote) => quote.id === view.quoteId)
      : undefined

  const accountNeedsOnboarding = Boolean(authUserId && state.settings.onboardingAccountId !== authUserId)
  if (!authChecked) {
    return <main className="onboarding-page"><section className="onboarding-card"><Logo /><p className="onboarding-intro">{t('Loading your workspace...')}</p></section></main>
  }
  if (supabase && !authUserId && /(^|\.)crushthequote\.com$/.test(window.location.hostname)) {
    window.location.replace('https://www.crushthequote.com/')
    return <main className="onboarding-page"><section className="onboarding-card"><Logo /><p className="onboarding-intro">{t('Loading your workspace...')}</p></section></main>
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

  if (membership) {
    window.localStorage.setItem('ctq-can-send', membership.role === 'owner' || (membership.role !== 'member' && (membership.permissions?.approveQuotes || membership.permissions?.sendQuotes)) ? '1' : '0')
  }
  const canApprove = !membership || membership.role === 'owner' || Boolean(membership.permissions?.approveQuotes)
  const seenApprovals = new Set(JSON.parse(window.localStorage.getItem('ctq-seen-approvals-' + (authUserId ?? '')) || '[]') as string[])
  const notificationCount = canApprove
    ? state.quotes.filter((quote) => quote.internalApproval?.status === 'pending').length
    : state.quotes.filter((quote) => quote.internalApproval?.status === 'approved' && !seenApprovals.has(quote.id)).length
  const plan = state.settings.selectedPlan ?? 'trial'
  const trialDaysLeft = state.settings.trialEndsAt
    ? Math.max(0, Math.ceil((new Date(state.settings.trialEndsAt).getTime() - Date.now()) / 86400000))
    : null
  const openQuotes = state.quotes.filter((quote) => isOpen(quote) && !quote.archived)
  const canSeeTeam = !membership || membership.role === 'owner' || Boolean(membership.permissions?.inviteMembers)
  const openNotices = () => {
    const approvedIds = state.quotes.filter((quote) => quote.internalApproval?.status === 'approved').map((quote) => quote.id)
    window.localStorage.setItem('ctq-seen-approvals-' + (authUserId ?? ''), JSON.stringify(approvedIds))
    setMoreOpen(false)
    setView({ name: 'notices' })
  }
  const goMobile = (next: View) => { setMoreOpen(false); setView(next) }

  return (
    <I18nProvider locale={locale}>
    <PlanLockProvider onSeePlans={() => setView({ name: 'settings' })}>
    <div className="app-shell">
      <aside className="sidebar">
        <Logo />
        <p className="tagline">{t('Price it. Send it. Close it.')}</p>
        <button type="button" className="sidebar-user sidebar-user-card" onClick={() => setView({ name: 'profile' })} aria-label={t('My profile')}>
          <span className="avatar">{initials(state.settings.ownerName)}</span>
          <span>
            <strong>{state.profile?.name || state.settings.ownerName}</strong>
            <small>{state.settings.businessName}{membership ? ` · ${membership.role}` : ''}</small>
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
          {!membership || membership.role === 'owner' || membership.permissions?.manageSettings ? (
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
        <button
          className="primary-button sidebar-cta"
          onClick={() => { if (starterLimitReached(state)) { setToast(t('Starter includes 10 quotes a month. Upgrade to Pro for unlimited quotes.')); return } setView({ name: 'editor' }) }}
        >
          <Plus size={19} /> {t('New quote')}
        </button>
        {membership && membership.role !== 'owner' ? (
          <div className="alpha-card plan-usage-card">
            <button type="button" className="secondary-button" style={{ width: '100%' }} onClick={() => { void supabase?.auth.signOut().then(() => window.location.assign('/login')) }}>{t('Sign out')}</button>
          </div>
        ) : (
        <div className="alpha-card plan-usage-card">
          {effectivePlan(state.settings) === 'starter' ? (
            <>
              <span className="alpha-badge">STARTER</span>
              <strong>{quotesCreatedThisMonth(state)} {t('of')} {STARTER_MONTHLY_QUOTE_LIMIT} {t('quotes this month')}</strong>
              <div className="plan-usage-bar"><span style={{ width: `${Math.min(100, (quotesCreatedThisMonth(state) / STARTER_MONTHLY_QUOTE_LIMIT) * 100)}%` }} /></div>
              <p>{t('Pro removes the limit and unlocks the closing tools.')}</p>
              <button type="button" className="primary-button" onClick={() => setView({ name: 'settings' })}>{t('Upgrade to Pro')}</button>
            </>
          ) : plan === 'trial' ? (
            <>
              <span className="alpha-badge">TRIAL</span>
              <strong>{trialDaysLeft !== null ? `${trialDaysLeft} ${t('days of Business left')}` : t('Business unlocked')}</strong>
              <p>{t('Then Pro at US$14.99/month. Cancel anytime before day 16.')}</p>
              <button type="button" className="primary-button" onClick={() => setView({ name: 'settings' })}>{t('Choose my plan')}</button>
            </>
          ) : (
            <>
              <span className="alpha-badge">{PLAN_LABELS[plan].toUpperCase()}</span>
              <strong>{openQuotes.length} {t('quotes waiting for an answer')}</strong>
              <p>{t('Open the Rescue Center to bring them back.')}</p>
              <button type="button" className="secondary-button" onClick={() => setView({ name: 'tools' })}>{t('Tools')}</button>
            </>
          )}
        </div>
        )}
      </aside>

      <main className="main">
        {plan === 'trial' && (!membership || membership.role === 'owner') ? (
          <div className="trial-banner">
            <span>{t('Trial')} · Business{trialDaysLeft !== null ? ` · ${trialDaysLeft} ${t('days left')}` : ''}</span>
            <button type="button" onClick={() => setView({ name: 'settings' })}>{t('Choose my plan')}</button>
          </div>
        ) : null}
        <header className="mobile-header">
          <Logo />
          <button
            className="icon-button"
            onClick={() => setView({ name: 'settings' })}
            aria-label={t('Settings')}
          >
            <Settings size={20} />
          </button>
        </header>

        {view.name === 'today' && (
          <TodayView
            state={{ ...displayState, quotes: displayState.quotes.filter((quote) => !quote.archived) }}
            money={money}
            onNew={() => { if (starterLimitReached(state)) { setToast(t('Starter includes 10 quotes a month. Upgrade to Pro for unlimited quotes.')); return } setView({ name: 'editor' }) }}
            onOpen={(quoteId) => setView({ name: 'detail', quoteId })}
            onQuotes={() => setView({ name: 'quotes' })}
            hideCompanyResults={Boolean(membership && membership.role !== 'owner' && !membership.permissions?.seeMetrics)}
            onGoalsChange={(monthlyRevenueGoal, annualRevenueGoal) =>
              setState((current) => ({
                ...current,
                settings: { ...current.settings, monthlyRevenueGoal, annualRevenueGoal },
              }))
            }
          />
        )}

        {view.name === 'quotes' && (
          <QuotesView
            state={displayState}
            money={money}
            onNew={() => { if (starterLimitReached(state)) { setToast(t('Starter includes 10 quotes a month. Upgrade to Pro for unlimited quotes.')); return } setView({ name: 'editor' }) }}
            onOpen={(quoteId) => setView({ name: 'detail', quoteId })}
            onDelete={(quote) => {
              setState((current) => ({ ...current, quotes: current.quotes.filter((item) => item.id !== quote.id) }))
              setToast(t('Quote deleted.'))
            }}
            onUseTemplate={(templateId) => {
              const template = state.quoteTemplates?.find((item) => item.id === templateId)
              if (!template) return
              const now = new Date()
              setTemplateDraft({ ...template.quote, id: uid('quote'), number: nextQuoteNumber(state.quotes), clientName: '', clientEmail: '', clientPhone: '', address: '', status: 'draft', createdAt: now.toISOString(), updatedAt: now.toISOString(), sentAt: undefined, viewedAt: undefined, followUpAt: undefined, validUntil: addDays(now, state.settings.proposalValidityDays), selectedOptionalIds: [], signatureName: undefined, signedAt: undefined, archived: false, activity: [{ id: uid('activity'), type: 'created', label: t('Created from template {name}', { name: template.name }), createdAt: now.toISOString() }] })
              setView({ name: 'editor' })
            }}
            readyTemplates={readyMadeTemplates(state.settings)}
            readyTemplatesLocked={!canUseReadyTemplates(state.settings)}
            onUseReadyTemplate={(template) => {
              if (!canUseReadyTemplates(state.settings)) { setToast(t('Ready-made templates are included in Pro and Business.')); return }
              const now = new Date()
              setTemplateDraft({ ...template.quote, items: template.quote.items.map((item) => ({ ...item, id: uid('item') })), id: uid('quote'), number: nextQuoteNumber(state.quotes), clientName: '', clientEmail: '', clientPhone: '', address: '', status: 'draft', createdAt: now.toISOString(), updatedAt: now.toISOString(), validUntil: addDays(now, state.settings.proposalValidityDays), selectedOptionalIds: [], activity: [{ id: uid('activity'), type: 'created', label: t('Created from template {name}', { name: template.name }), createdAt: now.toISOString() }] })
              setView({ name: 'editor' })
            }}
            onArchive={(quote) => {
              setState((current) => ({ ...current, quotes: current.quotes.map((item) => item.id === quote.id ? { ...item, archived: !item.archived, updatedAt: new Date().toISOString() } : item) }))
              setToast(quote.archived ? t('Quote restored.') : t('Quote archived. Find it in Archived.'))
            }}
          />
        )}

        {view.name === 'profile' && (
          <ProfileView state={displayState} email={authEmail} onSave={(profile) => {
            setState((current) => ({ ...current, profile }))
            if (supabase && authUserId) void supabase.from('profiles').upsert({ user_id: authUserId, display_name: profile.name, phone: profile.phone, photo_url: profile.photo || null }).then(({ error }) => { if (error) setToast(error.message) })
            if (authUserId) window.localStorage.setItem('ctq-profile-done-' + authUserId, '1')
            window.localStorage.setItem('ctq-profile-name', profile.name)
            setView({ name: 'today' })
          }} />
        )}

        {view.name === 'notices' && (
          <NoticesView quotes={state.quotes} userId={authUserId} seen={seenApprovals} onOpen={(quoteId) => setView({ name: 'detail', quoteId })} />
        )}

        {view.name === 'chat' && (
          <ChatView companyId={companyId} userId={authUserId} userName={state.profile?.name || state.settings.ownerName} />
        )}

        {view.name === 'team' && (
          <TeamView state={displayState} onInvitesChange={(teamInvites) => setState((current) => ({ ...current, teamInvites }))} />
        )}

        {view.name === 'tools' && (
          <ToolsView
            state={{ ...displayState, quotes: displayState.quotes.filter((quote) => !quote.archived) }}
            money={money}
            onOpen={(quoteId) => setView({ name: 'detail', quoteId })}
            onTemplatesChange={(templates: PriceTemplate[]) =>
              setState((current) => ({ ...current, templates }))
            }
          />
        )}

        {view.name === 'editor' && (
          <QuoteEditor
            key={editingQuote?.id ?? templateDraft?.id ?? 'new-quote'}
            initialQuote={editingQuote ?? templateDraft ?? blankQuote(displayState.settings, displayState.quotes)}
            settings={displayState.settings}
            templates={displayState.templates ?? []}
            onTemplatesChange={(templates: PriceTemplate[]) => setState((current) => ({ ...current, templates }))}
            photoLibrary={displayState.photoLibrary ?? []}
            onPhotoLibraryChange={(photoLibrary) => setState((current) => ({ ...current, photoLibrary }))}
            money={money}
            onCancel={() =>
              editingQuote
                ? setView({ name: 'detail', quoteId: editingQuote.id })
                : setView({ name: 'quotes' })
            }
            onSave={(quote, destination) => {
              const saved = updateQuote(
                quote,
                quote.status === 'sent'
                  ? t('Proposal sent to {name}', { name: quote.clientName || t('Client') })
                  : undefined,
                quote.status === 'sent' ? 'sent' : 'updated',
              )
              setToast(
                quote.status === 'sent' ? t('Proposal marked as sent.') : t('Draft saved.'),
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
            onBack={() => setView({ name: 'quotes' })}
            onEdit={() => setView({ name: 'editor', quoteId: selectedQuote.id })}
            onProposal={() => setView({ name: 'proposal', quoteId: selectedQuote.id })}
            onUpdate={(quote, label, type) => {
              updateQuote(quote, label, type)
              if (label) setToast(label)
            }}
            onDuplicate={() => {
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
              const template: QuoteTemplate = { id: uid('qtemplate'), name: selectedQuote.projectTitle || selectedQuote.number, createdAt: new Date().toISOString(), quote: { ...selectedQuote, clientName: '', clientEmail: '', clientPhone: '', address: '', signatureName: undefined, signedAt: undefined } }
              setState((current) => ({ ...current, quoteTemplates: [template, ...(current.quoteTemplates ?? [])] }))
              setToast(t('Template saved. Use it from Quotes.'))
            }}
            onChangeOrder={() => {
              const now = new Date()
              const copy: Quote = { ...selectedQuote, id: uid('quote'), number: nextQuoteNumber(state.quotes), projectTitle: `${t('Change order')} — ${selectedQuote.projectTitle}`, status: 'draft', createdAt: now.toISOString(), updatedAt: now.toISOString(), sentAt: undefined, viewedAt: undefined, followUpAt: undefined, validUntil: addDays(now, state.settings.proposalValidityDays), selectedOptionalIds: [], signatureName: undefined, signedAt: undefined, archived: false, activity: [{ id: uid('activity'), type: 'created', label: t('Change order from {number}', { number: selectedQuote.number }), createdAt: now.toISOString() }] }
              updateQuote(copy)
              setToast(t('Change order created as a new draft.'))
              setView({ name: 'editor', quoteId: copy.id })
            }}
            onDelete={() => {
              setState((current) => ({
                ...current,
                quotes: current.quotes.filter((quote) => quote.id !== selectedQuote.id),
              }))
              setToast(t('Quote deleted.'))
              setView({ name: 'quotes' })
            }}
          />
        )}

        {view.name === 'proposal' && selectedQuote && (
          <CustomerProposal
            quote={selectedQuote}
            settings={displayState.settings}
            money={moneyForQuote(selectedQuote)}
            onBack={() => setView({ name: 'detail', quoteId: selectedQuote.id })}
            onUpdate={(quote, label, type) => {
              updateQuote(quote, label, type)
              if (label) setToast(label)
            }}
          />
        )}

        {view.name === 'settings' && (
          <SettingsView
            state={displayState}
            onLanguageChange={changeLanguage}
            onSave={(settings) => {
              setState((current) => ({ ...current, settings }))
              setToast(t('Settings saved.'))
            }}
            onReset={() => {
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
          onClick={() => goMobile({ name: 'editor' })}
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
