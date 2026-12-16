import { describe, expect, it } from 'vitest'
import { generateProposalToken, hashProposalToken } from './proposalLinks'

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
