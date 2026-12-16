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

export function localeFromPath(pathname: string): SiteLocalePath | null {
  const path = pathname.toLowerCase()
  for (const [locale, localePath] of Object.entries(LOCALE_PATHS)) {
    if (path === localePath || path === localePath.slice(0, -1)) return locale as SiteLocalePath
  }
  return null
}

/**
 * The public website lives on the root domain; the product lives on the
 * app subdomain. Localized routes and `/site` also render the website on
 * any host for preview, without touching app routes (/login, /p/...).
 */
export function shouldShowMarketingSite(hostname: string, pathname: string): boolean {
  if (pathname === '/site' || pathname === '/site/') return true
  if (localeFromPath(pathname)) return true
  return MARKETING_HOSTS.has(hostname.toLowerCase()) && (pathname === '/' || pathname === '')
}

/** Sign-up / log-in always happen inside the app. */
export function appAuthUrl(hostname: string, mode: 'signup' | 'signin' = 'signup'): string {
  const query = mode === 'signin' ? '?mode=signin' : ''
  if (hostname.toLowerCase() === APP_HOST) return `/login${query}`
  return `https://${APP_HOST}/login${query}`
}
