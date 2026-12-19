import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import {
  ArrowRight, BadgeCheck, BellRing, Calculator, Check, ClipboardList,
  ChevronDown, Images, Info, LayoutDashboard, Link2, Menu, Minus, ShieldCheck, X,
} from 'lucide-react'
import { Logo } from './shared'
import { CountryFlag } from './CountryFlag'
import type { PhoneCountryCode } from '../lib/phone'
import { appAuthUrl, isPricingPath, LOCALE_PATHS, PRICING_PATHS } from '../lib/siteRouting'
import { detectSiteLocale, marketingCopy, pricingCopy, type PricingCell, type SiteLocale } from './marketingContent'
import './marketing.css'


const seoMeta: Record<SiteLocale, { title: string; description: string; ogLocale: string }> = {
  'en-US': { title: 'Contractor Quote & Estimate Software | CrushTheQuote', description: 'CrushTheQuote is proposal software for small contractors: price with real margins, send proposals clients open, and follow up until they sign. From US$9.99/month.', ogLocale: 'en_US' },
  'pt-BR': { title: 'Software de orçamentos para prestadores | CrushTheQuote', description: 'Orce com margem real, envie propostas que o cliente abre e faça follow-up até assinar. Software de orçamentos para pequenos prestadores, a partir de US$ 9,99/mês.', ogLocale: 'pt_BR' },
  'es-ES': { title: 'Software de presupuestos para contratistas | CrushTheQuote', description: 'Presupuesta con margen real, envía propuestas que el cliente abre y haz seguimiento hasta firmar. Para pequeños contratistas en España y más, desde US$9.99/mes.', ogLocale: 'es_ES' },
  'fr-FR': { title: 'Logiciel de devis pour artisans et entrepreneurs | CrushTheQuote', description: 'Chiffrez avec une vraie marge, envoyez des propositions que le client ouvre et relancez jusqu’à la signature. Logiciel de devis pour artisans en France et au Canada, dès 9,99 $ US/mois.', ogLocale: 'fr_FR' },
}

const pricingSeoMeta: Record<SiteLocale, { title: string; description: string; ogLocale: string }> = {
  'en-US': { title: 'Contractor Quote Software Pricing | CrushTheQuote', description: 'Compare CrushTheQuote Starter, Pro and Business beta founding plans from US$9.99/month: proposals, follow-up, rescue, templates and team tools for small contractors.', ogLocale: 'en_US' },
  'pt-BR': { title: 'Preços do software de orçamentos | CrushTheQuote', description: 'Compare Starter, Pro e Business do CrushTheQuote a partir de US$ 9,99/mês: propostas, follow-up, resgate, modelos e ferramentas para equipes pequenas.', ogLocale: 'pt_BR' },
  'es-ES': { title: 'Precios del software de presupuestos | CrushTheQuote', description: 'Compara Starter, Pro y Business de CrushTheQuote desde US$9.99/mes: propuestas, seguimiento, rescate, plantillas y herramientas para equipos pequeños.', ogLocale: 'es_ES' },
  'fr-FR': { title: 'Tarifs du logiciel de devis | CrushTheQuote', description: 'Comparez Starter, Pro et Business de CrushTheQuote dès 9,99 $ US/mois : propositions, relances, sauvetage, modèles et outils pour petites équipes.', ogLocale: 'fr_FR' },
}

const languageOptions: Array<{ locale: SiteLocale; code: string; flag: PhoneCountryCode; name: string }> = [
  { locale: 'en-US', code: 'EN', flag: 'US', name: 'English' },
  { locale: 'pt-BR', code: 'PT', flag: 'BR', name: 'Português' },
  { locale: 'es-ES', code: 'ES', flag: 'ES', name: 'Español' },
  { locale: 'fr-FR', code: 'FR', flag: 'FR', name: 'Français' },
]

