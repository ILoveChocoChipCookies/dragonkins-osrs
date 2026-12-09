// The local data source, for testing: documents live in this browser's localStorage, starting from a
// snapshot (localSeed.json, taken 5 December 2026). Every visitor counts as an admin. To start again
// from the snapshot, remove the "dragonkins-local-db-v2" key in the browser (or clear site data).
import { createLocalGames } from './localGames.js'
import { cloneJson, createDocCache, mergeInto } from './store.js'

export const LOCAL_STORE_KEY = 'dragonkins-local-db-v2'

export function createLocalStore({
  seed = {},
  storage = globalThis.localStorage,
  key = LOCAL_STORE_KEY,
  events = globalThis,
} = {}) {
  const cache = createDocCache()

  function load() {
    let saved = null
    try {
      saved = JSON.parse(storage.getItem(key))
    } catch {
      // A broken copy: start again from the snapshot.
    }
    cache.replaceAll(saved && typeof saved === 'object' ? saved : seed)
  }
  function save() {
    try {
      storage.setItem(key, JSON.stringify(cache.toObject()))
    } catch {
      // Storage full or blocked: changes last until the page closes.
    }
  }

  load()
  cache.setStatus('ready')
  const games = createLocalGames({
    get: cache.get,
    put: (path, data) => {
      cache.put(path, data)
      save()
    },
  })
  // Another tab changed the local copy.
  events?.addEventListener?.('storage', (e) => {
    if (e.key === key) load()
  })

  return {
    get status() {
      return cache.status
    },
    get: cache.get,
    list: cache.list,
    subscribe: cache.subscribe,
    local: true,
    async set(path, data) {
      cache.put(path, data)
      save()
    },
    async update(path, patch) {
      const current = cache.get(path)
      if (current === undefined) throw { code: 'invalid_argument', message: 'missing' }
      cache.put(path, mergeInto(cloneJson(current), cloneJson(patch)))
      save()
    },
    async remove(path) {
      cache.put(path, undefined)
      save()
    },
    /** Runs a game function (see localGames.js, and supabase/*.sql for the live ones). */
    async rpc(name, args) {
      const fn = games[name]
      if (!fn) throw { code: 'game', reason: 'unknown', message: `No game function ${name}.` }
      return cloneJson(fn(args))
    },
    /** Everyone is an admin on the local copy. */
    isAdmin: async () => true,
    /** Goes back to the snapshot. */
    reset() {
      try {
        storage.removeItem(key)
      } catch {
        // Nothing saved to remove.
      }
      load()
    },
  }
}
