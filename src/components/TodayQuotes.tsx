import { DashboardAnalytics } from './DashboardAnalytics'
import { MoneyMissions } from './MoneyMissions'
import { useMemo, useState } from 'react'
import {
  ArrowRight,
  BellRing,
  CalendarClock,
  ChevronRight,
  CircleDollarSign,
  Eye,
  Flame,
  ListFilter,
  Plus,
  Search,
  Target,
  TrendingUp,
  Archive,
  ArchiveRestore,
  Trash2,
} from 'lucide-react'
import { calculateQuoteTotals, formatDate } from '../lib/pricing'
import { useI18n } from '../lib/i18n'
import type { AppState, Quote, QuoteStatus, QuoteTemplate } from '../types'
import {
  canApproveQuote, canCreateQuotes, canDeleteQuote, canEditQuote, isOwnQuote, type Access,
} from '../lib/permissions'
import {
  dueLabel,
  initials,
  isOpen,
  needsAction,
  StatusPill,
  type MoneyFormatter,
} from './shared'

function QuoteRow({
  quote,
  money,
  locale,
  onOpen,
  onDelete,
  onArchive,
  selected,
  onToggleSelect,
}: {
  quote: Quote
  money: MoneyFormatter
  locale: string
  onOpen: (id: string) => void
  onDelete?: (quote: Quote) => void
  onArchive?: (quote: Quote) => void
  selected?: boolean
  onToggleSelect?: (quote: Quote) => void
}) {
  const { t } = useI18n()
  const totals = calculateQuoteTotals(quote)
  return (
    <div className="quote-row-wrap">
    {onToggleSelect ? <input className="quote-select" type="checkbox" checked={Boolean(selected)} aria-label={t('Select quote')} onChange={() => onToggleSelect(quote)} /> : null}
    <button className="quote-row" onClick={() => onOpen(quote.id)}>
      <span className="avatar">{initials(quote.clientName)}</span>
      <span className="quote-row-main">
        <span className="quote-row-title">
          <strong>{quote.clientName}</strong>
          <StatusPill status={quote.status} />
        </span>
        <span>{quote.projectTitle}</span>
        <small>
          {quote.number} · {t('Valid until')} {formatDate(quote.validUntil, locale)}
        </small>
      </span>
      <span className="quote-row-value">
        <strong>{money(totals.total)}</strong>
        <small className={needsAction(quote) ? 'urgent-text' : ''}>{dueLabel(quote, t)}</small>
      </span>
      <ChevronRight className="row-chevron" size={20} />
    </button>
    {(onArchive || onDelete) ? (
      <div className="quote-row-actions">
        {onArchive ? (
          <button className="icon-button" aria-label={quote.archived ? t('Restore quote') : t('Archive quote')} title={quote.archived ? t('Restore quote') : t('Archive quote')} onClick={() => onArchive(quote)}>
            {quote.archived ? <ArchiveRestore size={18} /> : <Archive size={18} />}
          </button>
        ) : null}
        {onDelete ? (
          <button className="icon-button danger" aria-label={t('Delete quote')} title={t('Delete quote')} onClick={() => onDelete(quote)}>
            <Trash2 size={18} />
          </button>
        ) : null}
      </div>
    ) : null}
    </div>
  )
}

