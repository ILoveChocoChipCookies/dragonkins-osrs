// Random picks. Functions that roll dice or shuffle take `randomInt` as a parameter, so tests can
// pass fixed numbers; the default uses the browser's crypto.

/** A whole number from 0 to n - 1. */
export function secureRandomInt(n) {
  try {
    const value = new Uint32Array(1)
    crypto.getRandomValues(value)
    return value[0] % n
  } catch {
    return Math.floor(Math.random() * n)
  }
}

/** A shuffled copy of `list` (Fisher–Yates). */
export function shuffled(list, randomInt = secureRandomInt) {
  const out = list.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
