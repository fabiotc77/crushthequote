import { useEffect, useState } from 'react'
import {
  ArrowRight, BadgeCheck, BellRing, Calculator, Check, ClipboardList,
  Globe2, Images, LayoutDashboard, Link2, ShieldCheck, Sparkles, X,
} from 'lucide-react'
import { Logo } from './shared'
import { appAuthUrl, LOCALE_PATHS } from '../lib/siteRouting'
import { detectSiteLocale, marketingCopy, type SiteLocale } from './marketingContent'
import './marketing.css'


const seoMeta: Record<SiteLocale, { title: string; description: string; ogLocale: string }> = {
  'en-US': { title: 'Contractor Quote & Estimate Software | CrushTheQuote', description: 'CrushTheQuote is proposal software for small contractors: price with real margins, send proposals clients open, and follow up until they sign. From US$9.99/month.', ogLocale: 'en_US' },
  'pt-BR': { title: 'Software de orçamentos para prestadores | CrushTheQuote', description: 'Orce com margem real, envie propostas que o cliente abre e faça follow-up até assinar. Software de orçamentos para pequenos prestadores, a partir de US$ 9,99/mês.', ogLocale: 'pt_BR' },
  'es-ES': { title: 'Software de presupuestos para contratistas | CrushTheQuote', description: 'Presupuesta con margen real, envía propuestas que el cliente abre y haz seguimiento hasta firmar. Para pequeños contratistas en España y más, desde US$9.99/mes.', ogLocale: 'es_ES' },
  'fr-FR': { title: 'Logiciel de devis pour artisans et entrepreneurs | CrushTheQuote', description: 'Chiffrez avec une vraie marge, envoyez des propositions que le client ouvre et relancez jusqu’à la signature. Logiciel de devis pour artisans en France et au Canada, dès 9,99 $ US/mois.', ogLocale: 'fr_FR' },
}

function setMeta(selector: string, attr: string, value: string) {
  document.head.querySelector(selector)?.setAttribute(attr, value)
}

const featureIcons = [Calculator, Images, Link2, BellRing, ClipboardList, LayoutDashboard]

