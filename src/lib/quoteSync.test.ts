import { describe, expect, it } from 'vitest'
import { isStaleCopy, mergeQuotes, uniqueQuoteNumber } from './quoteSync'
import type { Quote } from '../types'

function quote(id: string, updatedAt: string, number = 'CTQ-1050'): Quote {
  return {
    id,
    number,
    clientName: 'Client',
    clientEmail: '',
    clientPhone: '',
    propertyType: 'residential',
    address: '',
    projectTitle: 'Job',
    scope: '',
    inclusions: '',
    exclusions: '',
    status: 'draft',
    createdAt: updatedAt,
    updatedAt,
    validUntil: updatedAt,
    items: [],
    pricingMode: 'margin',
    marginPercent: 38,
    markupPercent: 60,
    contingencyPercent: 5,
    taxPercent: 0,
    depositPercent: 40,
    paymentTerms: '',
    notes: '',
    selectedOptionalIds: [],
    activity: [],
  }
}

describe('mergeQuotes', () => {
  it('does not resurrect a quote deleted on the server', () => {
    const local = [quote('q1', '2026-12-19T10:00:00Z'), quote('q2', '2026-12-19T10:00:00Z')]
    const remote = [quote('q2', '2026-12-19T10:00:00Z')]
    const merged = mergeQuotes(local, remote, new Set(['q1', 'q2']), new Set())
    expect(merged.map((item) => item.id)).toEqual(['q2'])
  })

  it('keeps a local-only quote that was never synced (created offline)', () => {
    const local = [quote('offline', '2026-12-19T10:00:00Z')]
    const merged = mergeQuotes(local, [], new Set(), new Set())
    expect(merged.map((item) => item.id)).toEqual(['offline'])
  })

  it('never brings back a tombstoned quote still present on the server', () => {
    const remote = [quote('q1', '2026-12-19T10:00:00Z')]
    const merged = mergeQuotes([], remote, new Set(['q1']), new Set(['q1']))
    expect(merged).toEqual([])
  })

  it('newer updatedAt wins on both sides', () => {
    const older = quote('q1', '2026-12-19T10:00:00Z')
    const newer = { ...quote('q1', '2026-12-19T11:00:00Z'), clientName: 'Edited' }
    expect(mergeQuotes([older], [newer], new Set(['q1']), new Set())[0].clientName).toBe('Edited')
    expect(mergeQuotes([newer], [older], new Set(['q1']), new Set())[0].clientName).toBe('Edited')
  })

  it('adds quotes created by teammates', () => {
    const merged = mergeQuotes([], [quote('theirs', '2026-12-19T10:00:00Z')], new Set(), new Set())
    expect(merged.map((item) => item.id)).toEqual(['theirs'])
  })
})

describe('isStaleCopy', () => {
  it('flags a local copy older than the server payload', () => {
    expect(isStaleCopy('2026-12-19T10:00:00Z', '2026-12-19T11:00:00Z')).toBe(true)
    expect(isStaleCopy('2026-12-19T12:00:00Z', '2026-12-19T11:00:00Z')).toBe(false)
    expect(isStaleCopy('2026-12-19T11:00:00Z', '2026-12-19T11:00:00Z')).toBe(false)
    expect(isStaleCopy('2026-12-19T10:00:00Z', null)).toBe(false)
  })
})

describe('uniqueQuoteNumber', () => {
  it('keeps a free number untouched', () => {
    expect(uniqueQuoteNumber('CTQ-1050', 'quote-abc123', new Set(['CTQ-1049']))).toBe('CTQ-1050')
  })

  it('suffixes a colliding number uniquely per quote', () => {
    const taken = new Set(['CTQ-1050'])
    const first = uniqueQuoteNumber('CTQ-1050', 'quote-aaaa1111', taken)
    const second = uniqueQuoteNumber('CTQ-1050', 'quote-bbbb2222', taken)
    expect(first).not.toBe('CTQ-1050')
    expect(first).not.toBe(second)
    taken.add(first)
    expect(uniqueQuoteNumber('CTQ-1050', 'quote-aaaa1111', taken)).not.toBe(first)
  })
})
