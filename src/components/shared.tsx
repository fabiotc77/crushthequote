import { useState, type ReactNode } from 'react'
import type { LostReason, Quote, QuoteStatus } from '../types'
import { useI18n, type Translator } from '../lib/i18n'

export type MoneyFormatter = (value: number) => string

export const unitOptions = [
  { value: 'lot', label: 'Lot' },
  { value: 'hr', label: 'Hour' },
  { value: 'day', label: 'Day' },
  { value: 'ea', label: 'Each' },
  { value: 'm2', label: 'Square meter (m²)' },
  { value: 'ft2', label: 'Square foot (ft²)' },
  { value: 'm', label: 'Meter' },
  { value: 'ft', label: 'Foot' },
  { value: 'box', label: 'Box' },
  { value: 'job', label: 'Job' },
]

export function unitLabel(unit: string, t: Translator) {
  const normalized = unit === 'h' ? 'hr' : unit === 'lote' ? 'lot' : unit === 'un.' ? 'ea' : unit === 'serviço' ? 'job' : unit
  const option = unitOptions.find((item) => item.value === normalized)
  return option ? t(option.label) : unit
}

export const statusMeta: Record<QuoteStatus, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'status-draft' },
  sent: { label: 'Sent', className: 'status-sent' },
  viewed: { label: 'Viewed', className: 'status-viewed' },
  follow_up: { label: 'Follow-up', className: 'status-follow' },
  approved: { label: 'Approved', className: 'status-approved' },
  lost: { label: 'Lost', className: 'status-lost' },
}

export const lostReasonLabels: Record<LostReason, string> = {
  price: 'Price too high',
  timing: 'Timing / not ready',
  competitor: 'Chose a competitor',
  no_response: 'No response',
  scope: 'Scope changed',
  other: 'Other',
}

export const recoveryPlaybooks: Record<
  LostReason,
  { title: string; moves: string[]; message: string }
> = {
  price: {
    title: 'Win on scope, not by giving away margin',
    moves: [
      'Offer a good / better / best version instead of one discount.',
      'Phase the work: must-do now, nice-to-have later.',
      'Reduce the deposit or split payments before cutting the total.',
    ],
    message:
      'I understand the total is more than you planned. I can split this into phases or adjust the scope without cutting corners. Would you like me to send a leaner option that still solves the main problem?',
  },
  timing: {
    title: 'Stay first in line when timing opens up',
    moves: [
      'Ask for the target start month and set a reminder.',
      'Offer to hold current material pricing for a short window.',
      'Send one helpful check-in, not a weekly chase.',
    ],
    message:
      'No pressure at all. When would be a better time to revisit this? I can check back then and update pricing if anything changed.',
  },
  competitor: {
    title: 'Leave the door open professionally',
    moves: [
      'Thank them and ask what tipped the decision.',
      'Offer a second look if the other job stalls.',
      'Keep them on a 90-day check-in list.',
    ],
    message:
      'Thanks for letting me quote it. If anything changes or you need a second set of eyes, I am happy to help. Mind if I ask what made the other option the better fit?',
  },
  no_response: {
    title: 'Make replying effortless',
    moves: [
      'Send a short question with three easy choices.',
      'Reference the exact project and total.',
      'Give a clear close-the-file date.',
    ],
    message:
      'Quick check-in on the proposal I sent. Should I keep your spot open, adjust the scope, or close the file for now?',
  },
  scope: {
    title: 'Re-quote the new problem fast',
    moves: [
      'Confirm what changed in one short call.',
      'Duplicate the quote and remove only what changed.',
      'Send the revised version the same day.',
    ],
    message:
      'Sounds like the scope shifted a bit. Tell me what changed and I will revise the proposal today so you have a clean number.',
  },
  other: {
    title: 'Learn the real blocker',
    moves: ['Ask one direct question.', 'Record the answer for future quotes.', 'Offer the smallest next step.'],
    message:
      'Thanks for considering us. What was the main thing that kept this from moving forward? It helps me quote better next time.',
  },
}

export function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'CT'
  )
}

export function isOpen(quote: Quote) {
  return !['approved', 'lost'].includes(quote.status)
}

