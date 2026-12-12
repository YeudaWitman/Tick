import { describe, expect, it } from 'vitest'
import { INVITE_CODE_LENGTH, generateInviteCode, inviteLink, parseInviteInput } from './invite'

describe('generateInviteCode', () => {
  it('has the expected length and only safe characters', () => {
    const code = generateInviteCode()
    expect(code).toHaveLength(INVITE_CODE_LENGTH)
    expect(code).toMatch(/^[a-z2-9]+$/)
    expect(code).not.toMatch(/[ilo01]/)
  })

  it('maps random bytes onto the alphabet deterministically', () => {
    const zeros = generateInviteCode((n) => new Uint8Array(n))
    expect(zeros).toBe('a'.repeat(INVITE_CODE_LENGTH))
  })

  it('does not repeat across calls', () => {
    const codes = new Set(Array.from({ length: 50 }, () => generateInviteCode()))
    expect(codes.size).toBe(50)
  })
})

describe('invite links', () => {
  it('builds a link that parses back to the same code', () => {
    const code = generateInviteCode()
    expect(parseInviteInput(inviteLink(code, 'https://app.example/'))).toBe(code)
  })

  it('accepts a bare code and ignores surrounding whitespace', () => {
    expect(parseInviteInput('  abcdefgh23456789abcdefgh  ')).toBe('abcdefgh23456789abcdefgh')
  })

  it('rejects empty or malformed input', () => {
    expect(parseInviteInput('')).toBeNull()
    expect(parseInviteInput('short')).toBeNull()
    expect(parseInviteInput('has spaces in the middle of it here')).toBeNull()
    expect(parseInviteInput('https://app.example/#/settings')).toBeNull()
  })
})
