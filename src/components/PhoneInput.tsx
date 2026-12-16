import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useI18n } from '../lib/i18n'
import {
  PHONE_COUNTRIES,
  defaultPhoneCountry,
  phoneCountry,
  splitInternationalPhone,
  toE164,
  type PhoneCountryCode,
} from '../lib/phone'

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
  const [nationalNumber, setNationalNumber] = useState(() =>
    splitInternationalPhone(value, initialCountry).nationalNumber,
  )
  const lastEmitted = useRef(value)

  // Sync when the parent loads a different stored number (e.g. another quote).
  useEffect(() => {
    if (value === lastEmitted.current) return
    const split = splitInternationalPhone(value, country)
    setCountry(split.country)
    setNationalNumber(split.nationalNumber)
    lastEmitted.current = value
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  const emit = (nextCountry: PhoneCountryCode, nextNational: string) => {
    const e164 = toE164(nextCountry, nextNational)
    lastEmitted.current = e164
    onChange(e164)
  }

  const selected = phoneCountry(country)

  return (
    <span className="phone-input">
      <span className="phone-country">
        <span className="phone-flag" aria-hidden="true">{selected.flag}</span>
        <span className="phone-dial" aria-hidden="true">+{selected.dialCode}</span>
        <ChevronDown size={14} aria-hidden="true" />
        <select
          aria-label={t('Country code')}
          value={country}
          onChange={(event) => {
            const next = event.target.value as PhoneCountryCode
            setCountry(next)
            emit(next, nationalNumber)
          }}
        >
          {PHONE_COUNTRIES.map((option) => (
            <option key={option.code} value={option.code}>
              {option.flag} {t(option.nameKey)} +{option.dialCode}
            </option>
          ))}
        </select>
      </span>
      <input
        type="tel"
        inputMode="tel"
        value={nationalNumber}
        aria-label={ariaLabel}
        autoComplete={autoComplete}
        placeholder={placeholder}
        onChange={(event) => {
          const raw = event.target.value
          if (raw.trim().startsWith('+')) {
            const split = splitInternationalPhone(raw, country)
            setCountry(split.country)
            setNationalNumber(split.nationalNumber)
            emit(split.country, split.nationalNumber)
            return
          }
          setNationalNumber(raw)
          emit(country, raw)
        }}
      />
    </span>
  )
}
