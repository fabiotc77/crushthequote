import { describe, expect, it } from 'vitest'
import { appAuthUrl, isPricingPath, localeFromPath, PRICING_PATHS, shouldShowMarketingSite } from './siteRouting'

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
    expect(appAuthUrl('crushthequote.com')).toBe('https://app.crushthequote.com/login')
    expect(appAuthUrl('localhost', 'signin')).toBe('https://app.crushthequote.com/login?mode=signin')
    expect(appAuthUrl('app.crushthequote.com')).toBe('/login')
  })
})
