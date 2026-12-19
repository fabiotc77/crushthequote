import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { I18nProvider } from '../lib/i18n'
import { AuthView } from './AuthView'

const authMocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  resend: vi.fn(),
  resetPasswordForEmail: vi.fn(),
}))

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: authMocks,
    functions: { invoke: vi.fn() },
    from: vi.fn(),
  },
}))

describe('AuthView', () => {
  afterEach(() => cleanup())

  beforeEach(() => {
    window.localStorage.clear()
    window.history.replaceState({}, '', '/login')
    authMocks.getSession.mockResolvedValue({ data: { session: null } })
    authMocks.signUp.mockResolvedValue({ data: { user: { id: 'user-1' }, session: null }, error: null })
    authMocks.resend.mockResolvedValue({ data: {}, error: null })
  })

  it('validates password confirmation and waits 60 seconds before resend', async () => {
    const { container } = render(
      <I18nProvider locale="en-US">
        <AuthView />
      </I18nProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: /Don't have an account/i }))
    fireEvent.change(screen.getByLabelText(/^Email$/i), { target: { value: 'owner@example.com' } })
    fireEvent.change(container.querySelectorAll('input[autocomplete="new-password"]')[0], { target: { value: 'long-password' } })
    fireEvent.click(screen.getByLabelText(/I agree/i))
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }))
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }))
    fireEvent.change(screen.getByLabelText(/Confirm password/i), { target: { value: 'different-password' } })

    expect(screen.getByText(/Passwords do not match/i)).toBeTruthy()
    expect((screen.getByRole('button', { name: /Create account/i }) as HTMLButtonElement).disabled).toBe(true)

    fireEvent.change(screen.getByLabelText(/Confirm password/i), { target: { value: 'long-password' } })
    fireEvent.click(screen.getByRole('button', { name: /Create account/i }))

    await waitFor(() => expect(authMocks.signUp).toHaveBeenCalled())
    expect(authMocks.signUp.mock.calls[0][0].options.emailRedirectTo).toContain('/login')
    const resendButton = await screen.findByRole('button', { name: /Resend in 60s/i }) as HTMLButtonElement
    expect(resendButton.disabled).toBe(true)
    expect(authMocks.resend).not.toHaveBeenCalled()
  })
})
