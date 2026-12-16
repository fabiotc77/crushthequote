import { describe, expect, it } from 'vitest'
import { defaultPhoneCountry, splitInternationalPhone, toE164 } from './phone'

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
  it('defaults by locale and region', () => {
    expect(defaultPhoneCountry('pt-BR')).toBe('BR')
    expect(defaultPhoneCountry('fr-FR', 'CA')).toBe('CA')
    expect(defaultPhoneCountry('en-US', 'AU')).toBe('AU')
  })
})
