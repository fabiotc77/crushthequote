import { describe, expect, it } from 'vitest'
import { marketingCopy, pricingCopy, type SiteLocale } from './marketingContent'

const locales: SiteLocale[] = ['en-US', 'pt-BR', 'es-ES', 'fr-FR']

describe('honest plans copy (Fase 4)', () => {
  it('Pro is 2 users in cards and comparison, in every language', () => {
    for (const locale of locales) {
      const proCard = marketingCopy[locale].plans[1]
      expect(proCard.features.some((feature) => feature.label.startsWith('2 '))).toBe(true)
      const rows = pricingCopy[locale].groups.flatMap((group) => group.rows)
      const users = rows.find((row) => row.values[0] === '1' && String(row.values[2]).includes('5'))
      expect(users?.values).toEqual(['1', '2', expect.stringContaining('5')])
    }
  })

  it('no copy sends team logins only to Business', () => {
    for (const locale of locales) {
      const text = JSON.stringify(marketingCopy[locale]) + JSON.stringify(pricingCopy[locale])
      expect(text).not.toMatch(/Team logins come with Business|Logins para a equipe entram no Business|accesos para el equipo están en Business|accès d’équipe sont dans Business/)
    }
  })

  it('team chat is in every plan, comparison included', () => {
    for (const locale of locales) {
      for (const plan of marketingCopy[locale].plans) {
        expect(plan.features.some((feature) => /chat/i.test(feature.label))).toBe(true)
      }
      const rows = pricingCopy[locale].groups.flatMap((group) => group.rows)
      expect(rows.some((row) => /chat/i.test(row.label)
        && row.values.every((value) => value === true))).toBe(true)
    }
  })

  it('trial terms are stated: 15 days, card upfront, Pro on day 16', () => {
    for (const locale of locales) {
      const sub = pricingCopy[locale].sub
      expect(sub).toContain('15')
      expect(sub).toContain('16')
      expect(sub).toMatch(/14[.,]99/)
      expect(sub).not.toMatch(/no card|sem cartão|sin tarjeta|sans carte/i)
    }
  })
})
