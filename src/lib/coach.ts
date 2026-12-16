import type { Translator } from './i18n'
import { calculateQuoteTotals } from './pricing'
import type { CompanySettings, Quote } from '../types'

export function quoteHeatScore(quote: Quote) {
  let score = 35
  if (quote.status === 'viewed') score += 30
  if (quote.status === 'follow_up') score += 18
  if (quote.status === 'sent') score += 12
  if (quote.status === 'draft') score -= 18
  if (quote.status === 'approved') score = 100
  if (quote.status === 'lost') score = 8
  if (quote.viewedAt) score += 10
  if (quote.followUpAt && new Date(quote.followUpAt).getTime() < Date.now()) score += 8
  const daysValid = Math.ceil(
    (new Date(quote.validUntil).getTime() - Date.now()) / 86400000,
  )
  if (daysValid >= 0 && daysValid <= 3 && quote.status !== 'approved') score += 7
  if (daysValid < 0 && quote.status !== 'approved') score -= 12
  return Math.max(0, Math.min(100, score))
}

export function coachPlan(
  quote: Quote,
  settings: CompanySettings,
  money: (value: number) => string,
  t: Translator,
) {
  const totals = calculateQuoteTotals(
    settings.includeTaxes === false ? { ...quote, taxPercent: 0 } : quote,
  )
  const score = quoteHeatScore(quote)
  const firstName = quote.clientName.split(' ')[0] || quote.clientName
  const total = money(totals.grandTotalWithSelectedOptions)
  const deposit = money(totals.depositDue)
  const daysValid = Math.ceil(
    (new Date(quote.validUntil).getTime() - Date.now()) / 86400000,
  )

  let diagnosis = t('This quote needs a clear next step, not another generic check-in.')
  let nextAction = t('Send the value message today and ask for a yes, a change, or a close-the-file date.')

  if (quote.status === 'draft') {
    diagnosis = t('The proposal is still a draft. Speed matters: the first clear proposal often wins.')
    nextAction = t('Finish the scope, send it today, and set follow-up for two days from now.')
  } else if (quote.status === 'viewed') {
    diagnosis = t('The client viewed the proposal and has not decided. This is your hottest follow-up.')
    nextAction = t('Call or message today. Ask what question is holding the decision, then offer the deposit step.')
  } else if (quote.status === 'follow_up') {
    diagnosis = t('Follow-up is due. Silence usually means price, timing, or trust is unresolved.')
    nextAction = t('Use the three-choice message: move forward, adjust scope, or close the file.')
  } else if (quote.status === 'approved') {
    diagnosis = t('This job is won. Protect margin and turn it into reviews and referrals.')
    nextAction = t('Collect the deposit, confirm the start date, and ask who else needs the same work.')
  } else if (quote.status === 'lost') {
    diagnosis = t('This quote was lost, but the relationship can still produce the next job.')
    nextAction = t('Thank them, learn the real reason, and set a 90-day revisit.')
  }

  if (totals.effectiveMarginPercent < 25 && quote.status !== 'approved') {
    diagnosis += ` ${t('Margin is thin, so do not lead with a discount. Trade scope, timing, or deposit instead.')}`
  }
  if (daysValid >= 0 && daysValid <= 3 && quote.status !== 'approved') {
    nextAction += ` ${t('Validity is ending soon, so give a clear decision date.')}`
  }

  const scripts = [
    {
      title: t('Value message'),
      text: t(
        'Hi {name}, the {project} proposal is {total}, with {deposit} to reserve the start date. The scope is fixed in writing, so there are no surprise line items. Want me to hold the next start window for you? — {owner}, {business}',
        { name: firstName, project: quote.projectTitle, total, deposit, owner: settings.ownerName, business: settings.businessName },
      ),
    },
    {
      title: t('Three-choice close'),
      text: t(
        'Hi {name}, quick decision check on {project}: should I reserve your start date, adjust the scope to fit the budget, or close the file for now? Any answer helps me plan the schedule. — {owner}',
        { name: firstName, project: quote.projectTitle, owner: settings.ownerName },
      ),
    },
    {
      title: t('Price objection'),
      text: t(
        'I understand, {name}. Instead of cutting quality, I can phase the work, remove optional items, or lower the deposit. Which option would make {total} workable for you?',
        { name: firstName, total },
      ),
    },
    {
      title: t('Review and referral ask'),
      text: t(
        'Hi {name}, thanks again for trusting {business}. If you were happy with the work, a short review helps a lot. And if a neighbor is planning a similar project, I would be grateful for an introduction. — {owner}',
        { name: firstName, business: settings.businessName, owner: settings.ownerName },
      ),
    },
  ]

  return { score, diagnosis, nextAction, scripts }
}
