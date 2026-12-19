// Prerenders every marketing route to a real static HTML file in dist/
// with a localized <head> (title/description/canonical/hreflang/OG/
// Twitter/JSON-LD) and visible static content for crawlers and no-JS
// visitors. React replaces #root on mount, so users see the app, not a
// duplicate. Also emits app-shell.html (clean shell for /login, /join,
// /p/*, /site rewrites), 404.html (real 404 via wrangler 404-page) and
// sitemap.xml. Content comes from the same modules the app renders, so
// static and hydrated pages cannot drift apart.
//
// Run automatically by `npm run build` after `vite build`.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { marketingCopy, pricingCopy } from '../src/components/marketingContent.ts'
import { guideCopy } from '../src/components/guideContent.ts'
import { homeSeo, legalCopy, LEGAL_UPDATED, OG_IMAGE, pricingSeo, siteChrome } from '../src/components/seoContent.ts'
import {
  GUIDE_TOPICS, guidePaths, HREFLANG, LEGAL_KINDS, legalPaths, LOCALE_PATHS,
  PRICING_PATHS, SITE_LOCALES, SITE_ORIGIN, xDefaultPath,
} from '../src/lib/siteRouting.ts'

// Bump when marketing/guide/legal copy changes materially.
const LASTMOD = '2026-12-19'
const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')

const esc = (value) => String(value)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')

const groups = [
  { route: { kind: 'home', locale: 'en-US' }, paths: LOCALE_PATHS },
  { route: { kind: 'pricing', locale: 'en-US' }, paths: PRICING_PATHS },
  ...LEGAL_KINDS.map((kind) => ({ route: { kind, locale: 'en-US' }, paths: legalPaths(kind) })),
  ...GUIDE_TOPICS.map((topic) => ({ route: { kind: 'guide', topic, locale: 'en-US' }, paths: guidePaths(topic) })),
]

function metaFor(route, locale) {
  if (route.kind === 'guide') {
    const guide = guideCopy[locale][route.topic]
    return { title: guide.title, description: guide.description, ogLocale: homeSeo[locale].ogLocale }
  }
  if (route.kind === 'privacy' || route.kind === 'terms') {
    const legal = legalCopy[locale][route.kind]
    return { title: legal.title, description: legal.description, ogLocale: homeSeo[locale].ogLocale }
  }
  return route.kind === 'pricing' ? pricingSeo[locale] : homeSeo[locale]
}

function jsonLdFor(route, locale, canonical, meta) {
  const copy = marketingCopy[locale]
  const blocks = []
  if (route.kind === 'guide') {
    const guide = guideCopy[locale][route.topic]
    blocks.push({
      '@context': 'https://schema.org', '@type': 'Article',
      headline: guide.h1, description: guide.description, inLanguage: locale,
      mainEntityOfPage: canonical, image: OG_IMAGE, dateModified: LASTMOD,
      author: { '@type': 'Organization', name: 'CrushTheQuote' },
      publisher: { '@type': 'Organization', name: 'CrushTheQuote' },
    })
  } else if (route.kind === 'privacy' || route.kind === 'terms') {
    const legal = legalCopy[locale][route.kind]
    blocks.push({
      '@context': 'https://schema.org', '@type': 'WebPage',
      name: legal.h1, description: legal.description, inLanguage: locale,
      url: canonical, dateModified: LASTMOD,
    })
  } else {
    blocks.push({
      '@context': 'https://schema.org', '@type': 'SoftwareApplication',
      name: 'CrushTheQuote', applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web', url: canonical, inLanguage: locale, image: OG_IMAGE,
      description: meta.description,
      offers: copy.plans.flatMap((plan) => [
        { '@type': 'Offer', name: `${plan.name} monthly`, price: plan.monthly, priceCurrency: 'USD' },
        { '@type': 'Offer', name: `${plan.name} annual`, price: plan.annual, priceCurrency: 'USD' },
      ]),
    })
  }
  // FAQ structured data must match the FAQs visible on the page.
  const faqs = route.kind === 'guide' ? guideCopy[locale][route.topic].faqs
    : route.kind === 'pricing' ? pricingCopy[locale].faqs
    : route.kind === 'home' ? copy.faqs
    : null
  if (faqs) {
    blocks.push({
      '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: locale,
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question', name: faq.q,
        acceptedAnswer: { '@type': 'Answer', text: faq.a },
      })),
    })
  }
  return blocks
}

