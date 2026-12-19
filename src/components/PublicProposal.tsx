import { useEffect, useState } from 'react'
import { BadgeCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { I18nProvider, normalizeLocale, useI18n, type SupportedLocale } from '../lib/i18n'
import { formatCurrency, formatDate } from '../lib/pricing'
import { paymentPlanForQuote } from '../lib/paymentOptions'
import { isProposalExpired } from '../lib/proposalLinks'
import type { CompanySettings, Quote } from '../types'
import { ProposalPhotoGallery } from './ProposalPhotos'

interface PublicPayload {
  quote?: Quote
  settings?: CompanySettings
}

interface PublicData {
  number?: string
  client_name?: string
  project_title?: string
  scope?: string
  inclusions?: string
  exclusions?: string
  status?: string
  currency_code?: string
  valid_until?: string
  company_name?: string
  payload?: PublicPayload
  // Totals are computed server-side: costs/margin never reach the client.
  totals?: {
    tax_amount?: number
    total?: number
    deposit_due?: number
    balance_due?: number
    selected_optional_total?: number
    grand_total?: number
  }
  items?: Array<{
    category?: string
    description?: string
    quantity?: number
    unit?: string
    optional?: boolean
  }>
}

export function PublicProposal({ token }: { token: string }) {
  const [locale, setLocale] = useState<SupportedLocale>('en-US')
  const [data, setData] = useState<PublicData | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!supabase) {
        setState('missing')
        return
      }
      let result: unknown
      try {
        // A hung request must not leave the client on "Loading" forever.
        const response = await Promise.race([
          supabase.rpc('get_public_proposal', { proposal_token: token }),
          new Promise<never>((_, reject) =>
            window.setTimeout(() => reject(new Error('timeout')), 15000)),
        ])
        if (response.error) throw response.error
        result = response.data
      } catch {
        if (!cancelled) setState('error')
        return
      }
      if (cancelled) return
      if (!result) {
        setState('missing')
        return
      }
      const parsed = result as PublicData
      setData(parsed)
      const payloadLocale = parsed.payload?.settings?.locale
      if (payloadLocale) setLocale(normalizeLocale(payloadLocale))
      setState('ready')

      // Record the view once per browser session: this is the signal that
      // flips the contractor's quote from Sent to Viewed in the dashboard.
      const guardKey = `crushthequote-viewed-${token}`
      try {
        if (!window.sessionStorage.getItem(guardKey)) {
          window.sessionStorage.setItem(guardKey, '1')
          await supabase.rpc('record_proposal_view', { proposal_token: token })
        }
      } catch {
        // Viewing the proposal must work even if tracking fails.
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [token])

  return (
    <I18nProvider locale={locale}>
      <PublicProposalBody token={token} data={data} state={state} />
    </I18nProvider>
  )
}

