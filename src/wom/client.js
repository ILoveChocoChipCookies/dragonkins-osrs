// One Wise Old Man client for the whole app, so every page shares its 10-minute cache.
import { createWomClient } from '../lib/wom.js'

export const wom = createWomClient()

/** Search Wise Old Man groups by name, or look one up by id. */
export async function findGroups(query) {
  const list = /^\d+$/.test(query)
    ? [await wom.get(`/groups/${query}`, true)]
    : await wom.get(`/groups?name=${encodeURIComponent(query)}&limit=10`, true)
  return (Array.isArray(list) ? list : []).filter((x) => x && x.id)
}
