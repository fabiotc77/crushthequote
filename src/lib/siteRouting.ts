const MARKETING_HOSTS = new Set(['crushthequote.com', 'www.crushthequote.com'])
export const APP_HOST = 'app.crushthequote.com'

export type SiteLocalePath = 'en-US' | 'pt-BR' | 'es-ES' | 'fr-FR'

/** Indexable localized website routes (SEO), plus `/` as x-default. */
export const LOCALE_PATHS: Record<SiteLocalePath, string> = {
  'en-US': '/en/',
  'pt-BR': '/pt-br/',
  'es-ES': '/es/',
  'fr-FR': '/fr/',
}

/** Indexable localized pricing routes; `/prices/` is the English x-default. */
export const PRICING_PATHS: Record<SiteLocalePath, string> = {
  'en-US': '/en/prices/',
  'pt-BR': '/pt-br/prices/',
  'es-ES': '/es/prices/',
  'fr-FR': '/fr/prices/',
}

function normalizedPath(pathname: string): string {
  const path = pathname.toLowerCase()
  return path.length > 1 && !path.endsWith('/') ? `${path}/` : path
}

export function localeFromPath(pathname: string): SiteLocalePath | null {
  const path = normalizedPath(pathname)
  for (const [locale, localePath] of Object.entries(LOCALE_PATHS)) {
    if (path === localePath) return locale as SiteLocalePath
  }
  for (const [locale, pricingPath] of Object.entries(PRICING_PATHS)) {
    if (path === pricingPath) return locale as SiteLocalePath
  }
  if (path === '/prices/') return 'en-US'
  return null
}

export function isPricingPath(pathname: string): boolean {
  const path = normalizedPath(pathname)
  return path === '/prices/' || Object.values(PRICING_PATHS).includes(path)
}

/**
 * The public website lives on the root domain; the product lives on the
 * app subdomain. Localized routes, pricing routes and `/site` also render
 * the website on any host for preview, without touching app routes
 * (/login, /p/...).
 */
export function shouldShowMarketingSite(hostname: string, pathname: string): boolean {
  if (pathname === '/site' || pathname === '/site/') return true
  if (localeFromPath(pathname)) return true
  return MARKETING_HOSTS.has(hostname.toLowerCase()) && (pathname === '/' || pathname === '')
}

/** Sign-up / log-in always happen inside the app. */
export function appAuthUrl(hostname: string, mode: 'signup' | 'signin' = 'signup', locale?: string): string {
  const params = new URLSearchParams()
  if (mode === 'signin') params.set('mode', 'signin')
  if (locale) params.set('lang', locale)
  const query = params.toString() ? `?${params.toString()}` : ''
  if (hostname.toLowerCase() === APP_HOST) return `/login${query}`
  return `https://${APP_HOST}/login${query}`
}
