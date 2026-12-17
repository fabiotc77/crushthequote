import { useMemo, useState } from 'react'
import { BarChart3, Goal, Lightbulb, TrendingDown, TrendingUp } from 'lucide-react'
import { useI18n } from '../lib/i18n'
import { calculateQuoteTotals } from '../lib/pricing'
import { planAtLeast } from '../lib/plan'
import type { AppState, Quote } from '../types'
import { Field, type MoneyFormatter } from './shared'

type Period = 'week' | 'month' | 'year'

function startOfDay(date: Date) {
  const next = new Date(date)
  next.setHours(0, 0, 0, 0)
  return next
}
function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}
function periodRange(period: Period, offset = 0) {
  const now = new Date()
  if (period === 'week') {
    const day = (now.getDay() + 6) % 7
    const start = addDays(startOfDay(now), -day + offset * 7)
    return { start, end: addDays(start, 7) }
  }
  if (period === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth() + offset, 1)
    return { start, end: new Date(start.getFullYear(), start.getMonth() + 1, 1) }
  }
  const start = new Date(now.getFullYear() + offset, 0, 1)
  return { start, end: new Date(start.getFullYear() + 1, 0, 1) }
}
function approvedDate(quote: Quote) {
  const activity = [...quote.activity].reverse().find((item) => item.type === 'approved')
  return new Date(activity?.createdAt ?? quote.updatedAt)
}
function inRange(date: Date, range: { start: Date; end: Date }) {
  return date >= range.start && date < range.end
}
function percentChange(current: number, previous: number) {
  if (!previous) return current ? 100 : 0
  return Math.round(((current - previous) / previous) * 100)
}

