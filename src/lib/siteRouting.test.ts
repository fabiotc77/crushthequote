import { describe, expect, it } from 'vitest'
import { appAuthUrl, localeFromPath, shouldShowMarketingSite } from './siteRouting'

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

  it('sends auth CTAs to the app subdomain', () => {
    expect(appAuthUrl('crushthequote.com')).toBe('https://app.crushthequote.com/login')
    expect(appAuthUrl('localhost', 'signin')).toBe('https://app.crushthequote.com/login?mode=signin')
    expect(appAuthUrl('app.crushthequote.com')).toBe('/login')
  })
})
