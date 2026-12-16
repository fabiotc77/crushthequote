export type PhoneCountryCode = 'US' | 'BR' | 'ES' | 'FR' | 'CA' | 'AU' | 'GB'

export interface PhoneCountry {
  code: PhoneCountryCode
  dialCode: string
  placeholder: string
  maxNationalDigits: number
  nameKey: string
}

export const PHONE_COUNTRIES: PhoneCountry[] = [
  { code: 'US', dialCode: '1', nameKey: 'United States', placeholder: '(512) 555-0148', maxNationalDigits: 10 },
  { code: 'BR', dialCode: '55', nameKey: 'Brazil', placeholder: '(11) 99009-5555', maxNationalDigits: 11 },
  { code: 'ES', dialCode: '34', nameKey: 'Spain', placeholder: '612 34 56 78', maxNationalDigits: 9 },
  { code: 'FR', dialCode: '33', nameKey: 'France', placeholder: '06 12 34 56 78', maxNationalDigits: 10 },
  { code: 'CA', dialCode: '1', nameKey: 'Canada', placeholder: '(416) 555-0148', maxNationalDigits: 10 },
  { code: 'AU', dialCode: '61', nameKey: 'Australia', placeholder: '0412 345 678', maxNationalDigits: 10 },
  { code: 'GB', dialCode: '44', nameKey: 'United Kingdom', placeholder: '07123 456789', maxNationalDigits: 11 },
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


function groupDigits(digits: string, groups: number[]): string {
  const parts: string[] = []
  let offset = 0
  for (const size of groups) {
    if (offset >= digits.length) break
    parts.push(digits.slice(offset, offset + size))
    offset += size
  }
  if (offset < digits.length) parts.push(digits.slice(offset))
  return parts.join(' ')
}

/** Light national formatting while typing; the stored value stays E.164. */
export function formatNationalPhone(countryCode: PhoneCountryCode, value: string): string {
  const country = phoneCountry(countryCode)
  const digits = value.replace(/\D/g, '').slice(0, country.maxNationalDigits)
  if (!digits) return ''

  switch (countryCode) {
    case 'US':
    case 'CA': {
      if (digits.length <= 3) return `(${digits}`
      if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`
      return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
    }
    case 'BR': {
      if (digits.length <= 2) return `(${digits}`
      const area = digits.slice(0, 2)
      const rest = digits.slice(2)
      const splitAt = digits.length > 10 ? 5 : 4
      return rest.length <= splitAt
        ? `(${area}) ${rest}`
        : `(${area}) ${rest.slice(0, splitAt)}-${rest.slice(splitAt)}`
    }
    case 'ES':
      return groupDigits(digits, [3, 2, 2, 2])
    case 'FR':
      return groupDigits(digits, [2, 2, 2, 2, 2])
    case 'AU':
      return groupDigits(digits, [4, 3, 3])
    case 'GB':
      return groupDigits(digits, [5, 6])
  }
}
