import { useMemo, useRef, useState } from 'react'
import { BrainCircuit, Copy, Download, Flame, Plus, Star, Trash2, Upload, Wrench } from 'lucide-react'
import { coachPlan, quoteHeatScore } from '../lib/coach'
import { useI18n } from '../lib/i18n'
import { parseTemplatesCsv, templatesToCsv } from '../lib/priceBookCsv'
import { calculateQuoteTotals } from '../lib/pricing'
import { planAtLeast } from '../lib/plan'
import { usePlanLock } from './PlanLock'
import type { AppState, LineItemCategory, PriceTemplate } from '../types'
import { canExportData, canSeeCosts, canSeeMetrics, type Access } from '../lib/permissions'
import {
  copyText,
  Field,
  isOpen,
  lostReasonLabels,
  statusMeta,
  uid,
  unitOptions,
  type MoneyFormatter,
} from './shared'

export function ToolsView({
  state,
  money,
  access,
  onOpen,
  onTemplatesChange,
}: {
  state: AppState
  money: MoneyFormatter
  access: Access
  onOpen: (id: string) => void
  onTemplatesChange: (templates: PriceTemplate[]) => void
}) {
  const { t } = useI18n()
  const planLock = usePlanLock()
  const locked = !planAtLeast(state.settings, 'pro')
  const seeCosts = canSeeCosts(access)
  const seeMetrics = canSeeMetrics(access)
  // Coach/rescue/scripts put messages in front of clients: only for users
  // who may send quotes. A simple user sees no company values.
  const mayMessageClients = access.isOwner || access.permissions.sendQuotes
  const templates = state.templates ?? []
  const [name, setName] = useState('')
  const [category, setCategory] = useState<LineItemCategory>('materials')
  const [unit, setUnit] = useState('lot')
  const [unitCost, setUnitCost] = useState('')
  const [publicDescription, setPublicDescription] = useState('')
  const [internalNotes, setInternalNotes] = useState('')
  const [templateSection, setTemplateSection] = useState('')
  const [copied, setCopied] = useState('')
  const csvInputRef = useRef<HTMLInputElement>(null)

  const openQuotes = state.quotes.filter(isOpen)
  const hottest = [...openQuotes]
    .sort((a, b) => quoteHeatScore(b) - quoteHeatScore(a))
    .slice(0, 5)
  const approved = state.quotes.filter((quote) => quote.status === 'approved')
  const lost = state.quotes.filter((quote) => quote.status === 'lost')
  const openValue = openQuotes.reduce(
    (sum, quote) => sum + calculateQuoteTotals(quote).total,
    0,
  )
  const viewedValue = state.quotes
    .filter((quote) => quote.status === 'viewed')
    .reduce((sum, quote) => sum + calculateQuoteTotals(quote).total, 0)
  const approvedValue = approved.reduce((sum, quote) => sum + calculateQuoteTotals(quote).total, 0)
  const approvedProfit = approved.reduce((sum, quote) => sum + calculateQuoteTotals(quote).grossProfit, 0)
  const rescueValue = state.quotes.filter((quote) => ['viewed', 'follow_up'].includes(quote.status)).reduce((sum, quote) => sum + calculateQuoteTotals(quote).total, 0)
  const hoursSaved = Math.round((state.quotes.length * 0.75) * 10) / 10
  const averageTicket = approved.length
    ? approved.reduce((sum, quote) => sum + calculateQuoteTotals(quote).total, 0) /
      approved.length
    : 0

  const scripts = useMemo(() => {
    const quote = hottest[0] ?? state.quotes[0]
    return quote ? coachPlan(quote, state.settings, money, t).scripts : []
  }, [hottest, money, state.quotes, state.settings, t])

  const addTemplate = () => {
    if (!seeCosts) return
    const cost = Number(unitCost.replace(',', '.'))
    if (!name.trim() || !Number.isFinite(cost) || cost <= 0) return
    onTemplatesChange([
      {
        id: uid('template'),
        name: name.trim(),
        category,
        unit,
        unitCost: cost,
        publicDescription: publicDescription.trim() || undefined,
        internalNotes: internalNotes.trim() || undefined,
        section: templateSection.trim() || undefined,
        updatedAt: new Date().toISOString(),
      },
      ...templates,
    ])
    setName('')
    setUnitCost('')
    setPublicDescription('')
    setInternalNotes('')
    setTemplateSection('')
  }

  const exportCsv = () => {
    if (!seeCosts || !canExportData(access)) return
    const blob = new Blob([templatesToCsv(templates)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'crushthequote-price-book.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const importCsv = async (file: File | undefined) => {
    if (!file || !seeCosts) return
    const text = await file.text()
    const parsed = parseTemplatesCsv(text, () => uid('template'))
    if (parsed.length) onTemplatesChange([...parsed, ...templates])
  }

  const copy = async (title: string, text: string) => {
    await copyText(text)
    setCopied(title)
  }

  return (
    <div className="page" onClickCapture={locked ? (event) => { event.preventDefault(); event.stopPropagation(); planLock({ feature: t('Closing tools'), plan: 'Pro' }) } : undefined}>
      <div className="page-heading">
        <div>
          <p className="eyebrow">{t('Closing tools')}</p>
          <h1>{t('Tools')}</h1>
          <p>{t('Productivity, follow-up and closing help in one place.')}</p>
        </div>
      </div>

      {!seeMetrics && !mayMessageClients && !seeCosts ? (
        <section className="panel">
          <p>{t('Tools with company values are hidden by your team permissions.')}</p>
        </section>
      ) : null}

      {seeMetrics ? (
      <section className="panel money-recovered">
        <div className="section-title">
          <Flame size={22} />
          <div><h2>{t('Money recovered with CrushTheQuote')}</h2><p>{t('Proof the app pays for itself.')}</p></div>
        </div>
        <div className="metric-grid">
          <div className="metric-card"><span>{t('Approved value')}</span><strong>{money(approvedValue)}</strong></div>
          {seeCosts ? <div className="metric-card"><span>{t('Approved gross profit')}</span><strong>{money(approvedProfit)}</strong></div> : null}
          <div className="metric-card"><span>{t('Rescue value waiting')}</span><strong>{money(rescueValue)}</strong></div>
          <div className="metric-card"><span>{t('Estimated hours saved')}</span><strong>{hoursSaved}h</strong></div>
        </div>
        <p>{t('One recovered job can pay for many months of CrushTheQuote.')}</p>
      </section>
      ) : null}

      {mayMessageClients ? (
      <section className="panel coach-panel">
        <div className="section-title">
          <BrainCircuit size={22} />
          <div>
            <h2>{t('Closing Coach')}</h2>
            <p>{t('Local smart assistant — no AI API cost.')}</p>
          </div>
        </div>
        <h3>{t('Hottest quotes')}</h3>
        <div className="tool-list">
          {hottest.map((quote) => {
            const plan = coachPlan(quote, state.settings, money, t)
            return (
              <button key={quote.id} className="tool-row" onClick={() => onOpen(quote.id)}>
                <span className="heat-badge">
                  <Flame size={15} /> {plan.score}
                </span>
                <span>
                  <strong>{quote.clientName}</strong>
                  <small>
                    {quote.projectTitle} · {t(statusMeta[quote.status].label)} ·{' '}
                    {money(calculateQuoteTotals(quote).total)}
                  </small>
                  <small>{plan.nextAction}</small>
                </span>
                <span>{t('Open coach')}</span>
              </button>
            )
          })}
        </div>
      </section>
      ) : null}

      {mayMessageClients ? (
      <section className="panel rescue-panel">
        <div className="section-title">
          <Flame size={22} />
          <div>
            <h2>{t('Proposal Rescue Center')}</h2>
            <p>{t('Money already quoted, waiting for one good message.')}</p>
          </div>
        </div>
        <div className="tool-list">
          {state.quotes
            .filter((quote) => ['viewed', 'follow_up', 'lost'].includes(quote.status))
            .sort((a, b) => quoteHeatScore(b) - quoteHeatScore(a))
            .map((quote) => {
              const plan = coachPlan(quote, state.settings, money, t)
              return (
                <article className="rescue-card" key={quote.id}>
                  <div>
                    <strong>{quote.clientName}</strong>
                    <small>{quote.projectTitle} · {money(calculateQuoteTotals(quote).total)} · {t(statusMeta[quote.status].label)}</small>
                    <p>{plan.nextAction}</p>
                  </div>
                  <div className="rescue-actions">
                    <button className="secondary-button" onClick={() => void copy(quote.id, plan.scripts[1].text)}>
                      <Copy size={16} /> {copied === quote.id ? t('Copied') : t('Copy rescue message')}
                    </button>
                    <button className="primary-button" onClick={() => onOpen(quote.id)}>{t('Open coach')}</button>
                  </div>
                </article>
              )
            })}
        </div>
      </section>
      ) : null}

      {mayMessageClients ? (
      <section className="panel">
        <div className="section-title"><div><h2>{t('Reactivate past clients')}</h2><p>{t('Approved and lost clients are warm money. One good message can reopen work.')}</p></div></div>
        <div className="tool-list">
          {state.quotes.filter((quote) => ['approved', 'lost'].includes(quote.status)).map((quote) => (
            <article className="rescue-card" key={quote.id}>
              <div><strong>{quote.clientName}</strong><small>{quote.projectTitle}</small><p>{t('Hi {name}, hope the {project} is treating you well. I have a couple of openings coming up if anything else needs doing. Want me to take a look?', { name: quote.clientName.split(' ')[0], project: quote.projectTitle })}</p></div>
              <button className="secondary-button" onClick={() => void copy(`reactivate-${quote.id}`, t('Hi {name}, hope the {project} is treating you well. I have a couple of openings coming up if anything else needs doing. Want me to take a look?', { name: quote.clientName.split(' ')[0], project: quote.projectTitle }))}><Copy size={16} /> {copied === `reactivate-${quote.id}` ? t('Copied') : t('Copy reactivation message')}</button>
            </article>
          ))}
        </div>
      </section>
      ) : null}

      {seeMetrics ? (
      <section className="panel">
        <div className="section-title">
          <Wrench size={22} />
          <div>
            <h2>{t('Revenue insights')}</h2>
            <p>{t('Open value')}: {money(openValue)}</p>
          </div>
        </div>
        <div className="metric-grid">
          <div className="metric-card"><span>{t('Viewed value')}</span><strong>{money(viewedValue)}</strong></div>
          <div className="metric-card"><span>{t('Average approved ticket')}</span><strong>{money(averageTicket)}</strong></div>
          <div className="metric-card"><span>{t('Close rate')}</span><strong>{approved.length + lost.length ? Math.round((approved.length / (approved.length + lost.length)) * 100) : 0}%</strong></div>
          <div className="metric-card"><span>{t('Lost reasons')}</span><strong>{lost.length}</strong></div>
        </div>
        <div className="tool-list">
          {Object.entries(lostReasonLabels).map(([value, label]) => {
            const count = lost.filter((quote) => quote.lostReason === value).length
            return count ? (
              <div className="tool-row static" key={value}>
                <span>{t(label)}</span><strong>{count}</strong>
              </div>
            ) : null
          })}
        </div>
      </section>
      ) : null}

      {mayMessageClients ? (
      <section className="panel">
        <div className="section-title">
          <Star size={22} />
          <div>
            <h2>{t('Scripts library')}</h2>
            <p>{t('Follow-up, objection, review and referral messages ready to copy.')}</p>
          </div>
        </div>
        <div className="script-grid">
          {scripts.map((script) => (
            <article className="script-card" key={script.title}>
              <h3>{script.title}</h3>
              <p>{script.text}</p>
              <button className="secondary-button" onClick={() => void copy(script.title, script.text)}>
                <Copy size={16} /> {copied === script.title ? t('Copied') : t('Copy script')}
              </button>
            </article>
          ))}
        </div>
      </section>
      ) : null}

      {seeCosts ? (
      <section className="panel">
        <div className="section-title">
          <Wrench size={22} />
          <div>
            <h2>{t('Price book & templates')}</h2>
            <p>{t('Reuse common costs so new quotes take minutes.')}</p>
          </div>
        </div>
        <div className="form-grid four">
          <Field label={t('Template name')}>
            <input value={name} onChange={(event) => setName(event.target.value)} />
          </Field>
          <Field label={t('Cost type')}>
            <select value={category} onChange={(event) => setCategory(event.target.value as LineItemCategory)}>
              <option value="materials">{t('Materials')}</option>
              <option value="labor">{t('Labor')}</option>
              <option value="other">{t('Other cost')}</option>
            </select>
          </Field>
          <Field label={t('Unit of measure')}>
            <select value={unit} onChange={(event) => setUnit(event.target.value)}>
              {unitOptions.map((option) => (
                <option key={option.value} value={option.value}>{t(option.label)}</option>
              ))}
            </select>
          </Field>
          <Field label={`${t('Cost per unit')} (${state.settings.currency})`}>
            <input inputMode="decimal" value={unitCost} onChange={(event) => setUnitCost(event.target.value)} />
          </Field>
        </div>
        <div className="form-grid three">
          <Field label={t('Description for client')} hint={t('Optional. This is what appears on the proposal when you insert this template.')}>
            <input value={publicDescription} onChange={(event) => setPublicDescription(event.target.value)} placeholder={t('Example: Cedar fence, installed')} />
          </Field>
          <Field label={t('Internal notes')} hint={t('Only you see this. Never sent to the client.')}>
            <input value={internalNotes} onChange={(event) => setInternalNotes(event.target.value)} placeholder={t('Example: Supplier and real cost reminder')} />
          </Field>
          <Field label={t('Proposal section')}>
            <input value={templateSection} onChange={(event) => setTemplateSection(event.target.value)} placeholder={t('Example: Kitchen')} />
          </Field>
        </div>
        <button className="primary-button" onClick={addTemplate}>
          <Plus size={18} /> {t('Add template')}
        </button>
        <div className="template-csv-actions">
          {canExportData(access) ? (
          <button className="secondary-button" onClick={exportCsv} disabled={!templates.length}>
            <Download size={17} /> {t('Export price book (CSV)')}
          </button>
          ) : null}
          <button className="secondary-button" onClick={() => csvInputRef.current?.click()}>
            <Upload size={17} /> {t('Import price book (CSV)')}
          </button>
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={(event) => void importCsv(event.target.files?.[0])}
          />
        </div>
        <div className="tool-list">
          {templates.length ? templates.map((template) => (
            <div className="tool-row static" key={template.id}>
              <span>
                <strong>{template.name}</strong>
                <small>{t(template.category === 'materials' ? 'Materials' : template.category === 'labor' ? 'Labor' : 'Other cost')} · {template.unit}{template.section ? ` · ${template.section}` : ''}</small>
                {template.publicDescription ? <small>{template.publicDescription}</small> : null}
                {template.internalNotes ? <small>{t('Internal')}: {template.internalNotes}</small> : null}
                {(!template.updatedAt || Date.now() - new Date(template.updatedAt).getTime() > 90 * 86400000) ? <small className="stale-price">{t('Check this price: not updated in 90+ days')}</small> : null}
              </span>
              <label className="template-price-edit">
                <span>{t('Update price')}</span>
                <input inputMode="decimal" defaultValue={template.unitCost} onBlur={(event) => {
                  const raw = event.target.value.includes(',') ? event.target.value.replace(/\./g, '').replace(',', '.') : event.target.value
                  const value = Number(raw)
                  if (Number.isFinite(value) && value > 0) onTemplatesChange(templates.map((item) => item.id === template.id ? { ...item, unitCost: value, updatedAt: new Date().toISOString() } : item))
                }} />
              </label>
              <button
                className="icon-button"
                aria-label={t('Delete template')}
                onClick={() => onTemplatesChange(templates.filter((item) => item.id !== template.id))}
              >
                <Trash2 size={18} />
              </button>
            </div>
          )) : <p>{t('No templates yet.')}</p>}
        </div>
      </section>
      ) : null}
    </div>
  )
}
