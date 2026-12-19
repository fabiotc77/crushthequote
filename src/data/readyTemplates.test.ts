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

  it('ships in the company language (pt/es/fr), not only English', () => {
    const pt = readyMadeTemplates({ ...seedState.settings, locale: 'pt-BR' })
    expect(pt[0].name).toBe('Reforma de banheiro')
    expect(pt[0].quote.projectTitle).toBe('Reforma de banheiro')
    expect(pt[0].quote.items[0].description).toBe('Demolição, proteção e descarte')
    const es = readyMadeTemplates({ ...seedState.settings, locale: 'es-ES' })
    expect(es[1].name).toBe('Remodelación de cocina')
    const fr = readyMadeTemplates({ ...seedState.settings, locale: 'fr-FR' })
    expect(fr[4].name).toBe('Construction / rénovation de terrasse')
    for (const templates of [pt, es, fr]) {
      for (const template of templates) {
        expect(template.quote.scope).not.toMatch(/^(Full|Kitchen|Interior|New|Deck) /)
        expect(template.quote.paymentTerms).not.toContain('Deposit to schedule')
      }
    }
  })

  it('is included in trial, Pro and Business, locked on Starter', () => {
    expect(canUseReadyTemplates({ ...seedState.settings, selectedPlan: 'starter' })).toBe(false)
    expect(canUseReadyTemplates({ ...seedState.settings, selectedPlan: 'pro' })).toBe(true)
    expect(canUseReadyTemplates({ ...seedState.settings, selectedPlan: 'business' })).toBe(true)
    expect(canUseReadyTemplates({ ...seedState.settings, selectedPlan: 'trial', trialEndsAt: new Date(Date.now() + 86400000).toISOString() })).toBe(true)
    // Expired trial is Starter: templates lock again.
    expect(canUseReadyTemplates({ ...seedState.settings, selectedPlan: 'trial', trialEndsAt: new Date(Date.now() - 86400000).toISOString() })).toBe(false)
  })
})
