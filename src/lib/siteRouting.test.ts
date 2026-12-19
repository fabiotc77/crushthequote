import { describe, expect, it } from 'vitest'
import { appAuthUrl, GUIDE_SLUGS, GUIDE_TOPICS, guidePaths, isPricingPath, localeFromPath, parseSiteRoute, PRICING_PATHS, shouldShowMarketingSite, xDefaultPath } from './siteRouting'

describe('site routing', () => {
  it('shows the website on the root domain and www', () => {
    expect(shouldShowMarketingSite('crushthequote.com', '/')).toBe(true)
    expect(shouldShowMarketingSite('www.crushthequote.com', '/')).toBe(true)
  })

  it('keeps the app on the app subdomain', () => {
    expect(shouldShowMarketingSite('app.crushthequote.com', '/')).toBe(false)
    expect(shouldShowMarketingSite('app.crushthequote.com', '/login')).toBe(false)
    expect(shouldShowMarketingSite('crushthequote.com', '/login')).toBe(false)
    expect(shouldShowMarketingSite('crushthequote.com', '/p/abc')).toBe(false)
  })

  it('previews the website at /site on any host', () => {
    expect(shouldShowMarketingSite('localhost', '/site')).toBe(true)
    expect(shouldShowMarketingSite('app.crushthequote.com', '/site')).toBe(true)
  })

  it('serves indexable localized routes with locale from path', () => {
    expect(localeFromPath('/en/')).toBe('en-US')
    expect(localeFromPath('/pt-br/')).toBe('pt-BR')
    expect(localeFromPath('/es/')).toBe('es-ES')
    expect(localeFromPath('/fr')).toBe('fr-FR')
    expect(localeFromPath('/login')).toBeNull()
    expect(shouldShowMarketingSite('crushthequote.com', '/pt-br/')).toBe(true)
    expect(shouldShowMarketingSite('www.crushthequote.com', '/fr/')).toBe(true)
  })

  it('serves localized pricing routes and English x-default', () => {
    expect(PRICING_PATHS).toEqual({
      'en-US': '/en/prices/', 'pt-BR': '/pt-br/prices/',
      'es-ES': '/es/prices/', 'fr-FR': '/fr/prices/',
    })
    expect(localeFromPath('/prices/')).toBe('en-US')
    expect(localeFromPath('/pt-br/prices/')).toBe('pt-BR')
    expect(localeFromPath('/es/prices')).toBe('es-ES')
    expect(localeFromPath('/fr/prices/')).toBe('fr-FR')
    expect(isPricingPath('/en/prices/')).toBe(true)
    expect(isPricingPath('/en/')).toBe(false)
    expect(shouldShowMarketingSite('crushthequote.com', '/prices/')).toBe(true)
    expect(shouldShowMarketingSite('www.crushthequote.com', '/fr/prices/')).toBe(true)
  })

  it('sends auth CTAs to the app subdomain', () => {
    expect(appAuthUrl('crushthequote.com')).toBe('https://app.crushthequote.com/login?mode=signup')
    expect(appAuthUrl('localhost', 'signin')).toBe('https://app.crushthequote.com/login?mode=signin')
    expect(appAuthUrl('app.crushthequote.com')).toBe('/login?mode=signup')
  })
})

describe('site routing — guides, legal and 404 (Fase 6)', () => {
  it('parses localized guide routes with localized slugs', () => {
    expect(parseSiteRoute('/en/estimate-template/')).toEqual({ kind: 'guide', topic: 'estimate-template', locale: 'en-US' })
    expect(parseSiteRoute('/pt-br/modelo-de-orcamento/')).toEqual({ kind: 'guide', topic: 'estimate-template', locale: 'pt-BR' })
    expect(parseSiteRoute('/es/presupuesto-de-pintura')).toEqual({ kind: 'guide', topic: 'painting-estimate', locale: 'es-ES' })
    expect(parseSiteRoute('/fr/devis-renovation-cuisine/')).toEqual({ kind: 'guide', topic: 'kitchen-remodel-estimate', locale: 'fr-FR' })
    expect(parseSiteRoute('/bathroom-remodel-quote/')).toEqual({ kind: 'guide', topic: 'bathroom-remodel-quote', locale: 'en-US' })
  })

  it('parses legal routes localized and x-default', () => {
    expect(parseSiteRoute('/privacy/')).toEqual({ kind: 'privacy', locale: 'en-US' })
    expect(parseSiteRoute('/pt-br/terms/')).toEqual({ kind: 'terms', locale: 'pt-BR' })
    expect(shouldShowMarketingSite('crushthequote.com', '/fr/privacy/')).toBe(true)
  })

  it('unknown and app paths are not marketing routes (real 404 / app shell)', () => {
    expect(parseSiteRoute('/nao-existe/')).toBeNull()
    expect(parseSiteRoute('/en/nao-existe/')).toBeNull()
    expect(parseSiteRoute('/login')).toBeNull()
    expect(parseSiteRoute('/p/abc123')).toBeNull()
    expect(shouldShowMarketingSite('crushthequote.com', '/nao-existe/')).toBe(false)
    expect(shouldShowMarketingSite('app.crushthequote.com', '/')).toBe(false)
    expect(shouldShowMarketingSite('crushthequote.com', '/')).toBe(true)
  })

  it('every guide slug is unique across locales and topics', () => {
    const all = GUIDE_TOPICS.flatMap((topic) => Object.values(guidePaths(topic)))
    expect(new Set(all).size).toBe(all.length)
    for (const topic of GUIDE_TOPICS) {
      expect(xDefaultPath({ kind: 'guide', topic, locale: 'en-US' }))
        .toBe(`/${GUIDE_SLUGS[topic]['en-US']}/`)
    }
  })
})