function LanguagePicker({ locale, label, onChange }: { locale: SiteLocale; label: string; onChange: (next: SiteLocale) => void }) {
  const [open, setOpen] = useState(false)
  const selectedIndex = languageOptions.findIndex((option) => option.locale === locale)
  const [highlighted, setHighlighted] = useState(selectedIndex)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])
  const listboxId = useId()
  const selected = languageOptions[selectedIndex] ?? languageOptions[0]

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const openMenu = (index = selectedIndex) => {
    setHighlighted(index)
    setOpen(true)
    window.requestAnimationFrame(() => optionRefs.current[index]?.focus())
  }

  const choose = (next: SiteLocale) => {
    setOpen(false)
    onChange(next)
    buttonRef.current?.focus()
  }

  const onButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      openMenu(selectedIndex)
    }
  }

  const onOptionKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      const next = Math.min(languageOptions.length - 1, index + 1)
      setHighlighted(next)
      optionRefs.current[next]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      const next = Math.max(0, index - 1)
      setHighlighted(next)
      optionRefs.current[next]?.focus()
    } else if (event.key === 'Home') {
      event.preventDefault()
      setHighlighted(0)
      optionRefs.current[0]?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      const next = languageOptions.length - 1
      setHighlighted(next)
      optionRefs.current[next]?.focus()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false)
      buttonRef.current?.focus()
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <div className="mkt-lang" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="mkt-lang-button"
        aria-label={`${label}: ${selected.code} ${selected.name}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onButtonKeyDown}
      >
        <CountryFlag code={selected.flag} />
        <span>{selected.code}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open ? (
        <div className="mkt-lang-menu" id={listboxId} role="listbox" aria-label={label}>
          {languageOptions.map((option, index) => (
            <button
              key={option.locale}
              ref={(node) => { optionRefs.current[index] = node }}
              type="button"
              role="option"
              aria-selected={option.locale === locale}
              aria-label={`${option.code} ${option.name}`}
              className={`mkt-lang-option${index === highlighted ? ' is-highlighted' : ''}`}
              onMouseEnter={() => setHighlighted(index)}
              onClick={() => choose(option.locale)}
              onKeyDown={(event) => onOptionKeyDown(event, index)}
            >
              <CountryFlag code={option.flag} />
              <span className="mkt-lang-code">{option.code}</span>
              <span className="mkt-lang-name">{option.name}</span>
              {option.locale === locale ? <Check size={15} aria-hidden="true" /> : <span className="mkt-lang-check" />}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function PlanFeature({ label, info, infoLabel, open, onToggle, onHover }: {
  label: string; info: string; infoLabel: string; open: boolean
  onToggle: () => void; onHover: (open: boolean) => void
}) {
  const tipId = useId()
  return (
    <li className="mkt-plan-feature">
      <Check size={16} aria-hidden="true" />
      <span className="mkt-plan-feature-label">{label}</span>
      <span
        className="mkt-info-wrap"
        onMouseEnter={() => onHover(true)}
        onMouseLeave={() => onHover(false)}
      >
        <button
          type="button"
          className="mkt-info-button"
          aria-label={`${infoLabel}: ${label}`}
          aria-expanded={open}
          aria-describedby={open ? tipId : undefined}
          onClick={(event) => { event.stopPropagation(); onToggle() }}
          onFocus={() => onHover(true)}
          onBlur={() => onHover(false)}
          onKeyDown={(event) => { if (event.key === 'Escape') onHover(false) }}
        >
          <Info size={15} aria-hidden="true" />
        </button>
        {open ? <span className="mkt-info-tip" role="tooltip" id={tipId}>{info}</span> : null}
      </span>
    </li>
  )
}

function setMeta(selector: string, attr: string, value: string) {
  document.head.querySelector(selector)?.setAttribute(attr, value)
}

const featureIcons = [Calculator, Images, Link2, BellRing, ClipboardList, LayoutDashboard]

export function MarketingSite() {
  const [locale, setLocale] = useState<SiteLocale>(detectSiteLocale)
  const [annual, setAnnual] = useState(false)
  const [openTip, setOpenTip] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [page] = useState<'home' | 'pricing'>(() => isPricingPath(window.location.pathname) ? 'pricing' : 'home')
  const copy = marketingCopy[locale]
  const pricing = pricingCopy[locale]
  const hostname = window.location.hostname
  const signupUrl = appAuthUrl(hostname, 'signup', locale)
  const loginUrl = appAuthUrl(hostname, 'signin', locale)

  useEffect(() => {
    document.documentElement.lang = locale
    try { window.localStorage.setItem('ctq-site-locale', locale) } catch { /* ignore */ }
    const meta = page === 'pricing' ? pricingSeoMeta[locale] : seoMeta[locale]
    document.title = meta.title
    setMeta('meta[name="description"]', 'content', meta.description)
    setMeta('meta[property="og:title"]', 'content', meta.title)
    setMeta('meta[property="og:description"]', 'content', meta.description)
    setMeta('meta[property="og:locale"]', 'content', meta.ogLocale)
    setMeta('meta[name="twitter:title"]', 'content', meta.title)
    setMeta('meta[name="twitter:description"]', 'content', meta.description)
    const canonical = `https://crushthequote.com${page === 'pricing' ? PRICING_PATHS[locale] : LOCALE_PATHS[locale]}`
    const alternates = page === 'pricing' ? PRICING_PATHS : LOCALE_PATHS
    setMeta('link[hreflang="en"]', 'href', `https://crushthequote.com${alternates['en-US']}`)
    setMeta('link[hreflang="pt-BR"]', 'href', `https://crushthequote.com${alternates['pt-BR']}`)
    setMeta('link[hreflang="es"]', 'href', `https://crushthequote.com${alternates['es-ES']}`)
    setMeta('link[hreflang="fr"]', 'href', `https://crushthequote.com${alternates['fr-FR']}`)
    setMeta('link[hreflang="x-default"]', 'href', page === 'pricing' ? 'https://crushthequote.com/prices/' : 'https://crushthequote.com/')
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
          offers: copy.plans.flatMap((plan) => [{ '@type': 'Offer', name: `${plan.name} monthly`, price: plan.monthly, priceCurrency: 'USD' }, { '@type': 'Offer', name: `${plan.name} annual`, price: plan.annual, priceCurrency: 'USD' }]),
        },
        {
          '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: locale,
          mainEntity: (page === 'pricing' ? pricing.faqs : copy.faqs).map((faq) => ({ '@type': 'Question', name: faq.q, acceptedAnswer: { '@type': 'Answer', text: faq.a } })),
        },
      ])
    }
  }, [locale, copy, page, pricing])

  useEffect(() => {
    if (!openTip) return
    const close = () => setOpenTip(null)
    const onKey = (event: globalThis.KeyboardEvent) => { if (event.key === 'Escape') close() }
    document.addEventListener('click', close)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', onKey) }
  }, [openTip])

  const homePath = LOCALE_PATHS[locale]
  const pricingPath = PRICING_PATHS[locale]
  const anchor = (id: string) => page === 'pricing' ? `${homePath}#${id}` : `#${id}`
  const changeLocale = (next: SiteLocale) => {
    setLocale(next)
    window.history.pushState(null, '', page === 'pricing' ? PRICING_PATHS[next] : LOCALE_PATHS[next])
  }
  const renderCell = (value: PricingCell) => {
    if (value === true) return <><Check size={17} aria-hidden="true" /><span className="sr-only">{pricing.included}</span></>
    if (value === false) return <><Minus size={17} aria-hidden="true" /><span className="sr-only">{pricing.notIncluded}</span></>
    return value
  }
  const planCards = (
    <>
      <div className="mkt-toggle" role="group" aria-label={copy.pricingKicker}>
        <button type="button" className={!annual ? 'active' : ''} onClick={() => setAnnual(false)}>{copy.monthly}</button>
        <button type="button" className={annual ? 'active' : ''} onClick={() => setAnnual(true)}>{copy.annual}</button>
      </div>
      {page === 'pricing' && <p className="mkt-annual-note">{pricing.annualSave}</p>}
      <div className="mkt-grid-3 mkt-plans">
        {copy.plans.map((plan, index) => (
          <article key={plan.name} className={`mkt-plan ${index === 1 ? 'featured' : ''}`}>
            {index === 1 && <span className="mkt-popular">{copy.mostPopular}</span>}
            <h3>{plan.name}</h3>
            <p className="mkt-plan-blurb">{plan.blurb}</p>
            <p className="mkt-price">US${annual ? plan.annual : plan.monthly}<small>{annual ? copy.perYear : copy.perMonth}</small></p>
            <ul>
              {plan.features.map((feature) => {
                const tipKey = `${plan.name}:${feature.label}`
                return (
                  <PlanFeature
                    key={tipKey}
                    label={feature.label}
                    info={feature.info}
                    infoLabel={copy.featureInfo}
                    open={openTip === tipKey}
                    onToggle={() => setOpenTip(openTip === tipKey ? null : tipKey)}
                    onHover={(next) => setOpenTip(next ? tipKey : null)}
                  />
                )
              })}
            </ul>
            <a className={index === 1 ? 'primary-button' : 'secondary-button'} href={signupUrl}>{copy.cta}</a>
          </article>
        ))}
      </div>
      <p className="mkt-beta-note">{copy.betaNote}</p>
    </>
  )

  return (
    <div className="mkt">
      <header className="mkt-header">
        <a href={homePath} aria-label="CrushTheQuote"><Logo /></a>
        <nav className="mkt-nav" aria-label="Main">
          <a href={anchor('features')}>{copy.navFeatures}</a>
          <a href={anchor('how')}>{copy.navHow}</a>
          <a href={pricingPath} aria-current={page === 'pricing' ? 'page' : undefined}>{copy.navPricing}</a>
          <a href={anchor('faq')}>{copy.navFaq}</a>
        </nav>
        <div className="mkt-header-actions">
          <a className="mkt-login" href={loginUrl}>{copy.login}</a>
          <a className="primary-button mkt-cta-small" href={signupUrl}>{copy.cta}</a>
          <LanguagePicker locale={locale} label={copy.language} onChange={changeLocale} />
          <button
            type="button"
            className="mkt-menu-button"
            aria-label={menuOpen ? copy.menuClose : copy.menuOpen}
            aria-expanded={menuOpen}
            aria-controls="mkt-mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
        {menuOpen ? (
          <nav className="mkt-mobile-menu" id="mkt-mobile-menu" aria-label="Main">
            <a href={anchor('features')} onClick={() => setMenuOpen(false)}>{copy.navFeatures}</a>
            <a href={anchor('how')} onClick={() => setMenuOpen(false)}>{copy.navHow}</a>
            <a href={pricingPath} aria-current={page === 'pricing' ? 'page' : undefined} onClick={() => setMenuOpen(false)}>{copy.navPricing}</a>
            <a href={anchor('faq')} onClick={() => setMenuOpen(false)}>{copy.navFaq}</a>
            <a href={loginUrl}>{copy.login}</a>
            <a className="primary-button mkt-mobile-menu-cta" href={signupUrl}>{copy.cta}</a>
          </nav>
        ) : null}
      </header>

      {page === 'pricing' ? (
      <main id="top" className="mkt-pricing-page">
        <section className="mkt-pricing-hero" aria-labelledby="pricing-page-title">
          <p className="mkt-kicker">{pricing.kicker}</p>
          <h1 id="pricing-page-title">{pricing.title.split('. ').map((part, index, parts) => (
            <span key={part} className="mkt-pricing-title-line">{part}{index < parts.length - 1 ? '.' : ''}</span>
          ))}</h1>
          <p className="mkt-section-sub">{pricing.sub}</p>
          {planCards}
        </section>

        <section className="mkt-section" aria-labelledby="plan-compare-title">
          <h2 id="plan-compare-title">{pricing.compareTitle}</h2>
          <p className="mkt-section-sub">{pricing.compareSub}</p>
          <div className="mkt-table-wrap mkt-plan-table-wrap">
            <table className="mkt-table mkt-plan-table">
              <caption className="sr-only">{pricing.compareTitle}</caption>
              <thead>
                <tr>
                  <th scope="col">{pricing.feature}</th>
                  {copy.plans.map((plan, index) => (
                    <th scope="col" key={plan.name} className={index === 1 ? 'mkt-plan-col-featured' : ''}>
                      {plan.name}<small>US${annual ? plan.annual : plan.monthly}{annual ? copy.perYear : copy.perMonth}</small>
                    </th>
                  ))}
                </tr>
              </thead>
              {pricing.groups.map((group) => (
                <tbody key={group.title}>
                  <tr className="mkt-plan-group"><th scope="colgroup" colSpan={4}>{group.title}</th></tr>
                  {group.rows.map((row) => (
                    <tr key={row.label}>
                      <th scope="row">{row.label}</th>
                      {row.values.map((value, index) => (
                        <td key={index} className={index === 1 ? 'mkt-us' : ''}>{renderCell(value)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </section>

        <section className="mkt-section mkt-pricing-notes" aria-labelledby="pricing-notes-title">
          <h2 id="pricing-notes-title">{pricing.noteTitle}</h2>
          <ul>
            {pricing.notes.map((note) => <li key={note}><ShieldCheck size={17} /> {note}</li>)}
          </ul>
        </section>

        <section className="mkt-section" aria-labelledby="pricing-faq-title">
          <p className="mkt-kicker">{copy.faqKicker}</p>
          <h2 id="pricing-faq-title">{pricing.faqTitle}</h2>
          <div className="mkt-faqs">
            {pricing.faqs.map((faq) => (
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
      ) : (
      <main id="top">
        <section className="mkt-hero">
          <div className="mkt-hero-copy">
            <span className="mkt-badge">{copy.badge}</span>
            <h1>{copy.heroTitle} <span>{copy.heroAccent}</span></h1>
            <p>{copy.heroSub}</p>
            <div className="mkt-hero-actions">
              <a className="primary-button large" href={signupUrl}>{copy.cta} <ArrowRight size={18} /></a>
              <a className="mkt-text-link" href="#how">{copy.heroSecondary} <ArrowRight size={16} /></a>
            </div>
            <small className="mkt-hero-note"><ShieldCheck size={15} /> {copy.heroNote}</small>
          </div>

          <div className="mkt-mock" aria-hidden="true">
            <div className="mkt-mock-card">
              <div className="mkt-mock-top"><span /><span /><span /></div>
              <div className="mkt-mock-head"><span>{copy.mockProposal}</span><span className="mkt-approved"><BadgeCheck size={14} /> {copy.mockApproved}</span></div>
              <strong className="mkt-mock-price">$18,940</strong>
              <div className="mkt-mock-progress"><i /></div>
              <div className="mkt-mock-stats">
                <span>{copy.mockMargin}<strong>38%</strong></span>
                <span>{copy.mockCloseRate}<strong>46%</strong></span>
                <span>{copy.mockPipeline}<strong>$48,250</strong></span>
              </div>
            </div>
            <div className="mkt-mock-chip"><span className="dot amber" />{copy.mockFollow}<strong>3</strong></div>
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
          {planCards}
          <p className="mkt-pricing-more"><a className="mkt-text-link" href={pricingPath}>{pricing.compareTitle} <ArrowRight size={16} /></a></p>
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
      )}

      <footer className="mkt-footer">
        <Logo />
        <p><strong>{copy.footerTagline}</strong><br />{copy.footerNote}</p>
        <nav aria-label="Footer">
          <a href={anchor('features')}>{copy.navFeatures}</a>
          <a href={pricingPath}>{copy.navPricing}</a>
          <a href={anchor('faq')}>{copy.navFaq}</a>
          <a href={loginUrl}>{copy.login}</a>
          <a href={page === 'pricing' ? PRICING_PATHS['en-US'] : LOCALE_PATHS['en-US']} hrefLang="en">English</a>
          <a href={page === 'pricing' ? PRICING_PATHS['pt-BR'] : LOCALE_PATHS['pt-BR']} hrefLang="pt-BR">Português (BR)</a>
          <a href={page === 'pricing' ? PRICING_PATHS['es-ES'] : LOCALE_PATHS['es-ES']} hrefLang="es">Español</a>
          <a href={page === 'pricing' ? PRICING_PATHS['fr-FR'] : LOCALE_PATHS['fr-FR']} hrefLang="fr">Français</a>
        </nav>
      </footer>
      <div className="mkt-sticky-cta">
        <a className="primary-button" href={signupUrl}>{copy.cta} <ArrowRight size={18} /></a>
      </div>
    </div>
  )
}
