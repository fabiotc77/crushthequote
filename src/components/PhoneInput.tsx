import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { useI18n } from '../lib/i18n'
import {
  PHONE_COUNTRIES,
  defaultPhoneCountry,
  formatNationalPhone,
  phoneCountry,
  splitInternationalPhone,
  toE164,
  type PhoneCountryCode,
} from '../lib/phone'
import { CountryFlag } from './CountryFlag'

export function PhoneInput({
  value,
  onChange,
  defaultCountry,
  placeholder,
  autoComplete = 'tel-national',
  ariaLabel,
}: {
  value: string
  onChange: (value: string) => void
  defaultCountry?: PhoneCountryCode
  placeholder?: string
  autoComplete?: string
  ariaLabel?: string
}) {
  const { locale, t } = useI18n()
  const initialCountry = defaultCountry ?? defaultPhoneCountry(locale)
  const [country, setCountry] = useState<PhoneCountryCode>(() =>
    splitInternationalPhone(value, initialCountry).country,
  )
  const [nationalNumber, setNationalNumber] = useState(() => {
    const split = splitInternationalPhone(value, initialCountry)
    return formatNationalPhone(split.country, split.nationalNumber)
  })
  const [open, setOpen] = useState(false)
  const [highlighted, setHighlighted] = useState(0)
  const lastEmitted = useRef(value)
  const rootRef = useRef<HTMLSpanElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])
  const listboxId = useId()

  // Sync when the parent loads a different stored number (e.g. another quote).
  useEffect(() => {
    if (value === lastEmitted.current) return
    const split = splitInternationalPhone(value, country)
    setCountry(split.country)
    setNationalNumber(formatNationalPhone(split.country, split.nationalNumber))
    lastEmitted.current = value
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const emit = (nextCountry: PhoneCountryCode, nextNational: string) => {
    const e164 = toE164(nextCountry, nextNational)
    lastEmitted.current = e164
    onChange(e164)
  }

  const selected = phoneCountry(country)
  const selectedIndex = PHONE_COUNTRIES.findIndex((option) => option.code === country)

  const openMenu = (index = selectedIndex) => {
    setHighlighted(index)
    setOpen(true)
    window.requestAnimationFrame(() => optionRefs.current[index]?.focus())
  }

  const choose = (next: PhoneCountryCode) => {
    const formatted = formatNationalPhone(next, nationalNumber)
    setCountry(next)
    setNationalNumber(formatted)
    setOpen(false)
    emit(next, formatted)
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
      const next = Math.min(PHONE_COUNTRIES.length - 1, index + 1)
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
      const next = PHONE_COUNTRIES.length - 1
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
    <span className="phone-input" ref={rootRef}>
      <span className="phone-country">
        <button
          ref={buttonRef}
          type="button"
          className="phone-country-button"
          aria-label={`${t('Country code')}: ${selected.code} +${selected.dialCode}`}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          onClick={() => (open ? setOpen(false) : openMenu())}
          onKeyDown={onButtonKeyDown}
        >
          <CountryFlag code={selected.code} />
          <span className="phone-country-code">{selected.code}</span>
          <span className="phone-dial">+{selected.dialCode}</span>
          <ChevronDown size={14} aria-hidden="true" />
        </button>
        {open ? (
          <span className="phone-country-menu" id={listboxId} role="listbox" aria-label={t('Country code')}>
            {PHONE_COUNTRIES.map((option, index) => (
              <button
                key={option.code}
                ref={(node) => { optionRefs.current[index] = node }}
                type="button"
                role="option"
                aria-selected={option.code === country}
                aria-label={`${option.code} ${t(option.nameKey)} +${option.dialCode}`}
                className={`phone-country-option${index === highlighted ? ' is-highlighted' : ''}`}
                onMouseEnter={() => setHighlighted(index)}
                onClick={() => choose(option.code)}
                onKeyDown={(event) => onOptionKeyDown(event, index)}
              >
                <CountryFlag code={option.code} />
                <span className="phone-country-code">{option.code}</span>
                <span className="phone-country-name">{t(option.nameKey)}</span>
                <span className="phone-country-dial">+{option.dialCode}</span>
                {option.code === country ? <Check size={15} aria-hidden="true" /> : <span className="phone-country-check" />}
              </button>
            ))}
          </span>
        ) : null}
      </span>
      <input
        type="tel"
        inputMode="tel"
        value={nationalNumber}
        aria-label={ariaLabel}
        autoComplete={autoComplete}
        placeholder={placeholder ?? selected.placeholder}
        onChange={(event) => {
          const raw = event.target.value
          if (raw.trim().startsWith('+')) {
            const split = splitInternationalPhone(raw, country)
            const formatted = formatNationalPhone(split.country, split.nationalNumber)
            setCountry(split.country)
            setNationalNumber(formatted)
            emit(split.country, formatted)
            return
          }
          const formatted = formatNationalPhone(country, raw)
          setNationalNumber(formatted)
          emit(country, formatted)
        }}
      />
    </span>
  )
}
