export type PhoneCountryCode = 'US' | 'BR' | 'ES' | 'FR' | 'CA' | 'AU' | 'GB'

export interface PhoneCountry {
  code: PhoneCountryCode
  dialCode: string
  flag: string
  nameKey: string
}

export const PHONE_COUNTRIES: PhoneCountry[] = [
  { code: 'US', dialCode: '1', flag: '🇺🇸', nameKey: 'United States' },
  { code: 'BR', dialCode: '55', flag: '🇧🇷', nameKey: 'Brazil' },
  { code: 'ES', dialCode: '34', flag: '🇪🇸', nameKey: 'Spain' },
  { code: 'FR', dialCode: '33', flag: '🇫🇷', nameKey: 'France' },
  { code: 'CA', dialCode: '1', flag: '🇨🇦', nameKey: 'Canada' },
  { code: 'AU', dialCode: '61', flag: '🇦🇺', nameKey: 'Australia' },
  { code: 'GB', dialCode: '44', flag: '🇬🇧', nameKey: 'United Kingdom' },
]

export function phoneCountry(code?: string | null): PhoneCountry {
  return PHONE_COUNTRIES.find((country) => country.code === code) ?? PHONE_COUNTRIES[0]
}

export function defaultPhoneCountry(locale?: string, region?: string | null): PhoneCountryCode {
  if (region && PHONE_COUNTRIES.some((country) => country.code === region)) {
    return region as PhoneCountryCode
  }
  const normalized = (locale ?? '').toLowerCase()
  if (normalized.startsWith('pt')) return 'BR'
  if (normalized.startsWith('es')) return 'ES'
  if (normalized.startsWith('fr')) return normalized.includes('-ca') ? 'CA' : 'FR'
  if (normalized.includes('-ca')) return 'CA'
  if (normalized.includes('-au')) return 'AU'
  if (normalized.includes('-gb')) return 'GB'
  return 'US'
}

export function splitInternationalPhone(
  value: string,
  fallback: PhoneCountryCode,
): { country: PhoneCountryCode; nationalNumber: string } {
  const trimmed = value.trim()
  const digits = trimmed.replace(/\D/g, '')
  if (!trimmed.startsWith('+')) {
    return { country: fallback, nationalNumber: trimmed }
  }
  // Longest dial code first so +55/+61/+44 win over any shorter prefix.
  const matches = [...PHONE_COUNTRIES]
    .sort((a, b) => b.dialCode.length - a.dialCode.length)
    .filter((country) => digits.startsWith(country.dialCode))
  if (!matches.length) return { country: fallback, nationalNumber: trimmed }
  // +1 is shared by US and Canada; keep the current/fallback choice.
  const match = matches.find((country) => country.code === fallback) ?? matches[0]
  return {
    country: match.code,
    nationalNumber: digits.slice(match.dialCode.length),
  }
}

export function toE164(countryCode: PhoneCountryCode, nationalNumber: string): string {
  const digits = nationalNumber.replace(/\D/g, '').replace(/^0+/, '')
  if (!digits) return ''
  return `+${phoneCountry(countryCode).dialCode}${digits}`
}
