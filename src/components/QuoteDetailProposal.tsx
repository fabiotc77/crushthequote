import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  Check,
  ClipboardCopy,
  Copy,
  Eye,
  FileCheck2,
  Mail,
  MessageSquareText,
  Phone,
  Printer,
  Send,
  ShieldCheck,
  BrainCircuit,
  Flame,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import {
  calculateQuoteTotals,
  formatDate,
  lineItemSellPrice,
} from '../lib/pricing'
import { useI18n, type Translator } from '../lib/i18n'
import type {
  CompanySettings,
  LostReason,
  Quote,
  QuoteStatus,
} from '../types'
import {
  copyText,
  dueLabel,
  Field,
  initials,
  lostReasonLabels,
  recoveryPlaybooks,
  StatusPill,
  unitLabel,
  type MoneyFormatter,
} from './shared'
import { SendProposalButtons } from './SendProposalButtons'
import { createProposalLink } from '../lib/proposalLinks'
import { coachPlan } from '../lib/coach'
import { planAtLeast } from '../lib/plan'
import { usePlanGate, usePlanLock } from './PlanLock'
import { ProposalPhotoGallery } from './ProposalPhotos'
import { paymentPlanForQuote } from '../lib/paymentOptions'
import {
  canApproveQuote, canCreateQuotes, canDeleteQuote, canEditQuote, canSeeCosts,
  canSendQuote, isOwnQuote, needsInternalApproval, type Access,
} from '../lib/permissions'

type UpdateQuote = (
  quote: Quote,
  label?: string,
  type?: Quote['activity'][number]['type'],
) => void

function followUpMessage(
  quote: Quote,
  settings: CompanySettings,
  money: MoneyFormatter,
  t: Translator,
) {
  const firstName = quote.clientName.split(' ')[0] || 'there'
  const total = money(calculateQuoteTotals(quote).total)
  if (quote.status === 'viewed') {
    return t(
      'Hi {name}, I saw you had a chance to look at the {project} proposal ({total}). What questions can I answer for you? If the scope or timing needs adjusting, I can revise it. — {owner}, {business}',
      {
        name: firstName,
        project: quote.projectTitle.toLowerCase(),
        total,
        owner: settings.ownerName,
        business: settings.businessName,
      },
    )
  }
  if (quote.status === 'draft') {
    return t(
      'Hi {name}, I am finishing your {project} proposal and will send it over shortly. — {owner}, {business}',
      {
        name: firstName,
        project: quote.projectTitle.toLowerCase(),
        owner: settings.ownerName,
        business: settings.businessName,
      },
    )
  }
  return t(
    'Hi {name}, quick check-in on the {project} proposal ({total}). Would you like to move forward, adjust the scope, or talk through timing? — {owner}, {business}',
    {
      name: firstName,
      project: quote.projectTitle.toLowerCase(),
      total,
      owner: settings.ownerName,
      business: settings.businessName,
    },
  )
}

function internationalPhone(phone: string, country: string) {
  const digits = phone.replace(/\D/g, '')
  if (!digits) return ''
  if (phone.trim().startsWith('+')) return digits
  if (country === 'BR' && digits.length <= 11) return `55${digits}`
  if ((country === 'US' || country === 'CA') && digits.length === 10) return `1${digits}`
  return digits
}