const MAIN_STYLE = 'font-family: system-ui, sans-serif; max-width: 760px; margin: 8vh auto; padding: 0 20px; color: #101828; line-height: 1.65'

function footerLinks(locale) {
  const copy = marketingCopy[locale]
  const chrome = siteChrome[locale]
  const links = [
    [LOCALE_PATHS[locale], 'CrushTheQuote'],
    [PRICING_PATHS[locale], copy.navPricing],
    ...GUIDE_TOPICS.map((topic) => [guidePaths(topic)[locale], chrome.guideShort[topic]]),
    [legalPaths('privacy')[locale], chrome.privacy],
    [legalPaths('terms')[locale], chrome.terms],
  ]
  return `<nav>${links.map(([href, label]) => `<a href="${href}">${esc(label)}</a>`).join(' · ')}</nav>`
}

function signupLink(locale) {
  const copy = marketingCopy[locale]
  return `<p><a href="https://app.crushthequote.com/login?lang=${locale}">${esc(copy.cta)}</a> · <a href="https://app.crushthequote.com/login?mode=signin&amp;lang=${locale}">${esc(copy.login)}</a></p>`
}

function faqHtml(faqs) {
  return faqs.map((faq) => `<h3>${esc(faq.q)}</h3><p>${esc(faq.a)}</p>`).join('\n')
}