export function TodayView({
  state,
  money,
  access,
  onNew: _onNew,
  onOpen,
  onQuotes,
  onGoalsChange,
  hideCompanyResults,
}: {
  state: AppState
  money: MoneyFormatter
  access: Access
  onNew?: () => void
  onOpen: (id: string) => void
  onQuotes: () => void
  hideCompanyResults?: boolean
  onGoalsChange: (monthlyGoal: number, annualGoal: number) => void
}) {
  const { t } = useI18n()
  const openQuotes = state.quotes.filter(isOpen)
  const actionQuotes = state.quotes
    .filter(needsAction)
    .sort((a, b) => {
      const aTime = a.followUpAt ? new Date(a.followUpAt).getTime() : 0
      const bTime = b.followUpAt ? new Date(b.followUpAt).getTime() : 0
      return aTime - bTime
    })
  const pipelineValue = openQuotes.reduce(
    (sum, quote) => sum + calculateQuoteTotals(quote).total,
    0,
  )
  const approved = state.quotes.filter((quote) => quote.status === 'approved')
  const lost = state.quotes.filter((quote) => quote.status === 'lost')
  const decided = approved.length + lost.length
  const closeRate = decided ? Math.round((approved.length / decided) * 100) : 0
  const approvedValue = approved.reduce(
    (sum, quote) => sum + calculateQuoteTotals(quote).total,
    0,
  )
  const viewedWaiting = state.quotes.filter((quote) => quote.status === 'viewed')
  const firstName = (state.profile?.name || state.settings.ownerName).split(' ')[0] || 'there'
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="page">
      <section className="hero-panel">
        <div>
          <p className="eyebrow"><Flame size={15} /> {t('Today’s money moves')}</p>
          <h1>{t(greeting)}, {firstName}.{hideCompanyResults ? '' : ' ' + t('Here are your results.')}</h1>
          <p>
            {actionQuotes.length
              ? t(
                  actionQuotes.length === 1
                    ? '{count} quote needs attention. Start with the hottest one.'
                    : '{count} quotes need attention. Start with the hottest one.',
                  { count: actionQuotes.length },
                )
              : t('No overdue follow-ups. Build the next proposal while everything is under control.')}
          </p>
          <div className="hero-actions">
            <button className="primary-button" onClick={onQuotes}>
              {t('View open quotes')} <ArrowRight size={17} />
            </button>
          </div>
        </div>
        {hideCompanyResults ? null : (
        <div className="hero-score">
          <span>{t('Open quotes value')}</span>
          <strong>{money(pipelineValue)}</strong>
          <small>{t('{count} open quotes', { count: openQuotes.length })}</small>
        </div>
        )}
      </section>

      {state.quotes.some((quote) => quote.internalApproval?.status === 'pending' && (canApproveQuote(access, quote) || isOwnQuote(access, quote))) ? (
        <section className="panel">
          <h2>{t('Pending approvals')}</h2>
          {state.quotes.filter((quote) => quote.internalApproval?.status === 'pending' && (canApproveQuote(access, quote) || isOwnQuote(access, quote))).map((quote) => (
            <button key={quote.id} type="button" className="team-owner-row" style={{ width: '100%', background: 'none', border: 0, borderBottom: '1px solid var(--border)', cursor: 'pointer', font: 'inherit', textAlign: 'left' }} onClick={() => onOpen(quote.id)}>
              <span><strong>{quote.number} · {quote.projectTitle}</strong><small>{t('Requested by')} {quote.internalApproval?.requestedBy}</small></span>
            </button>
          ))}
        </section>
      ) : null}

      {hideCompanyResults ? null : (
      <section className="metric-grid" aria-label={t('Key metrics')}>
        <article className="metric-card metric-action">
          <span><BellRing size={18} /> {t('Needs action')}</span>
          <strong>{actionQuotes.length}</strong>
          <small>{t('Drafts, viewed quotes and due follow-ups')}</small>
        </article>
        <article className="metric-card metric-viewed">
          <span><Eye size={18} /> {t('Viewed, not decided')}</span>
          <strong>{viewedWaiting.length}</strong>
          <small>{t('The fastest money is usually here')}</small>
        </article>
        <article className="metric-card metric-rate">
          <span><Target size={18} /> {t('Close rate')}</span>
          <strong>{closeRate}%</strong>
          <small>{t('{won} won · {lost} lost', { won: approved.length, lost: lost.length })}</small>
        </article>
        <article className="metric-card metric-approved">
          <span><TrendingUp size={18} /> {t('Approved value')}</span>
          <strong>{money(approvedValue)}</strong>
          <small>{t('Across approved proposals')}</small>
        </article>
      </section>
      )}

      {hideCompanyResults ? null : <DashboardAnalytics state={state} money={money} onGoalsChange={onGoalsChange} />}
      {hideCompanyResults ? null : <MoneyMissions state={state} money={money} onOpen={onOpen} />}

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow"><CalendarClock size={15} /> {t('Follow-up queue')}</p>
            <h2>{t('Do these first')}</h2>
          </div>
          <button className="text-button" onClick={onQuotes}>{t('All quotes')} <ArrowRight size={16} /></button>
        </div>
        {actionQuotes.length ? (
          <div className="quote-list">
            {actionQuotes.map((quote) => (
              <QuoteRow
                key={quote.id}
                quote={quote}
                money={money}
                locale={state.settings.locale}
                onOpen={onOpen}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <CircleDollarSign size={34} />
            <strong>{t('Queue cleared.')}</strong>
            <p>{t('Create a quote or check all your quotes.')}</p>
          </div>
        )}
      </section>
    </div>
  )
}

const filters: Array<{ value: 'all' | 'open' | 'archived' | QuoteStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'viewed', label: 'Viewed' },
  { value: 'follow_up', label: 'Follow-up' },
  { value: 'approved', label: 'Approved' },
  { value: 'lost', label: 'Lost' },
  { value: 'archived', label: 'Archived' },
]

export function QuotesView({
  state,
  money,
  access,
  onNew,
  onOpen,
  onDelete,
  onArchive,
  onUseTemplate,
  readyTemplates,
  readyTemplatesLocked,
  onUseReadyTemplate,
}: {
  state: AppState
  money: MoneyFormatter
  access: Access
  onNew: () => void
  onOpen: (id: string) => void
  onDelete: (quote: Quote) => void
  onArchive: (quote: Quote) => void
  onUseTemplate?: (templateId: string) => void
  readyTemplates?: QuoteTemplate[]
  readyTemplatesLocked?: boolean
  onUseReadyTemplate?: (template: QuoteTemplate) => void
}) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'open' | 'archived' | QuoteStatus>('open')
  const [pendingDelete, setPendingDelete] = useState<Quote | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [pendingBulkDelete, setPendingBulkDelete] = useState(false)
  const mayCreate = canCreateQuotes(access)
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return state.quotes
      .filter((quote) => {
        if (filter === 'archived') return Boolean(quote.archived)
        if (quote.archived) return false
        if (filter === 'open' && !isOpen(quote)) return false
        if (filter !== 'all' && filter !== 'open' && quote.status !== filter) return false
        if (!normalized) return true
        return [quote.clientName, quote.projectTitle, quote.number, quote.address]
          .join(' ')
          .toLowerCase()
          .includes(normalized)
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
  }, [filter, query, state.quotes])

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow"><ListFilter size={15} /> {t('Pipeline')}</p>
          <h1>{t('Quotes')}</h1>
          <p>{t('Every opportunity, from first draft to yes.')}</p>
        </div>
        {mayCreate ? <button className="primary-button" onClick={onNew}><Plus size={18} /> {t('New quote')}</button> : null}
      </div>

      <section className="panel">
              {mayCreate && state.quoteTemplates?.length ? <div className="quote-templates"><strong>{t('My proposal templates')}</strong><div>{state.quoteTemplates.map((template) => <button key={template.id} className="filter-chip" onClick={() => onUseTemplate?.(template.id)}>{t('Use template')}: {template.name}</button>)}</div></div> : null}
              {mayCreate && readyTemplates?.length ? <div className="quote-templates"><strong>{t('Ready-made templates')}</strong>{readyTemplatesLocked ? <span> · {t('Included in Pro and Business')}</span> : null}<div>{readyTemplates.map((template) => <button key={template.id} className="filter-chip" onClick={() => onUseReadyTemplate?.(template)}>{template.name}</button>)}</div></div> : null}
<div className="toolbar">
          <label className="search-box">
            <Search size={18} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('Search client, project or quote #')}
            />
          </label>
          <div className="filter-chips" aria-label={t('Filter quotes')}>
            {filters.map((item) => (
              <button
                key={item.value}
                className={filter === item.value ? 'active' : ''}
                onClick={() => setFilter(item.value)}
              >
                {t(item.label)}
              </button>
            ))}
          </div>
        </div>
        {filtered.some((quote) => canEditQuote(access, quote) || canDeleteQuote(access, quote)) ? (
          <div className="bulk-bar">
            <label>
              <input
                type="checkbox"
                checked={filtered.filter((quote) => canEditQuote(access, quote) || canDeleteQuote(access, quote)).every((quote) => selectedIds.includes(quote.id))}
                onChange={(event) => setSelectedIds(event.target.checked ? filtered.filter((quote) => canEditQuote(access, quote) || canDeleteQuote(access, quote)).map((quote) => quote.id) : [])}
              /> {t('Select all')}
            </label>
            <span>{t('{count} selected', { count: selectedIds.length })}</span>
            <button className="secondary-button" disabled={!selectedIds.some((id) => { const quote = filtered.find((item) => item.id === id); return quote && canEditQuote(access, quote) })} onClick={() => { filtered.filter((quote) => selectedIds.includes(quote.id) && canEditQuote(access, quote)).forEach(onArchive); setSelectedIds([]) }}>
              {filter === 'archived' ? <ArchiveRestore size={16} /> : <Archive size={16} />} {filter === 'archived' ? t('Restore selected') : t('Archive selected')}
            </button>
            <button className="danger-button" disabled={!selectedIds.some((id) => { const quote = filtered.find((item) => item.id === id); return quote && canDeleteQuote(access, quote) })} onClick={() => setPendingBulkDelete(true)}>
              <Trash2 size={16} /> {t('Delete selected')}
            </button>
          </div>
        ) : null}
        {filtered.length ? (
          <div className="quote-list">
            {filtered.map((quote) => (
              <QuoteRow
                key={quote.id}
                quote={quote}
                money={money}
                locale={state.settings.locale}
                onOpen={onOpen}
                onDelete={canDeleteQuote(access, quote) ? setPendingDelete : undefined}
                onArchive={canEditQuote(access, quote) ? onArchive : undefined}
                selected={selectedIds.includes(quote.id)}
                onToggleSelect={canEditQuote(access, quote) || canDeleteQuote(access, quote)
                  ? (item) => setSelectedIds((current) => current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id])
                  : undefined}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Search size={32} />
            <strong>{t('No quotes match.')}</strong>
            <p>{t('Try another filter or create the next opportunity.')}</p>
            {mayCreate ? <button className="primary-button" onClick={onNew}><Plus size={17} /> {t('New quote')}</button> : null}
          </div>
        )}
      </section>
      {pendingDelete ? (
        <div className="confirm-backdrop" role="dialog" aria-modal="true" aria-label={t('Delete quote')}>
          <div className="confirm-card">
            <Trash2 size={28} />
            <h2>{t('Are you sure you want to delete this quote?')}</h2>
            <p>{pendingDelete.number} · {pendingDelete.clientName} · {pendingDelete.projectTitle}</p>
            <p>{t('This cannot be undone. If you may need it later, archive it instead.')}</p>
            <div className="confirm-actions">
              <button className="secondary-button" onClick={() => setPendingDelete(null)}>{t('Cancel')}</button>
              {canEditQuote(access, pendingDelete) ? <button className="secondary-button" onClick={() => { onArchive(pendingDelete); setPendingDelete(null) }}>{t('Archive instead')}</button> : null}
              <button className="danger-button" onClick={() => { onDelete(pendingDelete); setPendingDelete(null) }}>{t('Yes, delete')}</button>
            </div>
          </div>
        </div>
      ) : null}
      {pendingBulkDelete ? (
        <div className="confirm-backdrop" role="dialog" aria-modal="true" aria-label={t('Delete selected')}>
          <div className="confirm-card">
            <Trash2 size={28} />
            <h2>{t('Are you sure you want to delete {count} quotes?', { count: selectedIds.length })}</h2>
            <p>{filtered.filter((quote) => selectedIds.includes(quote.id)).map((quote) => `${quote.number} · ${quote.clientName}`).join(' | ')}</p>
            <p>{t('This cannot be undone. If you may need them later, archive them instead.')}</p>
            <div className="confirm-actions">
              <button className="secondary-button" onClick={() => setPendingBulkDelete(false)}>{t('Cancel')}</button>
              <button className="secondary-button" onClick={() => { filtered.filter((quote) => selectedIds.includes(quote.id) && !quote.archived && canEditQuote(access, quote)).forEach(onArchive); setSelectedIds([]); setPendingBulkDelete(false) }}>{t('Archive instead')}</button>
              <button className="danger-button" onClick={() => { filtered.filter((quote) => selectedIds.includes(quote.id) && canDeleteQuote(access, quote)).forEach(onDelete); setSelectedIds([]); setPendingBulkDelete(false) }}>{t('Yes, delete')}</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
