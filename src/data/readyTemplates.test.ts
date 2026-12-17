import { describe, expect, it } from 'vitest'
import { canUseReadyTemplates, readyMadeTemplates } from './readyTemplates'
import { seedState } from './seed'

describe('ready-made templates', () => {
  it('ships five editable templates with optional upgrades', () => {
    const templates = readyMadeTemplates(seedState.settings)
    expect(templates.map((template) => template.name)).toEqual([
      'Bathroom remodel',
      'Kitchen remodel',
      'Interior painting',
      'Flooring installation',
      'Deck build / resurface',
    ])
    for (const template of templates) {
      expect(template.quote.items.length).toBeGreaterThan(4)
      expect(template.quote.items.some((item) => item.optional)).toBe(true)
      expect(template.quote.items.every((item) => item.section)).toBe(true)
    }
  })

  it('is included in trial, Pro and Business, locked on Starter', () => {
    expect(canUseReadyTemplates({ ...seedState.settings, selectedPlan: 'starter' })).toBe(false)
    expect(canUseReadyTemplates({ ...seedState.settings, selectedPlan: 'pro' })).toBe(true)
    expect(canUseReadyTemplates({ ...seedState.settings, selectedPlan: 'business' })).toBe(true)
    expect(canUseReadyTemplates({ ...seedState.settings, selectedPlan: 'trial' })).toBe(true)
  })
})
