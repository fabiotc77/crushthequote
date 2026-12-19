import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MarketingSite } from './MarketingSite'

function chooseLanguage(label: RegExp, optionName: RegExp) {
  fireEvent.click(screen.getByRole('button', { name: label }))
  fireEvent.click(screen.getByRole('option', { name: optionName }))
}

describe('marketing website', () => {
  afterEach(() => cleanup())

  beforeEach(() => {
    window.localStorage.clear()
    window.history.replaceState(null, '', '/')
    Object.defineProperty(window.navigator, 'language', { value: 'en-US', configurable: true })
    Object.defineProperty(window.navigator, 'languages', { value: ['en-US'], configurable: true })
  })

  it('renders hero, pricing in USD and CTAs to the app login', () => {
    render(<MarketingSite />)
    expect(screen.getByRole('heading', { level: 1, name: /Close more of it/i })).toBeTruthy()
    expect(screen.getByText('US$14.99')).toBeTruthy()
    const ctas = screen.getAllByRole('link', { name: /Create my first quote/i })
    expect(ctas.length).toBeGreaterThan(1)
    for (const cta of ctas) expect(['/en/prices/','https://app.crushthequote.com/login?mode=signup&lang=en-US']).toContain(cta.getAttribute('href'))
    expect(screen.getAllByRole('link', { name: /Log in/i })[0].getAttribute('href'))
      .toBe('https://app.crushthequote.com/login?mode=signin&lang=en-US')
    const language = screen.getByRole('button', { name: /Language: EN English/i })
    expect(language.textContent).toContain('EN')
    expect(language.querySelector('svg.country-flag')).toBeTruthy()
    fireEvent.click(language)
    expect(screen.getAllByRole('option').map((option) => option.getAttribute('aria-label'))).toEqual([
      'EN English', 'PT Português', 'ES Español', 'FR Français',
    ])
    for (const option of screen.getAllByRole('option')) {
      expect(option.querySelector('svg.country-flag')).toBeTruthy()
    }
  })

  it('toggles monthly/annual pricing without converting currency', () => {
    render(<MarketingSite />)
    fireEvent.click(screen.getByRole('button', { name: 'Annual' }))
    expect(screen.getByText('US$149')).toBeTruthy()
    expect(screen.queryByText('US$14.99')).toBeNull()
  })

  it('translates the whole page when switching language', () => {
    render(<MarketingSite />)
    chooseLanguage(/Language: EN English/i, /PT Português/i)
    expect(screen.getByRole('heading', { level: 1, name: /Feche mais propostas/i })).toBeTruthy()
    expect(screen.getAllByRole('link', { name: /Criar meu primeiro orçamento/i }).length).toBeGreaterThan(1)
    expect(document.title).toMatch(/Software de orçamentos para prestadores/i)
    expect(window.location.pathname).toBe('/pt-br/')
    chooseLanguage(/Idioma: PT Português/i, /FR Français/i)
    expect(screen.getByRole('heading', { level: 1, name: /Signez plus de devis/i })).toBeTruthy()
  })

  it('links header pricing to the localized pricing page', () => {
    render(<MarketingSite />)
    const pricingLinks = screen.getAllByRole('link', { name: /^Pricing$/i })
    expect(pricingLinks[0].getAttribute('href')).toBe('/en/prices/')
  })

  it('renders localized pricing comparison and switches pricing locale', () => {
    window.history.replaceState(null, '', '/pt-br/prices/')
    render(<MarketingSite />)
    expect(screen.getByRole('heading', { level: 1, name: /Transforme orçamentos/i })).toBeTruthy()
    expect(screen.getByRole('table', { name: /Compare todos os planos/i })).toBeTruthy()
    expect(screen.getByText('Lista de resgate e pontuação de calor')).toBeTruthy()
    expect(screen.getByText(/Impostos podem variar/i)).toBeTruthy()
    expect(document.title).toMatch(/Preços do software de orçamentos/i)
    chooseLanguage(/Idioma: PT Português/i, /FR Français/i)
    expect(window.location.pathname).toBe('/fr/prices/')
    expect(screen.getByRole('heading', { level: 1, name: /Transformez vos devis/i })).toBeTruthy()
    expect(document.title).toMatch(/Tarifs du logiciel de devis/i)
  })

  it('shows clear plan benefits with info popups and the Starter limit', () => {
    window.history.replaceState(null, '', '/pt-br/prices/')
    render(<MarketingSite />)
    expect(screen.getByText('Até 10 orçamentos por mês')).toBeTruthy()
    expect(screen.getByText('Receba por cartão ou ACH direto na sua conta')).toBeTruthy()
    expect(screen.getByText('Orçamentos ilimitados')).toBeTruthy()
    // Every benefit line in Starter (11), Pro (13) and Business (9) has an info icon.
    expect(screen.getAllByRole('button', { name: /^Mais sobre:/ })).toHaveLength(33)
    fireEvent.click(screen.getByRole('button', { name: 'Mais sobre: Cadastro de clientes com histórico de trabalhos' }))
    expect(screen.getByRole('tooltip').textContent).toContain('todos os orçamentos de cada cliente')
  })

  it('detects fr-CA browsers as the single Français', () => {
    Object.defineProperty(window.navigator, 'language', { value: 'fr-CA', configurable: true })
    Object.defineProperty(window.navigator, 'languages', { value: ['fr-CA'], configurable: true })
    render(<MarketingSite />)
    expect(screen.getByRole('button', { name: /Langue: FR Français/i }).textContent).toContain('FR')
    expect(screen.getByRole('heading', { level: 1, name: /Signez plus de devis/i })).toBeTruthy()
  })

  it('renders a localized guide and switches language on the same topic', () => {
    window.history.replaceState(null, '', '/pt-br/orcamento-de-pintura/')
    render(<MarketingSite />)
    expect(screen.getByRole('heading', { level: 1, name: /Orçamento de pintura/i })).toBeTruthy()
    expect(document.title).toMatch(/Orçamento de Pintura/i)
    expect(screen.getAllByRole('link', { name: /Modelo de orçamento/i }).length).toBeGreaterThan(0)
    chooseLanguage(/Idioma: PT Português/i, /EN English/i)
    expect(window.location.pathname).toBe('/en/painting-estimate/')
    expect(screen.getByRole('heading', { level: 1, name: /Painting estimate/i })).toBeTruthy()
  })

  it('renders privacy/terms and footer links to guides and legal pages', () => {
    window.history.replaceState(null, '', '/es/privacy/')
    render(<MarketingSite />)
    expect(screen.getByRole('heading', { level: 1, name: /Política de privacidad/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Términos del servicio/i }).getAttribute('href')).toBe('/es/terms/')
    expect(screen.getByRole('link', { name: /Plantilla de presupuesto/i }).getAttribute('href')).toBe('/es/plantilla-de-presupuesto/')
  })

  it('home links the four guides in the current language', () => {
    window.history.replaceState(null, '', '/fr/')
    render(<MarketingSite />)
    expect(screen.getByRole('heading', { name: /Guides gratuits/i })).toBeTruthy()
    expect(screen.getAllByRole('link', { name: /Lire le guide/i })).toHaveLength(4)
  })
})
