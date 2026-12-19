import { describe, expect, it } from 'vitest'
import { generateProposalToken, hashProposalToken, isProposalExpired } from './proposalLinks'

describe('proposal link tokens', () => {
  it('generates URL-safe tokens with enough entropy and no repeats', () => {
    const tokens = new Set(Array.from({ length: 50 }, () => generateProposalToken()))
    expect(tokens.size).toBe(50)
    for (const token of tokens) {
      expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/)
      expect(token).not.toContain('+')
      expect(token).not.toContain('/')
      expect(token).not.toContain('=')
    }
  })

  it('hashes to the SHA-256 hex the SQL digest() lookup expects', async () => {
    // Known vector: SHA-256("abc") — the same value Postgres
    // encode(digest('abc','sha256'),'hex') produces.
    await expect(hashProposalToken('abc')).resolves.toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
    const a = await hashProposalToken(generateProposalToken())
    const b = await hashProposalToken(generateProposalToken())
    expect(a).toMatch(/^[0-9a-f]{64}$/)
    expect(a).not.toBe(b)
  })
})

describe('proposal expiry', () => {
  const now = new Date('2026-12-19T12:00:00')

  it('is approvable through the end of the validity date', () => {
    expect(isProposalExpired('2026-12-19', now)).toBe(false)
    expect(isProposalExpired('2026-12-20', now)).toBe(false)
    expect(isProposalExpired('2026-12-18', now)).toBe(true)
  })

  it('handles timestamps, missing and invalid dates', () => {
    expect(isProposalExpired('2026-12-19T11:59:59.000Z', new Date('2026-12-19T12:00:00.000Z'))).toBe(true)
    expect(isProposalExpired(undefined, now)).toBe(false)
    expect(isProposalExpired(null, now)).toBe(false)
    expect(isProposalExpired('not-a-date', now)).toBe(false)
  })
})
