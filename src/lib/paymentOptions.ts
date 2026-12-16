import type { Quote } from '../types'

export type PaymentCountry = 'US' | 'BR' | 'CA' | 'PT' | 'ES' | 'FR'

export function paymentPreset(country?: string) {
  switch (country) {
    case 'BR':
      return {
        cashDiscountPercent: 10,
        installments: 3,
        interestFree: true,
        method: 'card' as const,
        installmentOptions: [1, 2, 3, 4, 5, 6, 8, 10, 12],
        cashLabel: 'Paid in full by Pix',
        installmentLabel: 'Interest-free card installments',
        disclaimer: 'Card installments subject to card limit and issuer approval.',
        secondExample: 'Ex.: 13,000 split into three equal card payments',
      }
    case 'CA':
      return {
        cashDiscountPercent: 3,
        installments: 24,
        interestFree: false,
        method: 'financing' as const,
        installmentOptions: [6, 12, 18, 24, 36, 48, 60],
        cashLabel: 'Paid in full by Interac e-Transfer / bank transfer',
        installmentLabel: 'Monthly financing',
        disclaimer: 'Financing subject to credit approval. Final rate and term are set by the lender.',
        secondExample: 'Ex.: 13,000 financed in monthly payments',
      }
    case 'ES':
    case 'FR':
    case 'PT':
      return {
        cashDiscountPercent: 3,
        installments: 12,
        interestFree: true,
        method: 'financing' as const,
        installmentOptions: [3, 6, 10, 12, 18, 24, 36, 48, 60],
        cashLabel: 'Paid in full by bank transfer',
        installmentLabel: 'Monthly financing or staged payments',
        disclaimer: 'Financing subject to approval. Staged payments can follow work milestones.',
        secondExample: 'Ex.: 13,000 in staged payments during the work',
      }
    case 'US':
    default:
      return {
        cashDiscountPercent: 3,
        installments: 24,
        interestFree: false,
        method: 'financing' as const,
        installmentOptions: [3, 6, 12, 18, 24, 36, 48, 60, 84, 120],
        cashLabel: 'Paid in full by ACH / check',
        installmentLabel: 'Monthly financing',
        disclaimer: 'Financing subject to credit approval. 0% APR promotions depend on lender and eligibility.',
        secondExample: 'Ex.: 13,000 financed over 24 monthly payments',
      }
  }
}

export function paymentPlanForQuote(quote: Quote, grandTotal: number, country?: string) {
  const preset = paymentPreset(country)
  const plan = quote.paymentPlan ?? {
    cashDiscountPercent: preset.cashDiscountPercent,
    installments: preset.installments,
    interestFree: preset.interestFree,
    method: preset.method,
  }
  const cashPrice = plan.cashPrice && plan.cashPrice > 0 ? plan.cashPrice : grandTotal
  return {
    ...plan,
    cashPrice,
    secondOptionText: plan.secondOptionText?.trim() ?? '',
    preset,
  }
}
