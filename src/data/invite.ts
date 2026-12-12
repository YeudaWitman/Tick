// Pure helpers for invite codes and links.

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789' // no look-alike characters (i, l, o, 0, 1)
export const INVITE_CODE_LENGTH = 24
export const INVITE_VALID_DAYS = 7

/** Random, unguessable invite code. The code is the only secret protecting an invite. */
export function generateInviteCode(random: (n: number) => Uint8Array = defaultRandom): string {
  const bytes = random(INVITE_CODE_LENGTH)
  let code = ''
  for (let i = 0; i < INVITE_CODE_LENGTH; i++) code += ALPHABET[bytes[i] % ALPHABET.length]
  return code
}

function defaultRandom(n: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(n))
}

export const inviteLink = (code: string, base: string): string => `${base}#/join/${encodeURIComponent(code)}`

/** Accepts either a full invite link or a bare code and returns the code, or null. */
export function parseInviteInput(input: string): string | null {
  const text = input.trim()
  if (!text) return null
  const fromLink = text.match(/#\/join\/([^/?#\s]+)/)
  let code: string
  try {
    code = decodeURIComponent(fromLink ? fromLink[1] : text)
  } catch {
    return null // malformed percent-escape
  }
  return /^[A-Za-z0-9_-]{8,128}$/.test(code) ? code : null
}