export function MarketingSite() {
  const [locale, setLocale] = useState<SiteLocale>(detectSiteLocale)
  const [annual, setAnnual] = useState(false)
  const copy = marketingCopy[locale]
  const hostname = window.location.hostname
  const signupUrl = appAuthUrl(hostname, 'signup')
  const loginUrl = appAuthUrl(hostname, 'signin')

  useEffect(() => {
    document.documentElement.lang = locale
    try { window.localStorage.setItem('ctq-site-locale', locale) } catch { /* ignore */ }
    const meta = seoMeta[locale]
    document.title = meta.title
    setMeta('meta[name="description"]', 'content', meta.description)
    setMeta('meta[property="og:title"]', 'content', meta.title)
    setMeta('meta[property="og:description"]', 'content', meta.description)
    setMeta('meta[property="og:locale"]', 'content', meta.ogLocale)
    setMeta('meta[name="twitter:title"]', 'content', meta.title)
    setMeta('meta[name="twitter:description"]', 'content', meta.description)
    const canonical = `https://crushthequote.com${LOCALE_PATHS[locale]}`
    setMeta('link[rel="canonical"]', 'href', canonical)
    setMeta('meta[property="og:url"]', 'content', canonical)
    const script = document.getElementById('ctq-jsonld')
    if (script) {
      script.textContent = JSON.stringify([
        {
          '@context': 'https://schema.org', '@type': 'SoftwareApplication',
          name: 'CrushTheQuote', applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web', url: canonical, inLanguage: locale,
          description: meta.description,
          offers: copy.plans.map((plan) => ({ '@type': 'Offer', name: plan.name, price: plan.monthly, priceCurrency: 'USD' })),
        },
        {
          '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: locale,
          mainEntity: copy.faqs.map((faq) => ({ '@type': 'Question', name: faq.q, acceptedAnswer: { '@type': 'Answer', text: faq.a } })),
        },
      ])
    }
  }, [locale, copy])

  return (
    <div className="mkt">
      <header className="mkt-header">
        <a href="#top" aria-label="CrushTheQuote"><Logo /></a>
        <nav className="mkt-nav" aria-label="Main">
          <a href="#features">{copy.navFeatures}</a>
          <a href="#how">{copy.navHow}</a>
          <a href="#pricing">{copy.navPricing}</a>
          <a href="#faq">{copy.navFaq}</a>
        </nav>
        <div className="mkt-header-actions">
          <label className="mkt-lang">
            <Globe2 size={16} aria-hidden="true" />
            <span className="sr-only">{copy.language}</span>
            <select aria-label={copy.language} value={locale} onChange={(e) => { const next = e.target.value as SiteLocale; setLocale(next); window.history.pushState(null, '', LOCALE_PATHS[next]) }}>
              <option value="en-US">English</option>
              <option value="pt-BR">Português (BR)</option>
              <option value="es-ES">Español</option>
              <option value="fr-FR">Français</option>
            </select>
          </label>
          <a className="mkt-login" href={loginUrl}>{copy.login}</a>
          <a className="primary-button mkt-cta-small" href={signupUrl}>{copy.cta}</a>
        </div>
      </header>

      <main id="top">
        <section className="mkt-hero">
          <div className="mkt-hero-copy">
            <span className="mkt-badge"><Sparkles size={15} /> {copy.badge}</span>
            <h1>{copy.heroTitle} <span>{copy.heroAccent}</span></h1>
            <p>{copy.heroSub}</p>
            <div className="mkt-hero-actions">
              <a className="primary-button large" href={signupUrl}>{copy.cta} <ArrowRight size={18} /></a>
              <a className="secondary-button large" href="#how">{copy.heroSecondary}</a>
            </div>
            <small className="mkt-hero-note"><ShieldCheck size={15} /> {copy.heroNote}</small>
          </div>

          <div className="mkt-mock" aria-hidden="true">
            <div className="mkt-mock-card mkt-mock-dash">
              <div className="mkt-mock-head"><span>{copy.mockPipeline}</span><strong>$48,250</strong></div>
              <div className="mkt-bars"><i style={{ height: '38%' }} /><i style={{ height: '55%' }} /><i style={{ height: '46%' }} /><i style={{ height: '72%' }} /><i className="hot" style={{ height: '92%' }} /></div>
              <div className="mkt-mock-row"><span className="dot amber" />{copy.mockOpen}<strong>4</strong></div>
              <div className="mkt-mock-row"><span className="dot blue" />{copy.mockViewed}<strong>$12,400</strong></div>
              <div className="mkt-mock-row"><span className="dot green" />{copy.mockCloseRate}<strong>46%</strong></div>
            </div>
            <div className="mkt-mock-card mkt-mock-proposal">
              <div className="mkt-mock-head"><span>{copy.mockProposal}</span><span className="mkt-approved"><BadgeCheck size={14} /> {copy.mockApproved}</span></div>
              <strong className="mkt-mock-price">$18,940</strong>
              <div className="mkt-mock-row"><span className="dot green" />{copy.mockMargin}<strong>38%</strong></div>
              <div className="mkt-mock-row"><span className="dot amber" />{copy.mockFollow}<strong>3</strong></div>
            </div>
          </div>
        </section>

        <section className="mkt-section" aria-labelledby="pain-title">
          <p className="mkt-kicker">{copy.painKicker}</p>
          <h2 id="pain-title">{copy.painTitle}</h2>
          <div className="mkt-grid-3">
            {copy.pains.map((pain) => (
              <article key={pain.title} className="mkt-card"><X className="mkt-card-x" size={20} /><h3>{pain.title}</h3><p>{pain.text}</p></article>
            ))}
          </div>
        </section>

        <section className="mkt-section" id="how" aria-labelledby="how-title">
          <p className="mkt-kicker">{copy.howKicker}</p>
          <h2 id="how-title">{copy.howTitle}</h2>
          <div className="mkt-grid-3">
            {copy.steps.map((step, index) => (
              <article key={step.title} className="mkt-card mkt-step">
                <span className="mkt-step-num">{index + 1}</span><h3>{step.title}</h3><p>{step.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mkt-section" id="features" aria-labelledby="features-title">
          <p className="mkt-kicker">{copy.featuresKicker}</p>
          <h2 id="features-title">{copy.featuresTitle}</h2>
          <p className="mkt-section-sub">{copy.featuresSub}</p>
          <div className="mkt-grid-3">
            {copy.features.map((feature, index) => {
              const Icon = featureIcons[index]
              return (
                <article key={feature.title} className="mkt-card">
                  <span className="mkt-icon"><Icon size={21} /></span><h3>{feature.title}</h3><p>{feature.text}</p>
                </article>
              )
            })}
          </div>
        </section>

        <section className="mkt-section mkt-compare" aria-labelledby="compare-title">
          <p className="mkt-kicker">{copy.compareKicker}</p>
          <h2 id="compare-title">{copy.compareTitle}</h2>
          <p className="mkt-section-sub">{copy.compareSub}</p>
          <div className="mkt-table-wrap">
            <table className="mkt-table">
              <thead><tr>{copy.compareCols.map((col) => <th key={col}>{col}</th>)}</tr></thead>
              <tbody>
                {copy.compareRows.map((row) => (
                  <tr key={row[0]}><th>{row[0]}</th><td className="mkt-us"><Check size={16} /> {row[1]}</td><td>{row[2]}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mkt-section" id="pricing" aria-labelledby="pricing-title">
          <p className="mkt-kicker">{copy.pricingKicker}</p>
          <h2 id="pricing-title">{copy.pricingTitle}</h2>
          <p className="mkt-section-sub">{copy.pricingSub}</p>
          <div className="mkt-toggle" role="group" aria-label={copy.pricingKicker}>
            <button type="button" className={!annual ? 'active' : ''} onClick={() => setAnnual(false)}>{copy.monthly}</button>
            <button type="button" className={annual ? 'active' : ''} onClick={() => setAnnual(true)}>{copy.annual}</button>
          </div>
          <div className="mkt-grid-3 mkt-plans">
            {copy.plans.map((plan, index) => (
              <article key={plan.name} className={`mkt-plan ${index === 1 ? 'featured' : ''}`}>
                {index === 1 && <span className="mkt-popular">{copy.mostPopular}</span>}
                <h3>{plan.name}</h3>
                <p className="mkt-plan-blurb">{plan.blurb}</p>
                <p className="mkt-price">US${annual ? plan.annual : plan.monthly}<small>{annual ? copy.perYear : copy.perMonth}</small></p>
                <ul>
                  {plan.features.map((feature) => <li key={feature}><Check size={16} /> {feature}</li>)}
                </ul>
                <a className={index === 1 ? 'primary-button' : 'secondary-button'} href={signupUrl}>{copy.cta}</a>
              </article>
            ))}
          </div>
          <p className="mkt-beta-note">{copy.betaNote}</p>
        </section>

        <section className="mkt-section" id="faq" aria-labelledby="faq-title">
          <p className="mkt-kicker">{copy.faqKicker}</p>
          <h2 id="faq-title">{copy.faqTitle}</h2>
          <div className="mkt-faqs">
            {copy.faqs.map((faq) => (
              <details key={faq.q}><summary>{faq.q}</summary><p>{faq.a}</p></details>
            ))}
          </div>
        </section>

        <section className="mkt-final">
          <h2>{copy.finalTitle}</h2>
          <p>{copy.finalSub}</p>
          <a className="primary-button large" href={signupUrl}>{copy.cta} <ArrowRight size={18} /></a>
        </section>
      </main>

      <footer className="mkt-footer">
        <Logo />
        <p><strong>{copy.footerTagline}</strong><br />{copy.footerNote}</p>
        <nav aria-label="Footer">
          <a href="#features">{copy.navFeatures}</a>
          <a href="#pricing">{copy.navPricing}</a>
          <a href="#faq">{copy.navFaq}</a>
          <a href={loginUrl}>{copy.login}</a>
          <a href="/en/" hrefLang="en">English</a>
          <a href="/pt-br/" hrefLang="pt-BR">Português (BR)</a>
          <a href="/es/" hrefLang="es">Español</a>
          <a href="/fr/" hrefLang="fr">Français</a>
        </nav>
      </footer>
    </div>
  )
}
