import type { LineItem, Quote } from '../types'

export interface QuoteTotals {
  materialsCost: number
  laborCost: number
  otherCost: number
  directCost: number
  contingencyAmount: number
  totalCost: number
  priceBeforeTax: number
  grossProfit: number
  effectiveMarginPercent: number
  taxAmount: number
  total: number
  depositDue: number
  balanceDue: number
  optionalCost: number
  optionalPriceBeforeTax: number
  optionalTaxAmount: number
  optionalTotal: number
  selectedOptionalTotal: number
  grandTotalWithSelectedOptions: number
  sellFactor: number
}

const money = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100
const safePercent = (value: number) => Math.min(Math.max(Number.isFinite(value) ? value : 0, 0), 99.99)
const itemCost = (item: LineItem) =>
  Math.max(0, item.quantity || 0) * Math.max(0, item.unitCost || 0)

export function calculateQuoteTotals(
  quote: Pick<
    Quote,
    | 'items'
    | 'pricingMode'
    | 'marginPercent'
    | 'markupPercent'
    | 'contingencyPercent'
    | 'taxPercent'
    | 'depositPercent'
    | 'selectedOptionalIds'
  >,
): QuoteTotals {
  const requiredItems = quote.items.filter((item) => !item.optional)
  const optionalItems = quote.items.filter((item) => item.optional)

  const materialsCost = requiredItems
    .filter((item) => item.category === 'materials')
    .reduce((sum, item) => sum + itemCost(item), 0)
  const laborCost = requiredItems
    .filter((item) => item.category === 'labor')
    .reduce((sum, item) => sum + itemCost(item), 0)
  const otherCost = requiredItems
    .filter((item) => item.category === 'other')
    .reduce((sum, item) => sum + itemCost(item), 0)

  const directCost = materialsCost + laborCost + otherCost
  const contingencyAmount = directCost * (safePercent(quote.contingencyPercent) / 100)
  const totalCost = directCost + contingencyAmount

  const priceBeforeTax =
    quote.pricingMode === 'margin'
      ? totalCost / (1 - safePercent(quote.marginPercent) / 100)
      : totalCost * (1 + Math.max(0, quote.markupPercent || 0) / 100)

  const grossProfit = priceBeforeTax - totalCost
  const effectiveMarginPercent = priceBeforeTax > 0 ? (grossProfit / priceBeforeTax) * 100 : 0
  const taxAmount = priceBeforeTax * (safePercent(quote.taxPercent) / 100)
  const total = priceBeforeTax + taxAmount
  const depositDue = total * (safePercent(quote.depositPercent) / 100)
  const sellFactor = totalCost > 0 ? priceBeforeTax / totalCost : 1

  const optionalCost = optionalItems.reduce((sum, item) => sum + itemCost(item), 0)
  const optionalPriceBeforeTax = optionalCost * (1 + safePercent(quote.contingencyPercent) / 100) * sellFactor
  const optionalTaxAmount = optionalPriceBeforeTax * (safePercent(quote.taxPercent) / 100)
  const optionalTotal = optionalPriceBeforeTax + optionalTaxAmount

  const selectedOptionalTotal = optionalItems
    .filter((item) => quote.selectedOptionalIds.includes(item.id))
    .reduce((sum, item) => {
      const beforeTax =
        itemCost(item) * (1 + safePercent(quote.contingencyPercent) / 100) * sellFactor
      return sum + beforeTax * (1 + safePercent(quote.taxPercent) / 100)
    }, 0)

  return {
    materialsCost: money(materialsCost),
    laborCost: money(laborCost),
    otherCost: money(otherCost),
    directCost: money(directCost),
    contingencyAmount: money(contingencyAmount),
    totalCost: money(totalCost),
    priceBeforeTax: money(priceBeforeTax),
    grossProfit: money(grossProfit),
    effectiveMarginPercent: money(effectiveMarginPercent),
    taxAmount: money(taxAmount),
    total: money(total),
    depositDue: money(depositDue),
    balanceDue: money(total - depositDue),
    optionalCost: money(optionalCost),
    optionalPriceBeforeTax: money(optionalPriceBeforeTax),
    optionalTaxAmount: money(optionalTaxAmount),
    optionalTotal: money(optionalTotal),
    selectedOptionalTotal: money(selectedOptionalTotal),
    grandTotalWithSelectedOptions: money(total + selectedOptionalTotal),
    sellFactor,
  }
}

export function lineItemSellPrice(item: LineItem, quote: Quote): number {
  const totals = calculateQuoteTotals(quote)
  const contingencyMultiplier = 1 + safePercent(quote.contingencyPercent) / 100
  return money(itemCost(item) * contingencyMultiplier * totals.sellFactor)
}

/**
 * Parse a typed money/quantity value in either convention:
 * "1,234.56" (US) and "1.234,56" (PT/ES/FR) both mean 1234.56 — the last
 * separator is the decimal one. With a single separator type, a comma is
 * the decimal mark ("1234,56") and repeated dots are thousands groups
 * ("1.234.567"); a lone dot stays decimal ("1234.56").
 */
export function parseLocalizedNumber(value: string): number {
  const cleaned = value.replace(/[\s ]/g, '').replace(/[^0-9.,-]/g, '')
  if (!cleaned || cleaned === '-') return 0
  const lastDot = cleaned.lastIndexOf('.')
  const lastComma = cleaned.lastIndexOf(',')
  let normalized: string
  if (lastDot >= 0 && lastComma >= 0) {
    normalized = lastDot > lastComma
      ? cleaned.replace(/,/g, '')
      : cleaned.replace(/\./g, '').replace(',', '.')
  } else if (lastComma >= 0) {
    normalized = cleaned.indexOf(',') !== lastComma
      ? cleaned.replace(/,/g, '')
      : cleaned.replace(',', '.')
  } else if (cleaned.indexOf('.') !== lastDot) {
    normalized = cleaned.replace(/\./g, '')
  } else {
    normalized = cleaned
  }
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : 0
}

export function formatCurrency(value: number, currency = 'USD', locale = 'en-US'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value)
}

export function formatDate(value?: string, locale = 'en-US'): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

export function addDays(date: Date, days: number): string {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next.toISOString()
}