export function QuoteDetail({
  quote,
  settings,
  money,
  access,
  onBack,
  onEdit,
  onProposal,
  onUpdate,
  onDuplicate,
  onDelete,
  onSaveTemplate,
  onChangeOrder,
}: {
  quote: Quote
  settings: CompanySettings
  money: MoneyFormatter
  access: Access
  onBack: () => void
  onEdit: () => void
  onProposal: () => void
  onUpdate: UpdateQuote
  onDuplicate: () => void
  onDelete: () => void
  onSaveTemplate?: () => void
  onChangeOrder?: () => void
}) {
  const { locale, t } = useI18n()
  const effectiveQuote = settings.includeTaxes === false ? { ...quote, taxPercent: 0 } : quote
  const totals = calculateQuoteTotals(effectiveQuote)
  const [message, setMessage] = useState(() => followUpMessage(effectiveQuote, settings, money, t))
  const [copied, setCopied] = useState(false)
  const [copiedScript, setCopiedScript] = useState('')
  const [objection, setObjection] = useState('price')
  const [copiedPackage, setCopiedPackage] = useState(false)
  const [linkNote, setLinkNote] = useState('')
  const coach = coachPlan(effectiveQuote, settings, money, t)
  const [lostReason, setLostReason] = useState<LostReason>(quote.lostReason ?? 'price')
  const playbook = recoveryPlaybooks[quote.lostReason ?? lostReason]
  const seeCosts = canSeeCosts(access)
  const mayEdit = canEditQuote(access, quote)
  const mayDelete = canDeleteQuote(access, quote)
  const maySend = canSendQuote(access, quote)
  const mayApprove = canApproveQuote(access, quote)
  const proFeatures = planAtLeast(settings, 'pro')
  const planLock = usePlanLock()
  const coachGate = usePlanGate(!proFeatures, t('Closing Coach'))
  const packagesGate = usePlanGate(!proFeatures, t('Good / Better / Best packages'))
  const cadenceGate = usePlanGate(!proFeatures, t('Follow-up cadence'))
  const mustAskApproval = needsInternalApproval(access)
  const requestApproval = () => onUpdate({
    ...quote,
    internalApproval: {
      status: 'pending', requestedBy: access.userName,
      requestedById: access.userId ?? undefined, requestedAt: new Date().toISOString(),
    },
  })
  const decideApproval = (status: 'approved' | 'changes_requested') => onUpdate({
    ...quote,
    internalApproval: {
      ...quote.internalApproval!, status,
      decidedBy: access.userName, decidedById: access.userId ?? undefined,
      decidedAt: new Date().toISOString(),
    },
  })

  useEffect(() => {
    setMessage(followUpMessage(effectiveQuote, settings, money, t))
    // Regenerate the ready-to-send message when the interface language changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale])

  const setStatus = (status: QuoteStatus) => {
    if (status === 'sent' ? !maySend : !mayEdit) return
    const now = new Date().toISOString()
    const labels: Record<QuoteStatus, string> = {
      draft: t('Moved back to draft'),
      sent: t('Proposal sent to {name}', { name: quote.clientName }),
      viewed: t('{name} viewed the proposal', { name: quote.clientName }),
      follow_up: t('Follow-up scheduled'),
      approved: t('{name} approved the proposal', { name: quote.clientName }),
      lost: t('Marked lost — {reason}', { reason: t(lostReasonLabels[lostReason]) }),
    }
    onUpdate(
      {
        ...quote,
        status,
        sentAt: status === 'sent' ? quote.sentAt ?? now : quote.sentAt,
        viewedAt: status === 'viewed' ? now : quote.viewedAt,
        followUpAt:
          status === 'sent'
            ? quote.followUpAt ?? new Date(Date.now() + 2 * 86400000).toISOString()
            : status === 'follow_up'
              ? quote.followUpAt ?? new Date(Date.now() + 86400000).toISOString()
              : quote.followUpAt,
        lostReason: status === 'lost' ? lostReason : quote.lostReason,
      },
      labels[status],
      status === 'approved'
        ? 'approved'
        : status === 'lost'
          ? 'lost'
          : status === 'viewed'
            ? 'viewed'
            : status === 'sent'
              ? 'sent'
              : status === 'follow_up'
                ? 'follow_up'
                : 'updated',
    )
  }

  const copyMessage = async (text: string) => {
    const ok = await copyText(text)
    setCopied(ok)
    window.setTimeout(() => setCopied(false), 2000)
  }

  const addProposalLink = async () => {
    if (!maySend) return
    const link = await createProposalLink(
      { version: 1, settings, quotes: [effectiveQuote] },
      effectiveQuote,
    )
    if (!link) {
      setLinkNote(t('Proposal link is only available when signed in online.'))
      return
    }
    setMessage((current) => (current.includes(link) ? current : `${current}\n\n${link}`))
    setLinkNote(t('Proposal link added to the message.'))
  }

  return (
    <div className="page">
      <button className="back-button" onClick={onBack}><ArrowLeft size={17} /> {t('All quotes')}</button>
      <section className="detail-hero">
        <div className="detail-client">
          <span className="avatar large">{initials(quote.clientName)}</span>
          <div>
            <div className="title-line">
              <h1>{quote.clientName}</h1>
              <StatusPill status={quote.status} />
            </div>
            <p>{quote.projectTitle}</p>
            <small>{quote.number} · {quote.address || t('No address')} · {t('Valid until')} {formatDate(quote.validUntil, settings.locale)}</small>
          </div>
        </div>
        <div className="detail-total">
          <span>{t('Proposal total')}</span>
          <strong>{money(totals.total)}</strong>
          <small>{dueLabel(quote, t)}</small>
        </div>
      </section>

      <div className="detail-actions">
        <button className="primary-button" onClick={onProposal}><Eye size={17} /> {t('Client proposal')}</button>
        {mayEdit ? <button className="secondary-button" onClick={onEdit}>{t('Edit quote')}</button> : null}
        {canCreateQuotes(access) ? <button className="secondary-button" onClick={onDuplicate}><Copy size={16} /> {t('Duplicate')}</button> : null}
        {onSaveTemplate && seeCosts ? <button className="secondary-button" onClick={() => proFeatures ? onSaveTemplate() : planLock({ feature: t('Price book & templates'), plan: 'Pro' })}>{t('Save as template')}{proFeatures ? '' : ' · Pro'}</button> : null}
        {onChangeOrder && quote.status === 'approved' && canCreateQuotes(access) ? <button className="secondary-button" onClick={() => proFeatures ? onChangeOrder() : planLock({ feature: t('Change orders'), plan: 'Pro' })}>{t('Create change order')}{proFeatures ? '' : ' · Pro'}</button> : null}
        {quote.clientEmail && maySend ? (
          <a className="secondary-button" href={`mailto:${quote.clientEmail}?subject=${encodeURIComponent(t('Your proposal from {business}', { business: settings.businessName }))}&body=${encodeURIComponent(message)}`}>
            <Mail size={16} /> {t('Email')}
          </a>
        ) : null}
        {quote.clientPhone ? (
          <a className="secondary-button" href={`tel:${quote.clientPhone.replace(/[^\d+]/g, '')}`}>
            <Phone size={16} /> {t('Call')}
          </a>
        ) : null}
      </div>


      {quote.status !== 'approved' && quote.status !== 'lost' && (quote.internalApproval || mustAskApproval) ? (
        <section className="panel">
          <h2>{t('Internal approval')}</h2>
          {!quote.internalApproval ? (
            <>
              <p>{t('Team members without approval permission send the quote here first. A manager, administrator or the owner approves before it goes to the client.')}</p>
              {mayEdit ? (
                <button type="button" className="secondary-button" onClick={requestApproval}>
                  {t('Send for approval')}
                </button>
              ) : null}
            </>
          ) : quote.internalApproval.status === 'pending' ? (
            <>
              <p><strong>{t('Waiting for internal approval')}</strong> · {t('Requested by')} {quote.internalApproval.requestedBy}</p>
              {mayApprove ? (
              <div className="inline-actions">
                <button type="button" className="primary-button" onClick={() => decideApproval('approved')}>
                  {t('Approve and release sending')}
                </button>
                <button type="button" className="secondary-button" onClick={() => decideApproval('changes_requested')}>
                  {t('Request changes')}
                </button>
                {mayEdit ? <button type="button" className="secondary-button" onClick={onEdit}>{t('Edit and approve')}</button> : null}
              </div>
              ) : isOwnQuote(access, quote) && access.permissions.approveQuotes ? (
                <p className="approval-notice">{t('You cannot approve your own quote. A manager, administrator or the owner must approve it.')}</p>
              ) : (
                <p className="approval-notice">{t('Waiting for approval from a manager or the owner. Sending unlocks after approval.')}</p>
              )}
            </>
          ) : quote.internalApproval.status === 'approved' ? (
            <p>{t('Approved internally by')} {quote.internalApproval.decidedBy}. {t('Ready to send to the client.')}</p>
          ) : (
            <>
              <p>{t('Changes requested by')} {quote.internalApproval.decidedBy}. {t('Adjust the quote and send for approval again.')}</p>
              {mayEdit ? (
                <button type="button" className="secondary-button" onClick={requestApproval}>
                  {t('Send for approval again')}
                </button>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {quote.status === 'approved' ? (
        <section className="panel">
          <h2>{t('Invoice')}</h2>
          {!quote.invoice ? (
            <>
              <p>{t('Turn this approved proposal into an invoice with a due date. Record cash, check or Zelle payments here.')}</p>
              {mayEdit ? <button type="button" className="primary-button" onClick={() => {
                const due = new Date(); due.setDate(due.getDate() + 14)
                onUpdate({ ...quote, invoice: { number: quote.number.replace('CTQ', 'INV'), total: totals.total, dueDate: due.toISOString(), status: 'open', createdAt: new Date().toISOString() } })
              }}>{t('Create invoice')}</button> : null}
            </>
          ) : (
            <>
              <p><strong>{quote.invoice.number}</strong> · {money(quote.invoice.total)} · {t('Due')} {new Date(quote.invoice.dueDate).toLocaleDateString(locale)} · {quote.invoice.status === 'paid' ? t('Paid') : t('Open')}</p>
              {quote.invoice.status === 'open' && mayEdit ? (
                <div className="inline-actions">
                  {(['cash', 'check', 'zelle', 'other'] as const).map((method) => (
                    <button key={method} type="button" className="secondary-button" onClick={() => onUpdate({ ...quote, invoice: { ...quote.invoice!, status: 'paid', paidAt: new Date().toISOString(), paymentMethod: method } })}>
                      {t('Mark paid')} · {method}
                    </button>
                  ))}
                </div>
              ) : <p className="fine-print">{t('Paid')} {quote.invoice.paidAt ? new Date(quote.invoice.paidAt).toLocaleDateString(locale) : ''} · {quote.invoice.paymentMethod}</p>}
              <p className="fine-print">{t('Card and ACH payment straight to your bank arrives with the Stripe connection.')}</p>
            </>
          )}
        </section>
      ) : null}

      <section className="panel visit-checklist">
        <div className="section-title">
          <Check size={21} />
          <div><h2>{t('Site visit checklist')}</h2><p>{t('Do not leave the job without these. It prevents forgotten costs.')}</p></div>
        </div>
        <div className="checklist-grid">
          {['Measurements taken','Photos taken','Access and parking checked','Materials and finishes confirmed','Timeline and start date asked','Decision maker identified','Budget range asked','Permit or HOA needs checked'].map((item) => {
            const checked = (quote.visitChecklist ?? []).includes(item)
            return (
              <label key={item} className={checked ? 'checked' : ''}>
                <input type="checkbox" checked={checked} disabled={!mayEdit} onChange={() => {
                  const next = checked ? (quote.visitChecklist ?? []).filter((value) => value !== item) : [...(quote.visitChecklist ?? []), item]
                  onUpdate({ ...quote, visitChecklist: next }, 'Visit checklist updated', 'note')
                }} />
                <span>{t(item)}</span>
              </label>
            )
          })}
        </div>
        <p className="checklist-progress">{t('{done} of {total} done', { done: (quote.visitChecklist ?? []).length, total: 8 })}</p>
      </section>

      {maySend ? (
      <section className="panel coach-panel" {...coachGate}>
        <div className="section-title">
          <BrainCircuit size={22} />
          <div>
            <h2>{t('Closing Coach')}</h2>
            <p>{t('Local smart assistant — no AI API cost.')}</p>
          </div>
          <span className="heat-badge"><Flame size={16} /> {coach.score}</span>
        </div>
        <div className="coach-grid">
          <div>
            <h3>{t('Diagnosis')}</h3>
            <p>{coach.diagnosis}</p>
          </div>
          <div>
            <h3>{t('Next best action')}</h3>
            <p>{coach.nextAction}</p>
          </div>
        </div>
        <div className="script-grid">
          {coach.scripts.map((script) => (
            <article className="script-card" key={script.title}>
              <h3>{script.title}</h3>
              <p>{script.text}</p>
              <button
                className="secondary-button"
                onClick={async () => {
                  await copyText(script.text)
                  setCopiedScript(script.title)
                }}
              >
                <Copy size={16} /> {copiedScript === script.title ? t('Copied') : t('Copy script')}
              </button>
            </article>
          ))}
        </div>
      </section>
      ) : null}

      <section className="panel packages-panel" {...packagesGate}>
        <div className="section-title">
          <Sparkles size={22} />
          <div>
            <h2>{t('Good / Better / Best packages')}</h2>
            <p>{t('Give three choices instead of one price to reject.')}</p>
          </div>
        </div>
        <div className="package-grid">
          {[
            { name: t('Essential'), price: totals.total * 0.9, note: t('Lean scope, must-do work only') },
            { name: t('Recommended'), price: totals.total, note: t('Full scope in this proposal') },
            { name: t('Premium'), price: totals.total * 1.18, note: t('Full scope plus priority scheduling and upgrades') },
          ].map((pack, index) => (
            <article className={`package-card ${index === 1 ? 'featured' : ''}`} key={pack.name}>
              <span>{pack.name}</span>
              <strong>{money(pack.price)}</strong>
              <p>{pack.note}</p>
              {index === 1 ? <small>{t('Most clients choose this')}</small> : null}
            </article>
          ))}
        </div>
        {maySend ? (
        <button
          className="secondary-button"
          onClick={async () => {
            await copyText(t('Hi {name}, I prepared three options for {project}: Essential {essential}, Recommended {recommended}, and Premium {premium}. Which level fits you best? — {owner}', {
              name: quote.clientName.split(' ')[0],
              project: quote.projectTitle,
              essential: money(totals.total * 0.9),
              recommended: money(totals.total),
              premium: money(totals.total * 1.18),
              owner: settings.ownerName,
            }))
            setCopiedPackage(true)
          }}
        >
          <Copy size={16} /> {copiedPackage ? t('Copied') : t('Copy package message')}
        </button>
        ) : null}

        <div className="objection-box">
          <h3>{t('What is blocking the client?')}</h3>
          <div className="objection-buttons">
            {[
              ['price', t('Price')],
              ['timing', t('Timing')],
              ['competitor', t('Competitor')],
              ['trust', t('Trust')],
              ['scope', t('Scope')],
            ].map(([value, label]) => (
              <button key={value} className={objection === value ? 'active' : ''} onClick={() => setObjection(value)}>
                {label}
              </button>
            ))}
          </div>
          <p>
            {objection === 'price' && t('Do not discount first. Offer Essential, phase the work, or reduce the deposit while protecting margin.')}
            {objection === 'timing' && t('Ask for the target month, offer a small reservation deposit, and set a revisit date.')}
            {objection === 'competitor' && t('Ask what tipped the decision, compare scope in writing, and leave a professional second-look offer.')}
            {objection === 'trust' && t('Send proof: license, insurance, photos, reviews, written scope, deposit terms and start-date commitment.')}
            {objection === 'scope' && t('Confirm what changed in one call, duplicate the quote, and send the revised version today.')}
          </p>
        </div>
      </section>

      <section className="panel cadence-panel" {...cadenceGate}>
        <div className="section-title">
          <CalendarClock size={22} />
          <div>
            <h2>{t('Follow-up cadence')}</h2>
            <p>{t('Day 1, 3, 7 and 14. Stop when the client approves, declines or replies.')}</p>
          </div>
        </div>
        <div className="cadence-grid">
          {[1, 3, 7, 14].map((day) => {
            const base = new Date(quote.sentAt ?? quote.createdAt).getTime()
            const date = new Date(base + day * 86400000)
            const text = day === 1
              ? t('Hi {name}, just making sure the {project} proposal arrived. Any questions? — {owner}', { name: quote.clientName.split(' ')[0], project: quote.projectTitle, owner: settings.ownerName })
              : day === 3
                ? t('Hi {name}, would Essential, Recommended or Premium fit you best for {project}? I can adjust the scope. — {owner}', { name: quote.clientName.split(' ')[0], project: quote.projectTitle, owner: settings.ownerName })
                : day === 7
                  ? t('Hi {name}, I can still reserve a start window for {project}. Should I hold it or release it? — {owner}', { name: quote.clientName.split(' ')[0], project: quote.projectTitle, owner: settings.ownerName })
                  : t('Hi {name}, closing the loop on {project}. Move forward, adjust scope, or should I close the file? — {owner}', { name: quote.clientName.split(' ')[0], project: quote.projectTitle, owner: settings.ownerName })
            return (
              <article key={day} className="cadence-card">
                <span>{t('Day {day}', { day })}</span>
                <strong>{formatDate(date.toISOString(), settings.locale)}</strong>
                <p>{text}</p>
                {maySend ? <button className="secondary-button" onClick={() => copyText(text)}><Copy size={15} /> {t('Copy message')}</button> : null}
              </article>
            )
          })}
        </div>
        {quote.status === 'approved' && seeCosts ? (
          <div className="profit-box">
            <h3>{t('Estimated vs actual profit')}</h3>
            <Field label={`${t('Actual job cost')} (${quote.currency ?? settings.currency})`}>
              <input inputMode="decimal" disabled={!mayEdit} value={quote.actualCost ?? ''} placeholder={String(Math.round(totals.totalCost))} onChange={(e) => onUpdate({ ...quote, actualCost: Number(e.target.value.replace(',', '.')) || undefined })} />
            </Field>
            <p>
              {t('Estimated profit')}: <strong>{money(totals.grossProfit)}</strong>
              {quote.actualCost ? <> · {t('Actual profit')}: <strong>{money(totals.priceBeforeTax - quote.actualCost)}</strong></> : null}
            </p>
            {maySend ? <button className="secondary-button" onClick={() => copyText(t('Hi {name}, thank you for trusting {business}. Would you leave a quick review and tell one neighbor who needs similar work? It helps a local business more than you know. — {owner}', { name: quote.clientName.split(' ')[0], business: settings.businessName, owner: settings.ownerName }))}>
              <Copy size={15} /> {t('Copy review + referral request')}
            </button> : null}
          </div>
        ) : null}
      </section>

      <div className="detail-grid">
        <div className="detail-main">
          <section className="panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow"><CalendarClock size={15} /> {t('Next move')}</p>
                <h2>{quote.status === 'approved' ? t('Won. Protect the margin.') : quote.status === 'lost' ? t('Recovery playbook') : t('Keep the yes moving')}</h2>
              </div>
            </div>

            {quote.status !== 'approved' && quote.status !== 'lost' ? (
              <>
                <div className="status-actions">
                  {quote.status === 'draft' && maySend ? (
                    <button className="primary-button" onClick={() => setStatus('sent')}><Send size={16} /> {t('Mark sent')}</button>
                  ) : null}
                  {quote.status === 'draft' && mustAskApproval && !maySend ? (
                    <p className="approval-notice">{t('Waiting for approval from a manager or the owner. Sending unlocks after approval.')}</p>
                  ) : null}
                  {quote.status === 'sent' && mayEdit ? (
                    <button className="secondary-button" onClick={() => setStatus('viewed')}><Eye size={16} /> {t('Mark viewed')}</button>
                  ) : null}
                  {mayEdit ? <button className="secondary-button" onClick={() => setStatus('follow_up')}><CalendarClock size={16} /> {t('Follow-up')}</button> : null}
                  {mayEdit ? <button className="success-button" onClick={() => setStatus('approved')}><BadgeCheck size={16} /> {t('Approved')}</button> : null}
                </div>
                <div className="form-grid two detail-form">
                  <Field label={t('Follow-up date')}>
                    <input
                      type="date"
                      disabled={!mayEdit}
                      value={quote.followUpAt?.slice(0, 10) ?? ''}
                      onChange={(event) =>
                        onUpdate({
                          ...quote,
                          followUpAt: event.target.value
                            ? new Date(`${event.target.value}T12:00:00`).toISOString()
                            : undefined,
                        })
                      }
                    />
                  </Field>
                  <Field label={t('If lost, why?')}>
                    <select value={lostReason} disabled={!mayEdit} onChange={(event) => setLostReason(event.target.value as LostReason)}>
                      {Object.entries(lostReasonLabels).map(([value, label]) => (
                        <option key={value} value={value}>{t(label)}</option>
                      ))}
                    </select>
                  </Field>
                </div>
                {mayEdit ? (
                <button className="text-button danger-text" onClick={() => setStatus('lost')}>
                  {t('Mark as lost')}
                </button>
                ) : null}
              </>
            ) : null}

            {quote.status === 'lost' ? (
              <div className="playbook">
                <h3>{t(playbook.title)}</h3>
                <ul>
                  {playbook.moves.map((move) => <li key={move}><Check size={16} /> {t(move)}</li>)}
                </ul>
                <blockquote>{t(playbook.message)}</blockquote>
                <div className="inline-actions">
                  {maySend ? (
                  <button className="primary-button" onClick={() => copyMessage(t(playbook.message))}>
                    {copied ? <Check size={16} /> : <ClipboardCopy size={16} />} {copied ? t('Copied') : t('Copy recovery message')}
                  </button>
                  ) : null}
                  {mayEdit ? <button className="secondary-button" onClick={() => setStatus('follow_up')}>{t('Reopen as follow-up')}</button> : null}
                </div>
              </div>
            ) : null}

            {quote.status === 'approved' ? (
              <div className="won-box">
                <BadgeCheck size={28} />
                <div>
                  <strong>{t('Deposit due: {amount}', { amount: money(totals.depositDue) })}</strong>
                  <p>{t('Collect the deposit, confirm the start date and keep scope changes in writing.')}</p>
                </div>
              </div>
            ) : null}
          </section>

          <section className="panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow"><MessageSquareText size={15} /> {t('Follow-up')}</p>
                <h2>{t('Ready-to-send message')}</h2>
              </div>
              <button className="text-button" onClick={() => setMessage(followUpMessage(effectiveQuote, settings, money, t))}>{t('Regenerate')}</button>
            </div>
            <textarea className="message-box" rows={5} value={message} readOnly={!maySend} onChange={(event) => setMessage(event.target.value)} />
            <div className={`inline-actions send-actions country-${settings.country}`}>
              {!maySend ? <p className="approval-notice">{t('Waiting for approval from a manager or the owner. Sending unlocks after approval.')}</p> : null}
              {quote.clientPhone && maySend ? (
                <a className="primary-button whatsapp-button channel-whatsapp" href={`https://wa.me/${internationalPhone(quote.clientPhone, settings.country)}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">
                  <Send size={16} /> {t('Send by WhatsApp')}
                </a>
              ) : null}
              {quote.clientPhone && maySend ? (
                <a className="secondary-button sms-send-button channel-sms" href={`sms:${quote.clientPhone.replace(/[^\d+]/g, '')}?&body=${encodeURIComponent(message)}`}>
                  {t('Send by SMS')}
                </a>
              ) : null}
              {maySend ? (
              <button className="secondary-button" onClick={() => void addProposalLink()}>
                <Send size={16} /> {t('Add proposal link')}
              </button>
              ) : null}
              {maySend ? (
              <button className="secondary-button" onClick={() => copyMessage(message)}>
                {copied ? <Check size={16} /> : <ClipboardCopy size={16} />} {copied ? t('Copied') : t('Copy message')}
              </button>
              ) : null}
              {linkNote ? <span className="fine-print" role="status">{linkNote}</span> : null}
              <span className="fine-print">{quote.clientPhone || quote.clientEmail ? t('Opens the app with the client and message ready. You only press send.') : t('Add the client phone or email to send directly.')}</span>
            </div>
          </section>

          <SendProposalButtons quote={effectiveQuote} settings={settings} money={money} access={access} onRequestApproval={mayEdit ? requestApproval : undefined} />

          <section className="panel">
            <h2>{t('Scope')}</h2>
            <p className="body-copy">{quote.scope || t('No scope written yet.')}</p>
            <div className="scope-columns">
              <div>
                <h3>{t('Included')}</h3>
                <ul>{(quote.inclusions || '—').split('\n').filter(Boolean).map((item) => <li key={item}><Check size={15} /> {item}</li>)}</ul>
              </div>
              <div>
                <h3>{t('Not included')}</h3>
                <ul>{(quote.exclusions || '—').split('\n').filter(Boolean).map((item) => <li key={item}><X size={15} /> {item}</li>)}</ul>
              </div>
            </div>
            {quote.notes && seeCosts ? (
              <div className="private-note">
                <strong>{t('Private note')}</strong>
                <p>{quote.notes}</p>
              </div>
            ) : null}
          </section>
        </div>

        <aside className="detail-side">
          <section className="summary-card static-card">
            <p className="eyebrow">{seeCosts ? t('Your economics') : t('Client total')}</p>
            <span className="summary-total">{money(totals.total)}</span>
            <small>{t('Client total')}</small>
            <dl>
              {seeCosts ? (
                <>
              <div><dt>{t('Materials')}</dt><dd>{money(totals.materialsCost)}</dd></div>
              <div><dt>{t('Labor')}</dt><dd>{money(totals.laborCost)}</dd></div>
              <div><dt>{t('Other costs')}</dt><dd>{money(totals.otherCost)}</dd></div>
              <div><dt>{t('Contingency')}</dt><dd>{money(totals.contingencyAmount)}</dd></div>
              <div><dt>{t('Total cost')}</dt><dd>{money(totals.totalCost)}</dd></div>
              <div className="profit-row"><dt>{t('Gross profit')}</dt><dd>{money(totals.grossProfit)}</dd></div>
              <div><dt>{t('Margin')}</dt><dd>{totals.effectiveMarginPercent}%</dd></div>
                </>
              ) : null}
              <div><dt>{t('Deposit')}</dt><dd>{money(totals.depositDue)}</dd></div>
              <div><dt>{t('Balance')}</dt><dd>{money(totals.balanceDue)}</dd></div>
            </dl>
          </section>

          <section className="panel timeline-panel">
            <h2>{t('Activity')}</h2>
            <ol className="timeline">
              {[...quote.activity].reverse().map((activity) => (
                <li key={activity.id}>
                  <span />
                  <div>
                    <strong>{t(activity.label)}</strong>
                    <small>{formatDate(activity.createdAt, settings.locale)}</small>
                  </div>
                </li>
              ))}
            </ol>
            {mayDelete ? (
            <button
              className="text-button danger-text"
              onClick={() => {
                if (window.confirm(t('Delete {number} for {name}?', { number: quote.number, name: quote.clientName }))) onDelete()
              }}
            >
              <Trash2 size={15} /> {t('Delete quote')}
            </button>
            ) : null}
          </section>
        </aside>
      </div>
    </div>
  )
}

export function CustomerProposal({
  quote,
  settings,
  money,
  access,
  onBack,
  onUpdate,
}: {
  quote: Quote
  settings: CompanySettings
  money: MoneyFormatter
  access: Access
  onBack: () => void
  onUpdate: UpdateQuote
}) {
  const { t } = useI18n()
  const effectiveQuote = settings.includeTaxes === false ? { ...quote, taxPercent: 0 } : quote
  const totals = useMemo(() => calculateQuoteTotals(effectiveQuote), [effectiveQuote])
  const requiredItems = quote.items.filter((item) => !item.optional && item.description.trim())
  const optionalItems = quote.items.filter((item) => item.optional && item.description.trim())
  const firstName = quote.clientName.split(' ')[0] || 'there'
  const [signatureName, setSignatureName] = useState(quote.signatureName ?? '')
  const proFeatures = planAtLeast(settings, 'pro')
  const packageFactor = !proFeatures ? 1 : quote.selectedPackage === 'essential' ? 0.9 : quote.selectedPackage === 'premium' ? 1.18 : 1
  const mayEdit = canEditQuote(access, quote)
  const maySend = canSendQuote(access, quote)
  const packageTotal = totals.grandTotalWithSelectedOptions * packageFactor

  const toggleOptional = (id: string) => {
    if (!mayEdit || !proFeatures) return
    const selected = quote.selectedOptionalIds.includes(id)
      ? quote.selectedOptionalIds.filter((itemId) => itemId !== id)
      : [...quote.selectedOptionalIds, id]
    onUpdate({ ...quote, selectedOptionalIds: selected })
  }

  const decide = (status: QuoteStatus) => {
    if (!mayEdit) return
    if (status === 'approved') {
      onUpdate(
        { ...quote, status, signatureName: signatureName.trim() || quote.clientName, signedAt: new Date().toISOString(), viewedAt: quote.viewedAt ?? new Date().toISOString() },
        t('{name} approved the proposal', { name: quote.clientName }),
        'approved',
      )
    } else if (status === 'lost') {
      onUpdate({ ...quote, status, lostReason: 'other' }, t('{name} declined the proposal', { name: quote.clientName }), 'lost')
    } else {
      onUpdate(
        { ...quote, status: 'follow_up', followUpAt: new Date(Date.now() + 86400000).toISOString() },
        t('{name} requested changes', { name: quote.clientName }),
        'follow_up',
      )
    }
  }

  return (
    <div className="page proposal-page">
      <div className="proposal-toolbar no-print">
        <button className="back-button" onClick={onBack}><ArrowLeft size={17} /> {t('Back to quote')}</button>
        <span className="preview-label"><Eye size={16} /> {t('Client preview')}</span>
        {maySend ? <button className="secondary-button" onClick={() => window.print()}><Printer size={16} /> {t('Print / PDF')}</button> : null}
      </div>

      <article className="proposal-sheet">
        <header className="proposal-header">
          <div>
            {settings.logoDataUrl ? <img className="proposal-logo-image" src={settings.logoDataUrl} alt={settings.businessName} /> : <span className="proposal-logo">{initials(settings.businessName)}</span>}
            <div>
              <strong>{settings.businessName}</strong>
              <small>{settings.trade} · {settings.cityState}</small>
            </div>
          </div>
          <div className="proposal-meta">
            <span>{t('Proposal')} {quote.number}</span>
            <small>{t('Valid until')} {formatDate(quote.validUntil, settings.locale)}</small>
          </div>
        </header>

        <section className="proposal-intro">
          <p className="eyebrow"><Sparkles size={15} /> {t('Prepared for {name}', { name: quote.clientName })}</p>
          <h1>{quote.projectTitle}</h1>
          <p>
            {t(
              'Hi {name} — here is a clear price for the work we discussed{address}. No vague allowances, no surprise line items.',
              {
                name: firstName,
                address: quote.address ? t(' at {address}', { address: quote.address }) : '',
              },
            )}
          </p>
        </section>

        {(settings.licenseNumber || settings.warrantyText || settings.reviewRating || settings.yearsInBusiness) ? (
          <section className="trust-grid" aria-label={t('Trust proof')}>
            {[settings.licenseNumber, settings.warrantyText, settings.reviewRating, settings.yearsInBusiness].filter(Boolean).map((item) => (
              <span key={item}><ShieldCheck size={16} /> {item}</span>
            ))}
          </section>
        ) : null}

        <section className="proposal-section">
          <h2>{t('What we will do')}</h2>
          <p>{quote.scope || t('Scope to be confirmed.')}</p>
          <div className="scope-columns">
            <div>
              <h3>{t('Included')}</h3>
              <ul>{(quote.inclusions || '—').split('\n').filter(Boolean).map((item) => <li key={item}><Check size={15} /> {item}</li>)}</ul>
            </div>
            <div>
              <h3>{t('Not included')}</h3>
              <ul>{(quote.exclusions || '—').split('\n').filter(Boolean).map((item) => <li key={item}><X size={15} /> {item}</li>)}</ul>
            </div>
          </div>
        </section>

        <ProposalPhotoGallery photos={quote.photos} />

        {proFeatures ? (
        <section className="proposal-section package-choice-section">
          <h2>{t('Choose your level')}</h2>
          <p>{t('Pick the option that fits. Your total updates instantly.')}</p>
          <div className="package-grid client-packages">
            {[
              { value: 'essential' as const, name: t('Essential'), factor: 0.9, note: t('Lean scope, must-do work only') },
              { value: 'recommended' as const, name: t('Recommended'), factor: 1, note: t('Full scope in this proposal') },
              { value: 'premium' as const, name: t('Premium'), factor: 1.18, note: t('Full scope plus priority scheduling and upgrades') },
            ].map((pack) => (
              <button key={pack.value} disabled={!mayEdit} className={`package-card package-choice ${(quote.selectedPackage ?? 'recommended') === pack.value ? 'featured selected' : ''}`} onClick={() => { if (mayEdit) onUpdate({ ...quote, selectedPackage: pack.value }) }}>
                <span>{pack.name}</span>
                <strong>{money(totals.grandTotalWithSelectedOptions * pack.factor)}</strong>
                <p>{pack.note}</p>
                {(quote.selectedPackage ?? 'recommended') === pack.value ? <small>{t('Selected')}</small> : null}
              </button>
            ))}
          </div>
        </section>
        ) : null}

        <section className="proposal-section">
          <h2>{t('Investment')}</h2>
          <div className="proposal-items">
            {requiredItems.map((item, index) => (
              <div key={item.id} className="proposal-item-wrap">
                {quote.clientView?.groupBySection !== false && item.section && item.section !== requiredItems[index - 1]?.section ? <h3 className="proposal-item-section">{item.section}</h3> : null}
                <div className="proposal-item-row">
                  <span>
                    <strong>{item.description}</strong>
                    {quote.clientView?.showQuantities !== false ? <small>{item.quantity} × {unitLabel(item.unit, t)}</small> : null}
                    {quote.photos?.filter((photo) => photo.itemId === item.id).map((photo) => <img key={photo.id} className="proposal-item-photo" src={photo.dataUrl} alt={photo.caption || item.description} />)}
                  </span>
                  {quote.clientView?.showItemPrices !== false ? <strong>{money(lineItemSellPrice(item, quote))}</strong> : null}
                </div>
              </div>
            ))}
            <div className="proposal-subtotal">
              <span>{t('Subtotal')}</span><strong>{money(totals.priceBeforeTax)}</strong>
            </div>
            {totals.taxAmount > 0 ? (
              <div><span>{t('Tax')}</span><strong>{money(totals.taxAmount)}</strong></div>
            ) : null}
            <div className="proposal-total-row">
              <span>{t('Total')}</span><strong>{money(totals.total)}</strong>
            </div>
          </div>
        </section>

        {optionalItems.length ? (
          <section className="proposal-section optional-section">
            <h2>{t('Optional upgrades')}</h2>
            <p>{t('Add only what you want. Your total updates instantly.')}</p>
            {optionalItems.map((item) => {
              const beforeTax = lineItemSellPrice(item, quote)
              const withTax = beforeTax * (1 + effectiveQuote.taxPercent / 100)
              return (
                <label className="optional-option" key={item.id}>
                  <input
                    type="checkbox"
                    disabled={!mayEdit}
                    checked={quote.selectedOptionalIds.includes(item.id)}
                    onChange={() => toggleOptional(item.id)}
                  />
                  <span>
                    <strong>{item.description}</strong>
                    <small>{t('Optional add-on')}</small>
                  </span>
                  <strong>+{money(withTax)}</strong>
                </label>
              )
            })}
          </section>
        ) : null}

        <section className="proposal-terms">
          <div>
            <span>{t('Deposit to reserve your start date')}</span>
            <strong>{money(totals.depositDue)}</strong>
          </div>
          <div>
            <span>{t('Balance')}</span>
            <strong>{money(totals.balanceDue + totals.selectedOptionalTotal)}</strong>
          </div>
          <div className="grand-total">
            <span>{t('Total with selected options')}</span>
            <strong>{money(packageTotal)}</strong>
          </div>
          <p>{quote.paymentTerms}</p>
          {quote.paymentSchedule?.length ? <div className="proposal-schedule"><strong>{t('Payment schedule')}</strong>{quote.paymentSchedule.filter((stage) => stage.label).map((stage, index) => <div key={index}><span>{stage.label}</span><strong>{stage.percent}%</strong></div>)}</div> : null}
          {settings.contractClause?.trim() ? <p className="contract-clause">{settings.contractClause}</p> : null}
          {(() => {
            const plan = paymentPlanForQuote(effectiveQuote, packageTotal, settings.country)
            return (
              <div className="payment-options">
                <article>
                  <span>{t(plan.preset.cashLabel)}</span>
                  <strong>{money(plan.cashPrice)}</strong>
                </article>
                {plan.secondOptionText ? (
                  <article>
                    <span>{t(plan.preset.installmentLabel)}</span>
                    <strong>{plan.secondOptionText}</strong>
                    <small>{t(plan.preset.disclaimer)}</small>
                  </article>
                ) : null}
              </div>
            )
          })()}
        </section>

        <section className="proposal-decision no-print">
          {quote.status === 'approved' ? (
            <div className="approved-banner">
              <FileCheck2 size={26} />
              <div>
                <strong>{t('Approved — you are on the schedule path.')}</strong>
                <p>{t('{business} will confirm the deposit and start date.', { business: settings.businessName })}{quote.signatureName ? ` ${t('Signed by {name}.', { name: quote.signatureName })}` : ''}</p>
              </div>
            </div>
          ) : quote.status === 'lost' ? (
            <div className="declined-banner">
              <strong>{t('Proposal declined.')}</strong>
              <p>{t('Thanks for considering {business}. The door stays open if plans change.', { business: settings.businessName })}</p>
            </div>
          ) : (
            <>
              <h2>{t('Ready to move forward?')}</h2>
              <p>{t('Approve now to reserve the next available start window.')}</p>
              <Field label={t('Type your full name to sign')} hint={t('Simple electronic signature with date and time')}>
                <input value={signatureName} disabled={!mayEdit} onChange={(e) => setSignatureName(e.target.value)} placeholder={quote.clientName} />
              </Field>
              {mayEdit ? (
              <div className="decision-actions">
                <button className="primary-button large" onClick={() => decide('approved')}>
                  <BadgeCheck size={19} /> {t('Approve proposal')}
                </button>
                <button className="secondary-button" onClick={() => decide('follow_up')}>{t('Request changes')}</button>
                <button className="text-button" onClick={() => decide('lost')}>{t('Decline')}</button>
              </div>
              ) : null}
            </>
          )}
        </section>

        <footer className="proposal-footer">
          {(settings.proposalFooterText ?? t('Clear scope. Clear price. No pressure.')).trim() ? <span><ShieldCheck size={16} /> {settings.proposalFooterText ?? t('Clear scope. Clear price. No pressure.')}</span> : null}
          <span>{settings.ownerName} · {settings.phone} · {settings.email}</span>
        </footer>
      </article>

      <div className="proposal-send-wrap">
        <SendProposalButtons
          quote={effectiveQuote}
          settings={settings}
          money={money}
          access={access}
          onRequestApproval={mayEdit ? () => onUpdate({
            ...quote,
            internalApproval: {
              status: 'pending', requestedBy: access.userName,
              requestedById: access.userId ?? undefined, requestedAt: new Date().toISOString(),
            },
          }) : undefined}
          onSent={() => {
            if (quote.status === 'approved' || quote.status === 'lost') return
            onUpdate(
              {
                ...quote,
                status: 'sent',
                sentAt: quote.sentAt ?? new Date().toISOString(),
                followUpAt:
                  quote.followUpAt ??
                  new Date(Date.now() + 2 * 86400000).toISOString(),
              },
              t('Proposal sent to {name}', { name: quote.clientName }),
              'sent',
            )
          }}
        />
      </div>
    </div>
  )
}