function PublicProposalBody({
  token,
  data,
  state,
}: {
  token: string
  data: PublicData | null
  state: 'loading' | 'ready' | 'missing' | 'error'
}) {
  const { t, locale } = useI18n()
  const [signerName, setSignerName] = useState('')
  const [approved, setApproved] = useState(false)
  const [approving, setApproving] = useState(false)
  const [approveError, setApproveError] = useState('')

  if (state === 'loading') {
    return (
      <main className="auth-page">
        <section className="panel auth-card">
          <p>{t('Loading proposal...')}</p>
        </section>
      </main>
    )
  }
  if (state === 'error') {
    return (
      <main className="auth-page">
        <section className="panel auth-card">
          <h1>{t('Proposal')}</h1>
          <p>{t('We could not load this proposal. Check your connection and try again.')}</p>
          <button type="button" className="primary-button" onClick={() => window.location.reload()}>
            {t('Try again')}
          </button>
        </section>
      </main>
    )
  }
  if (state === 'missing' || !data) {
    return (
      <main className="auth-page">
        <section className="panel auth-card">
          <h1>{t('Proposal not found')}</h1>
          <p>{t('This link may have expired. Please contact the company that sent it.')}</p>
        </section>
      </main>
    )
  }

  const quote = data.payload?.quote
  const settings = data.payload?.settings
  const currency = quote?.currency ?? data.currency_code ?? settings?.currency ?? 'USD'
  const money = (value: number) => formatCurrency(value, currency, locale)
  const companyName = settings?.businessName ?? data.company_name ?? ''
  const alreadyApproved = approved || data.status === 'approved' || quote?.status === 'approved'
  const validUntil = data.valid_until ?? quote?.validUntil
  const expired = !alreadyApproved && isProposalExpired(validUntil)

  const approve = async () => {
    if (!supabase || approving || alreadyApproved || expired) return
    if (!signerName.trim()) {
      setApproveError(t('Please type your name to approve this proposal.'))
      return
    }
    setApproveError('')
    setApproving(true)
    try {
      const { data: result, error } = await supabase.rpc('approve_public_proposal', {
        proposal_token: token,
        signer_name: signerName.trim(),
      })
      if (error || result !== true) {
        setApproveError(t('We could not register your approval. The proposal may have expired — please contact the company that sent it.'))
        return
      }
      setApproved(true)
    } catch {
      setApproveError(t('We could not register your approval. The proposal may have expired — please contact the company that sent it.'))
    } finally {
      setApproving(false)
    }
  }

  const totals = data.totals
    ? {
        taxAmount: data.totals.tax_amount ?? 0,
        depositDue: data.totals.deposit_due ?? 0,
        balanceDue: data.totals.balance_due ?? 0,
        selectedOptionalTotal: data.totals.selected_optional_total ?? 0,
        grandTotalWithSelectedOptions: data.totals.grand_total ?? data.totals.total ?? 0,
      }
    : null
  const plan = quote && totals ? paymentPlanForQuote(quote, totals.grandTotalWithSelectedOptions, settings?.country) : null

  return (
    <main className="auth-page">
      <section className="panel auth-card proposal-public">
        <header className="proposal-public-head">
          {settings?.logoDataUrl ? (
            <img className="proposal-logo" src={settings.logoDataUrl} alt={companyName} />
          ) : null}
          {companyName ? <p className="proposal-company">{companyName}</p> : null}
          <h1>{quote?.projectTitle || data.project_title || t('Proposal')}</h1>
          <p>
            {data.number ?? quote?.number}
            {data.valid_until ?? quote?.validUntil
              ? ` · ${t('Valid until')} ${formatDate((data.valid_until ?? quote?.validUntil) as string, locale)}`
              : ''}
          </p>
        </header>

        {(quote?.scope || data.scope) ? (
          <section className="proposal-section">
            <h2>{t('Scope of work')}</h2>
            <p>{quote?.scope || data.scope}</p>
          </section>
        ) : null}

        {(quote?.inclusions || data.inclusions) ? (
          <section className="proposal-section">
            <h2>{t('Included')}</h2>
            <p>{quote?.inclusions || data.inclusions}</p>
          </section>
        ) : null}

        {(quote?.exclusions || data.exclusions) ? (
          <section className="proposal-section">
            <h2>{t('Not included')}</h2>
            <p>{quote?.exclusions || data.exclusions}</p>
          </section>
        ) : null}

        {quote ? (
          <section className="proposal-section">
            <h2>{t('Investment')}</h2>
            <ul className="proposal-items">
              {quote.items
                .filter((item) => !item.optional || quote.selectedOptionalIds.includes(item.id))
                .map((item) => (
                  <li key={item.id}>
                    <span>
                      {item.description || t('Item')} · {item.quantity} {item.unit}
                    </span>
                  </li>
                ))}
            </ul>
            {totals ? (
              <div className="proposal-totals">
                {totals.taxAmount > 0 ? (
                  <p>
                    <span>{t('Taxes')}</span>
                    <strong>{money(totals.taxAmount)}</strong>
                  </p>
                ) : null}
                <p className="proposal-grand-total">
                  <span>{t('Total')}</span>
                  <strong>{money(totals.grandTotalWithSelectedOptions)}</strong>
                </p>
                {plan ? (
                  <>
                    <p>
                      <span>{t('Cash price')}</span>
                      <strong>{money(plan.cashPrice)}</strong>
                    </p>
                    {plan.secondOptionText ? <p>{plan.secondOptionText}</p> : null}
                  </>
                ) : null}
                {quote.paymentTerms ? <p>{quote.paymentTerms}</p> : null}
                <p>
                  {t('Deposit to start')}: <strong>{money(totals.depositDue)}</strong> ·{' '}
                  {t('Balance at completion')}: <strong>{money(totals.balanceDue + totals.selectedOptionalTotal)}</strong>
                </p>
              </div>
            ) : null}
          </section>
        ) : data.items?.length ? (
          <section className="proposal-section">
            <h2>{t('Investment')}</h2>
            <ul className="proposal-items">
              {data.items.map((item, index) => (
                <li key={index}>
                  <span>
                    {item.description || t('Item')} · {item.quantity ?? 1} {item.unit ?? ''}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <ProposalPhotoGallery photos={quote?.photos} />

        {settings?.proposalFooterText ? (
          <p className="proposal-footer">{settings.proposalFooterText}</p>
        ) : null}

        <section className="proposal-approve">
          {alreadyApproved ? (
            <p className="proposal-approved">
              <BadgeCheck size={18} /> {t('Approved. Thank you! The company will confirm the next steps.')}
            </p>
          ) : expired ? (
            <p className="form-error" role="alert">
              {validUntil
                ? t('This proposal expired on {date} and can no longer be approved online. Please contact the company for a new one.', { date: formatDate(validUntil, locale) })
                : t('This proposal has expired and can no longer be approved online. Please contact the company for a new one.')}
            </p>
          ) : (
            <>
              <label>
                {t('Your name to approve')}
                <input
                  value={signerName}
                  onChange={(event) => { setSignerName(event.target.value); setApproveError('') }}
                  placeholder={data.client_name ?? ''}
                  autoComplete="name"
                  required
                  aria-invalid={Boolean(approveError)}
                />
              </label>
              {approveError ? <p className="form-error" role="alert">{approveError}</p> : null}
              <button className="primary-button" onClick={() => void approve()} disabled={approving}>
                {approving ? t('Approving...') : t('Approve proposal')}
              </button>
            </>
          )}
        </section>
      </section>
    </main>
  )
}