function staticBody(route, locale) {
  const copy = marketingCopy[locale]
  const chrome = siteChrome[locale]
  let inner = ''
  if (route.kind === 'home') {
    inner = `
        <h1>${esc(copy.heroTitle)} ${esc(copy.heroAccent)}</h1>
        <p>${esc(copy.heroSub)}</p>
        <p>${esc(copy.heroNote)}</p>
        ${signupLink(locale)}
        <h2>${esc(copy.featuresTitle)}</h2>
        ${copy.features.map((f) => `<h3>${esc(f.title)}</h3><p>${esc(f.text)}</p>`).join('\n')}
        <h2>${esc(copy.howTitle)}</h2>
        <ol>${copy.steps.map((s) => `<li><strong>${esc(s.title)}</strong> — ${esc(s.text)}</li>`).join('')}</ol>
        <h2>${esc(copy.pricingTitle)}</h2>
        <p>${esc(copy.pricingSub)}</p>
        <ul>${copy.plans.map((plan) => `<li><strong>${esc(plan.name)}</strong> — US$${plan.monthly}${esc(copy.perMonth)} / US$${plan.annual}${esc(copy.perYear)}. ${esc(plan.blurb)}</li>`).join('')}</ul>
        <p>${esc(copy.betaNote)}</p>
        <h2>${esc(chrome.guidesTitle)}</h2>
        <p>${esc(chrome.guidesSub)}</p>
        <ul>${GUIDE_TOPICS.map((topic) => `<li><a href="${guidePaths(topic)[locale]}">${esc(chrome.guideShort[topic])}</a></li>`).join('')}</ul>
        <h2>${esc(copy.faqTitle)}</h2>
        ${faqHtml(copy.faqs)}`
  } else if (route.kind === 'pricing') {
    const pricing = pricingCopy[locale]
    inner = `
        <h1>${esc(pricing.title)}</h1>
        <p>${esc(pricing.sub)}</p>
        ${signupLink(locale)}
        ${copy.plans.map((plan) => `
        <h2>${esc(plan.name)} — US$${plan.monthly}${esc(copy.perMonth)} / US$${plan.annual}${esc(copy.perYear)}</h2>
        <p>${esc(plan.blurb)}</p>
        <ul>${plan.features.map((f) => `<li>${esc(f.label)}</li>`).join('')}</ul>`).join('\n')}
        <p>${esc(copy.betaNote)}</p>
        <h2>${esc(pricing.noteTitle)}</h2>
        <ul>${pricing.notes.map((note) => `<li>${esc(note)}</li>`).join('')}</ul>
        <h2>${esc(pricing.faqTitle)}</h2>
        ${faqHtml(pricing.faqs)}`
  } else if (route.kind === 'guide') {
    const guide = guideCopy[locale][route.topic]
    inner = `
        <p>${esc(guide.kicker)}</p>
        <h1>${esc(guide.h1)}</h1>
        <p>${esc(guide.intro)}</p>
        ${guide.sections.map((section) => `
        <h2>${esc(section.h)}</h2>
        ${section.p ? `<p>${esc(section.p)}</p>` : ''}
        ${section.items ? `<ul>${section.items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}`).join('\n')}
        <h2>${esc(guide.faqTitle)}</h2>
        ${faqHtml(guide.faqs)}
        <h2>${esc(guide.ctaTitle)}</h2>
        <p>${esc(guide.ctaText)}</p>
        ${signupLink(locale)}
        <h2>${esc(chrome.relatedGuides)}</h2>
        <ul>${GUIDE_TOPICS.filter((topic) => topic !== route.topic)
          .map((topic) => `<li><a href="${guidePaths(topic)[locale]}">${esc(chrome.guideShort[topic])}</a></li>`).join('')}</ul>`
  } else {
    const legal = legalCopy[locale][route.kind]
    inner = `
        <h1>${esc(legal.h1)}</h1>
        <p>${esc(chrome.updatedLabel)}: ${LEGAL_UPDATED}</p>
        <p>${esc(legal.intro)}</p>
        ${legal.sections.map((section) => `
        <h2>${esc(section.h)}</h2>
        ${section.items.map((item) => `<p>${esc(item)}</p>`).join('\n')}`).join('\n')}`
  }
  return `<main id="seo-static" style="${MAIN_STYLE}">${inner}\n        ${footerLinks(locale)}\n      </main>`
}

function replaceOnce(html, pattern, replacement, what) {
  if (!pattern.test(html)) throw new Error(`prerender: ${what} not found in shell`)
  return html.replace(pattern, replacement)
}

function renderPage(shell, group, locale) {
  const { route, paths } = group
  const meta = metaFor(route, locale)
  const canonical = `${SITE_ORIGIN}${paths[locale]}`
  let html = shell
  html = replaceOnce(html, /<html lang="[^"]*">/, `<html lang="${locale}">`, 'html lang')
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`, 'title')
  const setAttr = (selector, value) => {
    const pattern = new RegExp(`(${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}=")[^"]*(")`)
    html = replaceOnce(html, pattern, `$1${esc(value)}$2`, selector)
  }
  setAttr('<meta name="description" content', meta.description)
  setAttr('<link rel="canonical" href', canonical)
  for (const alt of SITE_LOCALES) {
    setAttr(`<link rel="alternate" hreflang="${HREFLANG[alt]}" href`, `${SITE_ORIGIN}${paths[alt]}`)
  }
  setAttr('<link rel="alternate" hreflang="x-default" href', `${SITE_ORIGIN}${xDefaultPath(route)}`)
  setAttr('<meta property="og:title" content', meta.title)
  setAttr('<meta property="og:description" content', meta.description)
  setAttr('<meta property="og:image" content', OG_IMAGE)
  setAttr('<meta property="og:url" content', canonical)
  setAttr('<meta property="og:locale" content', meta.ogLocale)
  // og:locale:alternate must list the OTHER locales, not repeat this one.
  const otherLocales = SITE_LOCALES.filter((alt) => alt !== locale)
    .map((alt) => homeSeo[alt].ogLocale)
  let alternateIndex = 0
  html = html.replace(/(<meta property="og:locale:alternate" content=")[^"]*(")/g,
    (match, open, close) => `${open}${otherLocales[alternateIndex++] ?? ''}${close}`)
  setAttr('<meta name="twitter:title" content', meta.title)
  setAttr('<meta name="twitter:description" content', meta.description)
  setAttr('<meta name="twitter:image" content', OG_IMAGE)
  const jsonLd = JSON.stringify(jsonLdFor(route, locale, canonical, meta), null, 2)
  html = replaceOnce(
    html,
    /<script id="ctq-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script id="ctq-jsonld" type="application/ld+json">\n${jsonLd.replaceAll('</', '<\\/')}\n    </script>`,
    'json-ld',
  )
  html = replaceOnce(
    html,
    /<main id="seo-static"[\s\S]*?<\/main>/,
    staticBody(route, locale),
    'seo-static',
  )
  return html
}

