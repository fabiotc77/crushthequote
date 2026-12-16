import { describe, expect, it } from 'vitest'
import type { PriceTemplate } from '../types'
import { parseTemplatesCsv, templateToLineItem, templatesToCsv } from './priceBookCsv'

const sample: PriceTemplate = {
  id: 'tpl-1',
  name: 'Cedar fence, per linear foot',
  category: 'materials',
  unit: 'lot',
  unitCost: 42.5,
  publicDescription: 'Cedar fence, installed, with posts and concrete',
  internalNotes: 'Buy at YardCo, ask for contractor discount',
  section: 'Exterior',
  updatedAt: '2026-12-15T00:00:00.000Z',
}

describe('price book CSV', () => {
  it('round-trips templates including public/internal descriptions', () => {
    const csv = templatesToCsv([sample])
    const parsed = parseTemplatesCsv(csv, () => 'new-id')
    expect(parsed).toHaveLength(1)
    expect(parsed[0]).toMatchObject({
      name: sample.name,
      category: 'materials',
      unitCost: 42.5,
      publicDescription: sample.publicDescription,
      internalNotes: sample.internalNotes,
      section: 'Exterior',
    })
  })

  it('escapes commas and quotes in names', () => {
    const tricky: PriceTemplate = { ...sample, name: 'Tile, "premium" line' }
    const parsed = parseTemplatesCsv(templatesToCsv([tricky]), () => 'id-2')
    expect(parsed[0].name).toBe('Tile, "premium" line')
  })

  it('skips invalid rows and accepts headerless CSV', () => {
    const parsed = parseTemplatesCsv('Good item,materials,lot,10\nBad,,,\n', () => 'id-3')
    expect(parsed).toHaveLength(1)
    expect(parsed[0].name).toBe('Good item')
  })

  it('inserts the public description as the client-facing item text', () => {
    const item = templateToLineItem(sample, () => 'item-1')
    expect(item.description).toBe(sample.publicDescription)
    expect(item.internalNotes).toBe(sample.internalNotes)
    expect(item.section).toBe('Exterior')
  })

  it('falls back to the template name when there is no public description', () => {
    const item = templateToLineItem({ ...sample, publicDescription: undefined }, () => 'item-2')
    expect(item.description).toBe(sample.name)
  })
})
