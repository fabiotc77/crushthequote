import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { I18nProvider } from '../lib/i18n'
import { PhoneInput } from './PhoneInput'

describe('PhoneInput', () => {
  afterEach(() => cleanup())

  it('shows an SVG flag with country code and DDI, and switches placeholder/format', () => {
    const onChange = vi.fn()
    const { container } = render(
      <I18nProvider locale="en-US">
        <PhoneInput value="" onChange={onChange} ariaLabel="Mobile phone" />
      </I18nProvider>,
    )

    const button = screen.getByRole('button', { name: /Country code: US \+1/i })
    expect(button.querySelector('svg.country-flag')).toBeTruthy()
    expect(button.textContent).toContain('US')
    expect(button.textContent).toContain('+1')
    expect((screen.getByLabelText('Mobile phone') as HTMLInputElement).placeholder).toBe('(512) 555-0148')
    expect(container.querySelector('select')).toBeNull()

    fireEvent.click(button)
    const brazil = screen.getByRole('option', { name: /BR Brazil \+55/i })
    expect(brazil.querySelector('svg.country-flag')).toBeTruthy()
    fireEvent.click(brazil)

    const input = screen.getByLabelText('Mobile phone') as HTMLInputElement
    expect(input.placeholder).toBe('(11) 99009-5555')
    fireEvent.change(input, { target: { value: '11990095555' } })
    expect(input.value).toBe('(11) 99009-5555')
    expect(onChange).toHaveBeenLastCalledWith('+5511990095555')
  })
})
