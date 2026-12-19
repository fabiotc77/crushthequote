import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

function completeOnboarding() {
  fireEvent.click(screen.getByRole('button', { name: /Continue to plans/i }))
  expect(screen.getByText(/Choose your plan/i)).toBeTruthy()
  expect(screen.getByText(/15 free days on your chosen plan/i)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /Start free Business trial/i }))
}

describe('CrushTheQuote alpha', () => {
  afterEach(() => cleanup())

  beforeEach(() => {
    window.localStorage.clear()
    window.scrollTo = () => undefined
    Object.defineProperty(window.navigator, 'language', {
      value: 'en-US',
      configurable: true,
    })
    Object.defineProperty(window.navigator, 'languages', {
      value: ['en-US'],
      configurable: true,
    })
  })

  it('asks for language, country and currency on first access', () => {
    render(<App />)
    expect(screen.getByText(/A few quick questions/i)).toBeTruthy()
    expect(screen.getByLabelText(/Country/i)).toBeTruthy()
    expect(screen.getByLabelText(/Workspace currency/i)).toBeTruthy()
    const language = screen.getByLabelText(/Language/i) as HTMLSelectElement
    expect(language.tagName).toBe('SELECT')
    expect(Array.from(language.options).map((option) => option.text)).toEqual([
      'English',
      'Português (BR)',
      'Español',
      'Français',
    ])
    completeOnboarding()
    expect(screen.getByText(/Here are your results/i)).toBeTruthy()
  })

  it('renders the Today dashboard and opens the quote builder', () => {
    render(<App />)
    completeOnboarding()
    expect(screen.getByText(/Open quotes value/i)).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: /New quote/i })[0])
    expect(screen.getByText(/Who is this for/i)).toBeTruthy()
    expect(screen.getByText(/Live price/i)).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/Client name/i), {
      target: { value: 'Test Client' },
    })
    fireEvent.change(screen.getByLabelText(/Project title/i), {
      target: { value: 'Test project' },
    })
    const scrollTo = vi.fn()
    window.scrollTo = scrollTo
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }))
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' })
    expect(screen.getAllByText(/How many\?/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Cost per unit \(USD\)/i).length).toBeGreaterThan(0)
    expect(screen.getAllByLabelText(/Quantity/i)[0].tagName).toBe('SELECT')
    expect(screen.getByText(/10 hours ×/i)).toBeTruthy()
  })

  it('switches the full interface and demo content to Português (BR)', () => {
    render(<App />)
    fireEvent.change(screen.getByLabelText(/Language/i), { target: { value: 'pt-BR' } })
    fireEvent.change(screen.getByLabelText(/País/i), { target: { value: 'BR' } })
    expect((screen.getByLabelText(/Moeda do espaço de trabalho/i) as HTMLSelectElement).value).toBe('BRL')
    fireEvent.click(screen.getByRole('button', { name: /Continuar para os planos/i }))
    expect(screen.getByText(/15 dias grátis no plano escolhido/i)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Começar Business grátis/i }))
    expect(screen.getAllByText('Hoje').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Novo orçamento').length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Reforma de cozinha/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/R\$/i).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByText('Sarah Mitchell'))
    expect(screen.getByText(/Mensagem pronta para enviar/i)).toBeTruthy()
    expect(screen.getAllByText(/Olá, Sarah/i).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: /Proposta do cliente/i }))
    expect(screen.getByText(/O que faremos/i)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Aprovar proposta/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /WhatsApp/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /E-mail/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /SMS/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Baixar PDF/i })).toBeTruthy()
  })

  it('detects French (fr-CA) as the single Français, suggesting Canada/CAD', () => {
    Object.defineProperty(window.navigator, 'language', {
      value: 'fr-CA',
      configurable: true,
    })
    Object.defineProperty(window.navigator, 'languages', {
      value: ['fr-CA', 'en-CA'],
      configurable: true,
    })
    render(<App />)
    expect(screen.getByText(/Quelques questions rapides/i)).toBeTruthy()
    expect((screen.getByLabelText(/Langue/i) as HTMLSelectElement).value).toBe('fr-FR')
    expect((screen.getByLabelText(/Pays/i) as HTMLSelectElement).value).toBe('CA')
    expect(
      (screen.getByLabelText(/Devise de l’espace de travail/i) as HTMLSelectElement).value,
    ).toBe('CAD')
    fireEvent.change(screen.getByLabelText(/Langue/i), { target: { value: 'es-ES' } })
    expect(screen.getByText(/Algunas preguntas rápidas/i)).toBeTruthy()
    expect((screen.getByLabelText(/País/i) as HTMLSelectElement).value).toBe('ES')
  })

  it('can hide taxes from settings and quote creation', () => {
    render(<App />)
    completeOnboarding()
    fireEvent.click(screen.getAllByRole('button', { name: /Settings/i })[0])
    expect(screen.getByLabelText(/Default tax %/i)).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/Taxes in proposals/i), {
      target: { value: 'no' },
    })
    expect((screen.getByLabelText(/Default tax %/i) as HTMLSelectElement).disabled).toBe(true)
    expect(screen.getByLabelText(/Taxes in proposals/i)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Save settings/i }))
    fireEvent.click(screen.getAllByRole('button', { name: /New quote/i })[0])
    fireEvent.change(screen.getByLabelText(/Client name/i), {
      target: { value: 'No Tax Client' },
    })
    fireEvent.change(screen.getByLabelText(/Project title/i), {
      target: { value: 'No tax project' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }))
    fireEvent.change(screen.getAllByLabelText(/What is this cost/i)[0], {
      target: { value: 'Materials' },
    })
    fireEvent.change(screen.getAllByLabelText(/Cost per unit/i)[0], {
      target: { value: '100' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }))
    expect(screen.queryByLabelText(/Tax %/i)).toBeNull()
    expect(screen.queryByText(/^Tax$/i)).toBeNull()
  })

  it('shows closing tools and coach without a mobile language selector', () => {
    const { container } = render(<App />)
    completeOnboarding()
    expect(container.querySelector('.mobile-header select')).toBeNull()
    fireEvent.click(screen.getAllByRole('button', { name: /Tools/i })[0])
    expect(screen.getByText(/Closing Coach/i)).toBeTruthy()
    expect(screen.getByText(/Price book & templates/i)).toBeTruthy()
    expect(screen.getByText(/Scripts library/i)).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: /Today/i })[0])
    fireEvent.click(screen.getByText('Sarah Mitchell'))
    expect(screen.getByText(/Next best action/i)).toBeTruthy()
    expect(screen.getByText(/Three-choice close/i)).toBeTruthy()
  })

  it('shows dashboard charts, comparisons and goals', () => {
    render(<App />)
    completeOnboarding()
    expect(screen.getByText(/Quotes, revenue and goals/i)).toBeTruthy()
    expect(screen.getByText('Monthly goal')).toBeTruthy()
    expect(screen.getByText(/Annual goal/i)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /This week/i }))
    expect(screen.getAllByText(/vs previous period/i).length).toBe(3)
  })

  it('opens a customer proposal from the pipeline', () => {
    render(<App />)
    completeOnboarding()
    fireEvent.click(screen.getByText('Sarah Mitchell'))
    expect(screen.getByText(/Ready-to-send message/i)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Client proposal/i }))
    expect(screen.getByText(/Ready to move forward/i)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Approve proposal/i })).toBeTruthy()
  })
})