export function needsAction(quote: Quote) {
  if (!isOpen(quote)) return false
  if (quote.status === 'draft' || quote.status === 'viewed') return true
  if (!quote.followUpAt) return false
  return new Date(quote.followUpAt).getTime() <= Date.now()
}

export function dueLabel(quote: Quote, t: Translator = (text) => text) {
  if (quote.status === 'approved') return t('Won')
  if (quote.status === 'lost') return t('Closed')
  if (quote.status === 'draft') return t('Finish draft')
  if (quote.status === 'viewed') return t('Viewed — follow up')
  if (!quote.followUpAt) return t('No follow-up set')
  const diff = Math.ceil((new Date(quote.followUpAt).getTime() - Date.now()) / 86400000)
  if (diff < 0) return t('{days}d overdue', { days: Math.abs(diff) })
  if (diff === 0) return t('Follow up today')
  if (diff === 1) return t('Follow up tomorrow')
  return t('Follow up in {days}d', { days: diff })
}

export function Logo() {
  return (
    <div className="logo" aria-label="CrushTheQuote">
      <svg className="logo-mark" viewBox="0 0 300 300" aria-hidden="true" focusable="false">
        <rect width="300" height="300" rx="72" fill="#84cc16" />
        <polyline points="68,110 150,42 232,110" fill="none" stroke="#101828" strokeWidth="34" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="75" y="122" width="150" height="96" rx="28" fill="#101828" />
        <polygon points="107,214 107,262 163,214" fill="#101828" />
        <polyline points="108,172 138,200 194,137" fill="none" stroke="#ffffff" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>
        CrushThe<strong>Quote</strong>
      </span>
    </div>
  )
}

export function StatusPill({ status }: { status: QuoteStatus }) {
  const { t } = useI18n()
  const meta = statusMeta[status]
  return <span className={`status-pill ${meta.className}`}>{t(meta.label)}</span>
}

export function InfoTip({ text, label }: { text: string; label: string }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="info-wrap">
      <button type="button" className="info-icon" aria-label={label} onClick={(event) => { event.preventDefault(); setOpen((value) => !value) }}>i</button>
      <span className={`info-popover ${open ? 'show' : ''}`}>{text}</span>
    </span>
  )
}

export function Field({
  label,
  hint,
  info,
  children,
  className = '',
}: {
  label: string
  hint?: string
  info?: string
  children: ReactNode
  className?: string
}) {
  return (
    <label className={`field ${className}`}>
      <span>{label} {info ? <InfoTip text={info} label={label} /> : null}</span>
      {children}
      {hint ? <small>{hint}</small> : null}
    </label>
  )
}

export function NumberSelect({
  value,
  options,
  onChange,
  suffix = '',
  ariaLabel,
  disabled = false,
}: {
  value: number
  options: number[]
  onChange: (value: number) => void
  suffix?: string
  ariaLabel?: string
  disabled?: boolean
}) {
  const allOptions = Array.from(new Set([...options, value])).sort((a, b) => a - b)
  return (
    <select
      aria-label={ariaLabel}
      disabled={disabled}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
    >
      {allOptions.map((option) => (
        <option key={option} value={option}>
          {option}
          {suffix}
        </option>
      ))}
    </select>
  )
}

export const quantityOptions = [
  0.25, 0.5, 0.75, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 24, 25,
  30, 32, 40, 48, 50, 56, 60, 64, 72, 80, 88, 100, 125, 150, 200,
]
export const marginOptions = [0, 10, 15, 20, 25, 30, 32, 34, 35, 36, 38, 40, 42, 45, 50, 55, 60, 65, 70]
export const markupOptions = [0, 10, 15, 20, 25, 30, 40, 47, 50, 52, 56, 60, 61, 67, 72, 75, 80, 90, 100, 125, 150, 200]
export const contingencyOptions = [0, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 25]
export const taxOptions = [0, 4, 5, 6, 6.25, 7, 7.5, 8, 8.25, 8.5, 9, 10, 13, 15, 20, 21, 22, 23, 25]
export const depositOptions = [0, 10, 15, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100]
export const validityOptions = [3, 5, 7, 10, 14, 21, 30, 45, 60, 90]

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const copied = document.execCommand('copy')
    textarea.remove()
    return copied
  }
}
