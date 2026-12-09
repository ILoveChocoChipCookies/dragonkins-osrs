// Team and player passwords. Only a SHA-256 hash is stored, salted with the game's name, and a
// visitor who typed the right password keeps the hash in localStorage ("bingoUnlock2" and so on).
// These are honour-system locks: anyone can get round them from the browser console.

/** A stored password hash: 64 lower-case hex digits. */
export const PASSWORD_HASH = /^[0-9a-f]{64}$/

/** The games that have passwords, and the localStorage key prefix each one uses. */
export const PASSWORD_GAMES = {
  bingo: 'bingoUnlock',
  race: 'raceUnlock',
  says: 'saysUnlock',
  bil: 'bilUnlock',
}

export async function hashPassword(game, password) {
  if (!(game in PASSWORD_GAMES)) throw new Error(`Unknown game: ${game}`)
  const bytes = new TextEncoder().encode(`dragonkins-${game}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Whether this visitor may play as team or player `index`. With no password set, bingo teams and
 * race players are open, while Nella Says and Billionaire players are not (an admin must set one).
 */
export function isUnlocked(game, index, hash, storage = globalThis.localStorage) {
  if (!hash) return game === 'bingo' || game === 'race'
  try {
    return storage.getItem(PASSWORD_GAMES[game] + index) === hash
  } catch {
    return false
  }
}

/** The password hash this device remembers for team or player `index`, or "". */
export function unlockedHash(game, index, storage = globalThis.localStorage) {
  try {
    return storage.getItem(PASSWORD_GAMES[game] + index) || ''
  } catch {
    return ''
  }
}

/** Remembers on this device that the visitor knows the password. */
export function rememberUnlock(game, index, hash, storage = globalThis.localStorage) {
  try {
    storage.setItem(PASSWORD_GAMES[game] + index, hash)
  } catch {
    // Private browsing: the visitor will be asked again next time.
  }
}
