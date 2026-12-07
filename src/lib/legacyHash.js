/**
 * Older links to the site look like `#bingo`. React Router's HashRouter expects `#/bingo`.
 * Returns the route for an old-style hash (`"#bingo"` → `"/bingo"`), or null when the hash
 * is already a route, empty, or not a page name.
 * @param {string} hash  window.location.hash, including the leading '#'
 * @returns {string | null}
 */
export function legacyHashToRoute(hash) {
  const match = /^#([a-z]+)$/.exec(hash ?? '')
  if (!match) return null
  return match[1] === 'home' ? '/' : `/${match[1]}`
}
