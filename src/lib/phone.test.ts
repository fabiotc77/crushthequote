import { describe, expect, it } from 'vitest'
import { PHONE_COUNTRIES, defaultPhoneCountry, formatNationalPhone, splitInternationalPhone, toE164 } from './phone'

describe('phone countries', () => {
  it('builds E.164 and preserves national number across countries', () => {
    expect(toE164('BR', '(11) 95331-1111')).toBe('+5511953311111')
    expect(toE164('AU', '0412 345 678')).toBe('+61412345678')
    expect(toE164('GB', '07123 456789')).toBe('+447123456789')
  })
  it('detects pasted dial codes, keeping US/CA choice for +1', () => {
    expect(splitInternationalPhone('+55 11 95331-1111', 'US')).toEqual({ country: 'BR', nationalNumber: '11953311111' })
    expect(splitInternationalPhone('+1 416 555 0148', 'CA').country).toBe('CA')
    expect(splitInternationalPhone('+44 7123 456789', 'US').country).toBe('GB')
  })
  it('formats national numbers and exposes a full placeholder per country', () => {
    expect(formatNationalPhone('BR', '11990095555')).toBe('(11) 99009-5555')
    expect(formatNationalPhone('US', '5125550148')).toBe('(512) 555-0148')
    expect(formatNationalPhone('ES', '612345678')).toBe('612 34 56 78')
    expect(formatNationalPhone('FR', '0612345678')).toBe('06 12 34 56 78')
    expect(formatNationalPhone('CA', '4165550148')).toBe('(416) 555-0148')
    expect(formatNationalPhone('AU', '0412345678')).toBe('0412 345 678')
    expect(formatNationalPhone('GB', '07123456789')).toBe('07123 456789')
    expect(PHONE_COUNTRIES.map((country) => country.placeholder)).toEqual([
      '(512) 555-0148', '(11) 99009-5555', '612 34 56 78', '06 12 34 56 78',
      '(416) 555-0148', '0412 345 678', '07123 456789',
    ])
  })
  it('defaults by locale and region', () => {
    expect(defaultPhoneCountry('pt-BR')).toBe('BR')
    expect(defaultPhoneCountry('fr-FR', 'CA')).toBe('CA')
    expect(defaultPhoneCountry('en-US', 'AU')).toBe('AU')
  })
})