async function writeRoute(path, html) {
  const file = path === '/' ? join(dist, 'index.html') : join(dist, path, 'index.html')
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, html)
  return file
}

const shell = await readFile(join(dist, 'index.html'), 'utf8')
let pages = 0
for (const group of groups) {
  for (const locale of SITE_LOCALES) {
    await writeRoute(group.paths[locale], renderPage(shell, group, locale))
    pages += 1
  }
  // x-default (unprefixed) serves the English page; its canonical points
  // at the /en/ version so the duplicate never competes in search.
  await writeRoute(xDefaultPath(group.route), renderPage(shell, group, 'en-US'))
  pages += 1
}

// Clean app shell for /login, /join, /p/* and /site rewrites: no
// marketing copy, no canonical/hreflang, noindex.
let appShell = shell
appShell = replaceOnce(appShell, /<title>[^<]*<\/title>/, '<title>CrushTheQuote</title>', 'app title')
appShell = appShell.replace(/\s*<link rel="canonical"[^>]*>/, '')
appShell = appShell.replace(/\s*<link rel="alternate"[^>]*>/g, '')
appShell = replaceOnce(
  appShell,
  /<main id="seo-static"[\s\S]*?<\/main>/,
  '<main id="seo-static" style="display:none"></main>',
  'app seo-static',
)
appShell = replaceOnce(
  appShell,
  /<meta name="description"[^>]*>/,
  '<meta name="robots" content="noindex, nofollow" />',
  'app robots',
)
await writeFile(join(dist, 'app-shell.html'), appShell)

// Real 404 page (wrangler not_found_handling: "404-page"). Standalone:
// no JS bundle, links into every language home.
const notFoundLinks = SITE_LOCALES.map((locale) => {
  const chrome = siteChrome[locale]
  return `<li><a href="${LOCALE_PATHS[locale]}">${esc(chrome.notFoundHome)}</a> · <a href="${PRICING_PATHS[locale]}">${esc(chrome.notFoundPricing)}</a></li>`
}).join('\n          ')
await writeFile(join(dist, '404.html'), `<!doctype html>
<html lang="en-US">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, follow" />
    <title>Page not found | CrushTheQuote</title>
  </head>
  <body>
    <main style="${MAIN_STYLE}">
      <h1>404 — ${esc(siteChrome['en-US'].notFoundTitle)}</h1>
      <p>${esc(siteChrome['en-US'].notFoundText)}</p>
      <ul>
          ${notFoundLinks}
      </ul>
      ${footerLinks('en-US')}
    </main>
  </body>
</html>
`)

// Sitemap: one <loc> per localized page (no x-default duplicates), each
// with the full hreflang set including x-default.
const sitemapUrls = []
for (const group of groups) {
  const alternates = [
    ...SITE_LOCALES.map((locale) =>
      `    <xhtml:link rel="alternate" hreflang="${HREFLANG[locale]}" href="${SITE_ORIGIN}${group.paths[locale]}" />`),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}${xDefaultPath(group.route)}" />`,
  ].join('\n')
  for (const locale of SITE_LOCALES) {
    sitemapUrls.push(`  <url>\n    <loc>${SITE_ORIGIN}${group.paths[locale]}</loc>\n    <lastmod>${LASTMOD}</lastmod>\n${alternates}\n  </url>`)
  }
}
await writeFile(join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${sitemapUrls.join('\n')}\n</urlset>\n`)

console.log(`prerender-seo: ${pages} marketing pages + app-shell + 404 + sitemap (${sitemapUrls.length} urls)`)
