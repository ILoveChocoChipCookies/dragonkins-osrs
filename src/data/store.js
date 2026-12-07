// The shared document cache both data sources build on. Documents are JSON values named by a path
// ("board/config", "marks/2-17"); a collection is every document one level below a name ("marks").
//
// A store (see localStore.js and supabaseStore.js) has:
//   status                      "loading", "ready" or "error"
//   get(path)                   the document, or undefined. Treat it as read-only
//   list(collection)            [{ id, path, data }] sorted by path. Same array until something changes
//   subscribe(listener)         calls listener() after any change; returns an unsubscribe function
//   set(path, data)             replaces a document
//   update(path, patch)         merges patch into an existing document (nested objects too)
//   remove(path)                deletes a document
// Writes show at once, then are saved; a failed save is undone and throws { code, message }.

/** A deep copy of JSON data (undefined stays undefined). */
export const cloneJson = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)))

/** Merges `patch` into `target` like Firestore's update: nested objects merge, the rest replaces. */
export function mergeInto(target, patch) {
  for (const key in patch) {
    const value = patch[key]
    const current = target[key]
    const bothObjects =
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      current &&
      typeof current === 'object' &&
      !Array.isArray(current)
    if (bothObjects) mergeInto(current, value)
    else target[key] = value
  }
  return target
}

const inCollection = (path, collection) =>
  path.startsWith(collection + '/') && !path.slice(collection.length + 1).includes('/')

/** The cache: documents in memory, change listeners and collection lists. */
export function createDocCache() {
  let docs = new Map()
  const listeners = new Set()
  const lists = new Map()
  let status = 'loading'

  function changed() {
    lists.clear()
    for (const listener of listeners) {
      try {
        listener()
      } catch (error) {
        console.error(error)
      }
    }
  }

  return {
    get status() {
      return status
    },
    setStatus(next) {
      if (next === status) return
      status = next
      changed()
    },
    get: (path) => docs.get(path),
    list(collection) {
      if (!lists.has(collection)) {
        const items = [...docs.keys()]
          .filter((path) => inCollection(path, collection))
          .sort()
          .map((path) => ({ id: path.split('/').pop(), path, data: docs.get(path) }))
        lists.set(collection, items)
      }
      return lists.get(collection)
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    /** Stores a copy of `data`, or deletes the document when it is undefined. */
    put(path, data) {
      if (data === undefined) docs.delete(path)
      else docs.set(path, cloneJson(data))
      changed()
    },
    /** Replaces every document, from an object of { path: data }. */
    replaceAll(byPath) {
      docs = new Map(Object.entries(byPath).map(([path, data]) => [path, cloneJson(data)]))
      changed()
    },
    /** Every document as { path: data }. */
    toObject: () => Object.fromEntries(docs),
  }
}
