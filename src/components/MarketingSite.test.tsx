import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MarketingSite } from './MarketingSite'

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
    for (const cta of ctas) expect(cta.getAttribute('href')).toBe('https://app.crushthequote.com/login')
    expect(screen.getAllByRole('link', { name: /Log in/i })[0].getAttribute('href'))
      .toBe('https://app.crushthequote.com/login?mode=signin')
    const language = screen.getByLabelText(/Language/i) as HTMLSelectElement
    expect(Array.from(language.options).map((option) => option.text)).toEqual([
      'English', 'Português (BR)', 'Español', 'Français',
    ])
  })

  it('toggles monthly/annual pricing without converting currency', () => {
    render(<MarketingSite />)
    fireEvent.click(screen.getByRole('button', { name: 'Annual' }))
    expect(screen.getByText('US$149')).toBeTruthy()
    expect(screen.queryByText('US$14.99')).toBeNull()
  })

  it('translates the whole page when switching language', () => {
    render(<MarketingSite />)
    fireEvent.change(screen.getByLabelText(/Language/i), { target: { value: 'pt-BR' } })
    expect(screen.getByRole('heading', { level: 1, name: /Feche mais propostas/i })).toBeTruthy()
    expect(screen.getAllByRole('link', { name: /Criar meu primeiro orçamento/i }).length).toBeGreaterThan(1)
    expect(document.title).toMatch(/Software de orçamentos para prestadores/i)
    expect(window.location.pathname).toBe('/pt-br/')
    fireEvent.change(screen.getByLabelText(/Idioma/i), { target: { value: 'fr-FR' } })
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
    expect(screen.getByRole('heading', { level: 1, name: /Preço simples/i })).toBeTruthy()
    expect(screen.getByRole('table', { name: /Compare todos os planos/i })).toBeTruthy()
    expect(screen.getByText('Lista de resgate e pontuação de calor')).toBeTruthy()
    expect(screen.getByText(/Impostos podem variar/i)).toBeTruthy()
    expect(document.title).toMatch(/Preços do software de orçamentos/i)
    fireEvent.change(screen.getByLabelText(/Idioma/i), { target: { value: 'fr-FR' } })
    expect(window.location.pathname).toBe('/fr/prices/')
    expect(screen.getByRole('heading', { level: 1, name: /Un prix simple/i })).toBeTruthy()
    expect(document.title).toMatch(/Tarifs du logiciel de devis/i)
  })

  it('detects fr-CA browsers as the single Français', () => {
    Object.defineProperty(window.navigator, 'language', { value: 'fr-CA', configurable: true })
    Object.defineProperty(window.navigator, 'languages', { value: ['fr-CA'], configurable: true })
    render(<MarketingSite />)
    expect((screen.getByLabelText(/Langue/i) as HTMLSelectElement).value).toBe('fr-FR')
    expect(screen.getByRole('heading', { level: 1, name: /Signez plus de devis/i })).toBeTruthy()
  })
})
