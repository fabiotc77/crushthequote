import { describe, expect, it } from 'vitest'
import { guideCopy } from './guideContent'
import { marketingCopy, type SiteLocale } from './marketingContent'
import { homeSeo, legalCopy, pricingSeo, siteChrome } from './seoContent'
import { GUIDE_TOPICS } from '../lib/siteRouting'

const locales: SiteLocale[] = ['en-US', 'pt-BR', 'es-ES', 'fr-FR']

describe('SEO content parity (Fase 6)', () => {
  it('every guide exists in 4 languages with sections and FAQs', () => {
    for (const locale of locales) {
      for (const topic of GUIDE_TOPICS) {
        const guide = guideCopy[locale][topic]
        expect(guide.title.length).toBeGreaterThan(20)
        expect(guide.description.length).toBeGreaterThan(60)
        expect(guide.h1.length).toBeGreaterThan(10)
        expect(guide.intro.length).toBeGreaterThan(120)
        expect(guide.sections.length).toBeGreaterThanOrEqual(4)
        expect(guide.faqs).toHaveLength(3)
        expect(guide.ctaText).toMatch(/15/)
      }
    }
  })

  it('guide copy is actually translated, not English repeated', () => {
    for (const topic of GUIDE_TOPICS) {
      const h1s = locales.map((locale) => guideCopy[locale][topic].h1)
      expect(new Set(h1s).size).toBe(4)
    }
  })

  it('privacy and terms exist in 4 languages with real sections', () => {
    for (const locale of locales) {
      for (const kind of ['privacy', 'terms'] as const) {
        const legal = legalCopy[locale][kind]
        expect(legal.h1.length).toBeGreaterThan(5)
        expect(legal.sections.length).toBeGreaterThanOrEqual(7)
        expect(legal.sections.every((section) => section.items.length >= 1)).toBe(true)
        expect(legal.sections.flatMap((section) => section.items).length).toBeGreaterThanOrEqual(15)
      }
      expect(legalCopy[locale].terms.sections.flatMap((s) => s.items).join(' ')).toMatch(/15/)
    }
  })

  it('trial is mentioned on home meta, hero and FAQ in every language', () => {
    for (const locale of locales) {
      expect(homeSeo[locale].description).toMatch(/15/)
      expect(pricingSeo[locale].description).toMatch(/15/)
      expect(marketingCopy[locale].heroNote).toMatch(/15/)
      expect(marketingCopy[locale].betaNote).toMatch(/15/)
      expect(marketingCopy[locale].faqs.some((faq) => /15/.test(faq.q + faq.a))).toBe(true)
      expect(siteChrome[locale].privacy.length).toBeGreaterThan(5)
      expect(siteChrome[locale].terms.length).toBeGreaterThan(5)
    }
  })
})
