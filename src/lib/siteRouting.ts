const MARKETING_HOSTS = new Set(['crushthequote.com', 'www.crushthequote.com'])
export const APP_HOST = 'app.crushthequote.com'
export const SITE_ORIGIN = 'https://crushthequote.com'

export type SiteLocalePath = 'en-US' | 'pt-BR' | 'es-ES' | 'fr-FR'
export const SITE_LOCALES: SiteLocalePath[] = ['en-US', 'pt-BR', 'es-ES', 'fr-FR']
export const HREFLANG: Record<SiteLocalePath, string> = {
  'en-US': 'en', 'pt-BR': 'pt-BR', 'es-ES': 'es', 'fr-FR': 'fr',
}

const LOCALE_PREFIX: Record<SiteLocalePath, string> = {
  'en-US': '/en', 'pt-BR': '/pt-br', 'es-ES': '/es', 'fr-FR': '/fr',
}

/** Indexable localized website routes (SEO), plus `/` as x-default. */
export const LOCALE_PATHS: Record<SiteLocalePath, string> = {
  'en-US': '/en/', 'pt-BR': '/pt-br/', 'es-ES': '/es/', 'fr-FR': '/fr/',
}

/** Indexable localized pricing routes; `/prices/` is the English x-default. */
export const PRICING_PATHS: Record<SiteLocalePath, string> = {
  'en-US': '/en/prices/', 'pt-BR': '/pt-br/prices/',
  'es-ES': '/es/prices/', 'fr-FR': '/fr/prices/',
}

export type LegalKind = 'privacy' | 'terms'
export const LEGAL_KINDS: LegalKind[] = ['privacy', 'terms']

/** Legal pages keep the English slug in every locale, like /prices/. */
export function legalPaths(kind: LegalKind): Record<SiteLocalePath, string> {
  return {
    'en-US': `/en/${kind}/`, 'pt-BR': `/pt-br/${kind}/`,
    'es-ES': `/es/${kind}/`, 'fr-FR': `/fr/${kind}/`,
  }
}

export type GuideTopic = 'estimate-template' | 'painting-estimate' | 'bathroom-remodel-quote' | 'kitchen-remodel-estimate'
export const GUIDE_TOPICS: GuideTopic[] = [
  'estimate-template', 'painting-estimate', 'bathroom-remodel-quote', 'kitchen-remodel-estimate',
]

/** Guide slugs are localized so each language ranks for its own search terms. */
export const GUIDE_SLUGS: Record<GuideTopic, Record<SiteLocalePath, string>> = {
  'estimate-template': {
    'en-US': 'estimate-template', 'pt-BR': 'modelo-de-orcamento',
    'es-ES': 'plantilla-de-presupuesto', 'fr-FR': 'modele-de-devis',
  },
  'painting-estimate': {
    'en-US': 'painting-estimate', 'pt-BR': 'orcamento-de-pintura',
    'es-ES': 'presupuesto-de-pintura', 'fr-FR': 'devis-peinture',
  },
  'bathroom-remodel-quote': {
    'en-US': 'bathroom-remodel-quote', 'pt-BR': 'orcamento-reforma-banheiro',
    'es-ES': 'presupuesto-reforma-bano', 'fr-FR': 'devis-renovation-salle-de-bain',
  },
  'kitchen-remodel-estimate': {
    'en-US': 'kitchen-remodel-estimate', 'pt-BR': 'orcamento-reforma-cozinha',
    'es-ES': 'presupuesto-reforma-cocina', 'fr-FR': 'devis-renovation-cuisine',
  },
}

export function guidePaths(topic: GuideTopic): Record<SiteLocalePath, string> {
  const paths = {} as Record<SiteLocalePath, string>
  for (const locale of SITE_LOCALES) paths[locale] = `${LOCALE_PREFIX[locale]}/${GUIDE_SLUGS[topic][locale]}/`
  return paths
}

export type SiteRoute =
  | { kind: 'home' | 'pricing'; locale: SiteLocalePath }
  | { kind: LegalKind; locale: SiteLocalePath }
  | { kind: 'guide'; topic: GuideTopic; locale: SiteLocalePath }

/** All localized paths for a route, for canonical/hreflang/sitemap. */
export function routePaths(route: SiteRoute): Record<SiteLocalePath, string> {
  if (route.kind === 'home') return LOCALE_PATHS
  if (route.kind === 'pricing') return PRICING_PATHS
  if (route.kind === 'guide') return guidePaths(route.topic)
  return legalPaths(route.kind)
}

/** The x-default (unprefixed, English) path for a route. */
export function xDefaultPath(route: SiteRoute): string {
  if (route.kind === 'home') return '/'
  if (route.kind === 'pricing') return '/prices/'
  if (route.kind === 'guide') return `/${GUIDE_SLUGS[route.topic]['en-US']}/`
  return `/${route.kind}/`
}

export function routePath(route: SiteRoute, locale: SiteLocalePath): string {
  return routePaths(route)[locale]
}

function normalizedPath(pathname: string): string {
  const path = pathname.toLowerCase()
  return path.length > 1 && !path.endsWith('/') ? `${path}/` : path
}

/**
 * Parses every indexable marketing route. Unprefixed paths are the English
 * x-default versions. Returns null for app routes and unknown paths (the
 * latter must answer a real 404 — see wrangler not_found_handling).
 */
export function parseSiteRoute(pathname: string): SiteRoute | null {
  const path = normalizedPath(pathname)
  if (path === '/') return { kind: 'home', locale: 'en-US' }
  if (path === '/prices/') return { kind: 'pricing', locale: 'en-US' }
  for (const kind of LEGAL_KINDS) {
    if (path === `/${kind}/`) return { kind, locale: 'en-US' }
  }
  for (const topic of GUIDE_TOPICS) {
    if (path === `/${GUIDE_SLUGS[topic]['en-US']}/`) return { kind: 'guide', topic, locale: 'en-US' }
  }
  for (const locale of SITE_LOCALES) {
    if (path === LOCALE_PATHS[locale]) return { kind: 'home', locale }
    if (path === PRICING_PATHS[locale]) return { kind: 'pricing', locale }
    for (const kind of LEGAL_KINDS) {
      if (path === legalPaths(kind)[locale]) return { kind, locale }
    }
    for (const topic of GUIDE_TOPICS) {
      if (path === guidePaths(topic)[locale]) return { kind: 'guide', topic, locale }
    }
  }
  return null
}

export function localeFromPath(pathname: string): SiteLocalePath | null {
  return parseSiteRoute(pathname)?.locale ?? null
}

export function isPricingPath(pathname: string): boolean {
  return parseSiteRoute(pathname)?.kind === 'pricing'
}

/**
 * The public website lives on the root domain; the product lives on the
 * app subdomain. Localized routes and `/site` also render the website on
 * any host for preview, without touching app routes (/login, /p/...).
 * Unknown paths are NOT the website: they fall through to the static 404.
 */
export function shouldShowMarketingSite(hostname: string, pathname: string): boolean {
  if (pathname === '/site' || pathname === '/site/') return true
  if (parseSiteRoute(pathname)) {
    // `/` is the website only on the marketing hosts; on the app host it
    // is the dashboard.
    if (pathname === '/' || pathname === '') return MARKETING_HOSTS.has(hostname.toLowerCase())
    return true
  }
  return false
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