export function DashboardAnalytics({
  state,
  money,
  onGoalsChange,
}: {
  state: AppState
  money: MoneyFormatter
  onGoalsChange: (monthlyGoal: number, annualGoal: number) => void
}) {
  const { locale, t } = useI18n()
  const [period, setPeriod] = useState<Period>('month')
  const monthlyGoal = state.settings.monthlyRevenueGoal ?? 25000
  const annualGoal = state.settings.annualRevenueGoal ?? 250000
  const [monthlyInput, setMonthlyInput] = useState(String(monthlyGoal))
  const [annualInput, setAnnualInput] = useState(String(annualGoal))

  const data = useMemo(() => {
    const range = periodRange(period)
    const previous = periodRange(period, -1)
    const summarize = (target: { start: Date; end: Date }) => {
      const created = state.quotes.filter((quote) => inRange(new Date(quote.createdAt), target))
      const approved = state.quotes.filter(
        (quote) => quote.status === 'approved' && inRange(approvedDate(quote), target),
      )
      return {
        created: created.length,
        approved: approved.length,
        revenue: approved.reduce((sum, quote) => sum + calculateQuoteTotals(quote).total, 0),
        createdQuotes: created,
        approvedQuotes: approved,
      }
    }
    const current = summarize(range)
    const before = summarize(previous)

    const buckets =
      period === 'year'
        ? Array.from({ length: 12 }, (_, index) => {
            const start = new Date(range.start.getFullYear(), index, 1)
            const end = new Date(range.start.getFullYear(), index + 1, 1)
            return {
              label: start.toLocaleDateString(locale, { month: 'short' }),
              range: { start, end },
            }
          })
        : period === 'week'
          ? Array.from({ length: 7 }, (_, index) => {
              const start = addDays(range.start, index)
              return {
                label: start.toLocaleDateString(locale, { weekday: 'short' }),
                range: { start, end: addDays(start, 1) },
              }
            })
          : Array.from({ length: 5 }, (_, index) => {
              const start = addDays(range.start, index * 7)
              const end = index === 4 ? range.end : addDays(start, 7)
              return { label: `${t('Week')} ${index + 1}`, range: { start, end } }
            })

    const chart = buckets.map((bucket) => ({
      label: bucket.label,
      created: state.quotes.filter((quote) =>
        inRange(new Date(quote.createdAt), bucket.range),
      ).length,
      approved: state.quotes.filter(
        (quote) => quote.status === 'approved' && inRange(approvedDate(quote), bucket.range),
      ).length,
    }))

    const month = summarize(periodRange('month'))
    const year = summarize(periodRange('year'))
    const approvedAll = state.quotes.filter((quote) => quote.status === 'approved')
    const lostAll = state.quotes.filter((quote) => quote.status === 'lost')
    const averageTicket = approvedAll.length
      ? approvedAll.reduce((sum, quote) => sum + calculateQuoteTotals(quote).total, 0) /
        approvedAll.length
      : 0
    const closeRate =
      approvedAll.length + lostAll.length
        ? approvedAll.length / (approvedAll.length + lostAll.length)
        : 0
    const annualRemaining = Math.max(0, annualGoal - year.revenue)
    const jobsNeeded = averageTicket ? Math.ceil(annualRemaining / averageTicket) : 0
    const quotesNeeded = closeRate ? Math.ceil(jobsNeeded / closeRate) : jobsNeeded
    const now = new Date()
    const monthProgress = now.getDate() / new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    const projectedMonth = monthProgress ? month.revenue / monthProgress : month.revenue

    return {
      current,
      before,
      chart,
      month,
      year,
      averageTicket,
      closeRate,
      annualRemaining,
      jobsNeeded,
      quotesNeeded,
      projectedMonth,
    }
  }, [annualGoal, locale, period, state.quotes, t])

  const maxChart = Math.max(1, ...data.chart.flatMap((item) => [item.created, item.approved]))
  const comparisons = [
    { label: t('Quotes created'), current: data.current.created, previous: data.before.created, format: (v: number) => String(v) },
    { label: t('Quotes closed'), current: data.current.approved, previous: data.before.approved, format: (v: number) => String(v) },
    { label: t('Revenue closed'), current: data.current.revenue, previous: data.before.revenue, format: money },
  ]
  const monthGoalPercent = Math.min(100, Math.round((data.month.revenue / Math.max(1, monthlyGoal)) * 100))
  const yearGoalPercent = Math.min(100, Math.round((data.year.revenue / Math.max(1, annualGoal)) * 100))

  if (!planAtLeast(state.settings, 'pro')) {
    const open = state.quotes.filter((quote) => ['sent', 'viewed', 'follow_up'].includes(quote.status))
    const approvedMonth = state.quotes.filter((quote) => quote.status === 'approved' && inRange(approvedDate(quote), periodRange('month')))
    const sum = (list: Quote[]) => list.reduce((total, quote) => total + calculateQuoteTotals(quote).total, 0)
    return (
      <section className="panel analytics-panel">
        <div className="panel-heading"><div>
          <p className="eyebrow"><BarChart3 size={15} /> {t('Monthly summary')}</p>
          <h2>{t('Open, approved and pending')}</h2>
        </div></div>
        <div className="comparison-grid">
          <article className="comparison-card"><span>{t('Open proposals')}</span><strong>{open.length}</strong><small>{money(sum(open))}</small></article>
          <article className="comparison-card"><span>{t('Approved this month')}</span><strong>{approvedMonth.length}</strong><small>{money(sum(approvedMonth))}</small></article>
          <article className="comparison-card"><span>{t('Full metrics and goals')}</span><strong>Pro</strong><small>{t('Charts, comparisons and revenue goals unlock on Pro.')}</small></article>
        </div>
      </section>
    )
  }

  return (
    <section className="panel analytics-panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow"><BarChart3 size={15} /> {t('Business dashboard')}</p>
          <h2>{t('Quotes, revenue and goals')}</h2>
        </div>
        <div className="period-switch" aria-label={t('Period')}>
          {(['week', 'month', 'year'] as Period[]).map((item) => (
            <button
              key={item}
              className={period === item ? 'active' : ''}
              onClick={() => setPeriod(item)}
            >
              {t(item === 'week' ? 'This week' : item === 'month' ? 'This month' : 'This year')}
            </button>
          ))}
        </div>
      </div>

      <div className="comparison-grid">
        {comparisons.map((item) => {
          const change = percentChange(item.current, item.previous)
          return (
            <article className="comparison-card" key={item.label}>
              <span>{item.label}</span>
              <strong>{item.format(item.current)}</strong>
              <small className={change >= 0 ? 'positive' : 'negative'}>
                {change >= 0 ? <TrendingUp size={15} /> : <TrendingDown size={15} />}
                {change >= 0 ? '+' : ''}{change}% {t('vs previous period')} ({item.format(item.previous)})
              </small>
            </article>
          )
        })}
      </div>

      <div className="chart-card">
        <div className="chart-legend">
          <span><i className="legend-created" /> {t('Quotes created')}</span>
          <span><i className="legend-approved" /> {t('Quotes closed')}</span>
        </div>
        <div className="bar-chart" role="img" aria-label={t('Quotes created and closed chart')}>
          {data.chart.map((item) => (
            <div className="bar-group" key={item.label}>
              <div className="bar-values">
                <span>{item.created || ''}</span>
                <span>{item.approved || ''}</span>
              </div>
              <div className="bars">
                <i className="bar created" style={{ height: `${Math.max(4, (item.created / maxChart) * 100)}%` }} />
                <i className="bar approved" style={{ height: `${Math.max(4, (item.approved / maxChart) * 100)}%` }} />
              </div>
              <small>{item.label}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="goals-grid">
        <article className="goal-card">
          <div className="goal-heading"><Goal size={20} /><h3>{t('Monthly goal')}</h3><strong>{monthGoalPercent}%</strong></div>
          <div className="progress-track"><i style={{ width: `${monthGoalPercent}%` }} /></div>
          <p>{money(data.month.revenue)} {t('of')} {money(monthlyGoal)} · {t('remaining')} {money(Math.max(0, monthlyGoal - data.month.revenue))}</p>
          <small>{t('Projected month')}: {money(data.projectedMonth)}</small>
        </article>
        <article className="goal-card">
          <div className="goal-heading"><Goal size={20} /><h3>{t('Annual goal')}</h3><strong>{yearGoalPercent}%</strong></div>
          <div className="progress-track"><i style={{ width: `${yearGoalPercent}%` }} /></div>
          <p>{money(data.year.revenue)} {t('of')} {money(annualGoal)} · {t('remaining')} {money(data.annualRemaining)}</p>
          <small>
            {t('At your average ticket, that is about {jobs} more jobs and {quotes} quotes at your current close rate.', {
              jobs: data.jobsNeeded,
              quotes: data.quotesNeeded,
            })}
          </small>
        </article>
      </div>

      <div className="goal-editor">
        <Field label={`${t('Monthly revenue goal')} (${state.settings.currency})`}>
          <input inputMode="decimal" value={monthlyInput} onChange={(e) => setMonthlyInput(e.target.value)} />
        </Field>
        <Field label={`${t('Annual revenue goal')} (${state.settings.currency})`}>
          <input inputMode="decimal" value={annualInput} onChange={(e) => setAnnualInput(e.target.value)} />
        </Field>
        <button
          className="secondary-button"
          onClick={() =>
            onGoalsChange(
              Math.max(0, Number(monthlyInput.replace(',', '.')) || monthlyGoal),
              Math.max(0, Number(annualInput.replace(',', '.')) || annualGoal),
            )
          }
        >
          {t('Save goals')}
        </button>
      </div>

      <div className="leak-grid">
        {[
          {
            label: t('Viewed but not closed'),
            quotes: state.quotes.filter((quote) => quote.status === 'viewed'),
          },
          {
            label: t('Overdue follow-ups'),
            quotes: state.quotes.filter(
              (quote) =>
                !['approved', 'lost'].includes(quote.status) &&
                quote.followUpAt &&
                new Date(quote.followUpAt).getTime() < Date.now(),
            ),
          },
          {
            label: t('Drafts not sent'),
            quotes: state.quotes.filter((quote) => quote.status === 'draft'),
          },
          {
            label: t('Expiring in 3 days'),
            quotes: state.quotes.filter((quote) => {
              const days = (new Date(quote.validUntil).getTime() - Date.now()) / 86400000
              return !['approved', 'lost'].includes(quote.status) && days >= 0 && days <= 3
            }),
          },
        ].map((item) => (
          <article className="leak-card" key={item.label}>
            <span>{item.label}</span>
            <strong>{money(item.quotes.reduce((sum, quote) => sum + calculateQuoteTotals(quote).total, 0))}</strong>
            <small>{item.quotes.length} {t('quotes')}</small>
          </article>
        ))}
      </div>

      <div className="insight-box">
        <Lightbulb size={20} />
        <p>
          <strong>{t('Coach insight')}:</strong>{' '}
          {data.month.revenue >= monthlyGoal
            ? t('Monthly goal reached. Protect margin and ask every happy client for a review and one referral.')
            : t('Focus first on viewed proposals and overdue follow-ups. They are the fastest path to the goal without buying more leads.')}
        </p>
      </div>
    </section>
  )
}
