import { describe, expect, it } from 'vitest'
import { calculateQuoteTotals, parseLocalizedNumber } from './pricing'
import type { Quote } from '../types'

const baseQuote: Quote = {
  id: 'q1',
  number: 'CTQ-1001',
  clientName: 'Test Client',
  clientEmail: '',
  clientPhone: '',
  propertyType: 'residential',
  address: '',
  projectTitle: 'Test project',
  scope: '',
  inclusions: '',
  exclusions: '',
  status: 'draft',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  validUntil: new Date().toISOString(),
  items: [
    {
      id: 'i1',
      category: 'materials',
      description: 'Materials',
      quantity: 2,
      unit: 'lot',
      unitCost: 1000,
      optional: false,
    },
    {
      id: 'i2',
      category: 'labor',
      description: 'Labor',
      quantity: 10,
      unit: 'hr',
      unitCost: 100,
      optional: false,
    },
  ],
  pricingMode: 'margin',
  marginPercent: 40,
  markupPercent: 40,
  contingencyPercent: 0,
  taxPercent: 0,
  depositPercent: 50,
  paymentTerms: '',
  notes: '',
  selectedOptionalIds: [],
  activity: [],
}

describe('calculateQuoteTotals', () => {
  it('calculates price from gross margin, not markup', () => {
    const totals = calculateQuoteTotals(baseQuote)
    expect(totals.totalCost).toBe(3000)
    expect(totals.priceBeforeTax).toBe(5000)
    expect(totals.grossProfit).toBe(2000)
    expect(totals.effectiveMarginPercent).toBe(40)
    expect(totals.depositDue).toBe(2500)
  })

  it('calculates markup separately', () => {
    const totals = calculateQuoteTotals({ ...baseQuote, pricingMode: 'markup' })
    expect(totals.priceBeforeTax).toBe(4200)
    expect(totals.effectiveMarginPercent).toBe(28.57)
  })

  it('adds contingency and tax in the right order', () => {
    const totals = calculateQuoteTotals({
      ...baseQuote,
      contingencyPercent: 10,
      taxPercent: 10,
    })
    expect(totals.totalCost).toBe(3300)
    expect(totals.priceBeforeTax).toBe(5500)
    expect(totals.taxAmount).toBe(550)
    expect(totals.total).toBe(6050)
  })
})

describe('parseLocalizedNumber', () => {
  it('reads US and PT/ES/FR thousands + decimal conventions', () => {
    expect(parseLocalizedNumber('1,234.56')).toBe(1234.56)
    expect(parseLocalizedNumber('1.234,56')).toBe(1234.56)
    expect(parseLocalizedNumber('12,345,678.90')).toBe(12345678.9)
    expect(parseLocalizedNumber('12.345.678,90')).toBe(12345678.9)
  })

  it('keeps single-separator values as before', () => {
    expect(parseLocalizedNumber('1234.56')).toBe(1234.56)
    expect(parseLocalizedNumber('1234,56')).toBe(1234.56)
    expect(parseLocalizedNumber('0,75')).toBe(0.75)
    expect(parseLocalizedNumber('1.234.567')).toBe(1234567)
    expect(parseLocalizedNumber('')).toBe(0)
    expect(parseLocalizedNumber('abc')).toBe(0)
  })
})
