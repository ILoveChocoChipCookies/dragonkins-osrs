import { describe, expect, it, vi } from 'vitest'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { createDocCache, mergeInto } from './store.js'
import { LOCAL_STORE_KEY, createLocalStore } from './localStore.js'
import { createSupabaseStore } from './supabaseStore.js'
import { StoreContext, useCollection, useDoc } from './hooks.js'

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial))
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  }
}

describe('document cache', () => {
  it('lists a collection one level deep, sorted, and keeps the same list until a change', () => {
    const cache = createDocCache()
    cache.replaceAll({
      'marks/2-1': { a: 1 },
      'marks/0-5': {},
      'marks/x/y': {},
      'board/config': {},
    })
    const list = cache.list('marks')
    expect(list.map((d) => d.id)).toEqual(['0-5', '2-1'])
    expect(cache.list('marks')).toBe(list)
    cache.put('marks/1-1', {})
    expect(cache.list('marks')).not.toBe(list)
    expect(cache.list('marks')).toHaveLength(3)
  })

  it('stores copies, so changing the original later does nothing', () => {
    const cache = createDocCache()
    const data = { list: [1] }
    cache.put('board/x', data)
    data.list.push(2)
    expect(cache.get('board/x')).toEqual({ list: [1] })
  })

  it('tells listeners about changes, and stops after unsubscribing', () => {
    const cache = createDocCache()
    const listener = vi.fn()
    const stop = cache.subscribe(listener)
    cache.put('a/b', 1)
    stop()
    cache.put('a/b', 2)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('merges nested objects on update, and replaces arrays', () => {
    const doc = { a: { b: 1, c: 2 }, list: [1, 2] }
    expect(mergeInto(doc, { a: { c: 3 }, list: [9] })).toEqual({ a: { b: 1, c: 3 }, list: [9] })
  })
})

describe('local store', () => {
  it('starts from the snapshot and saves changes to storage', async () => {
    const storage = memoryStorage()
    const store = createLocalStore({ seed: { 'board/x': { n: 1 } }, storage, events: null })
    expect(store.status).toBe('ready')
    expect(store.get('board/x')).toEqual({ n: 1 })
    await store.update('board/x', { m: 2 })
    expect(JSON.parse(storage.getItem(LOCAL_STORE_KEY))).toEqual({ 'board/x': { n: 1, m: 2 } })
    await store.remove('board/x')
    expect(store.get('board/x')).toBeUndefined()
    await expect(store.update('board/x', {})).rejects.toMatchObject({ code: 'invalid_argument' })
  })

  it('reads what was saved before, and goes back to the snapshot on reset', () => {
    const storage = memoryStorage({ [LOCAL_STORE_KEY]: JSON.stringify({ 'board/y': 5 }) })
    const store = createLocalStore({ seed: { 'board/x': 1 }, storage, events: null })
    expect(store.get('board/y')).toBe(5)
    store.reset()
    expect(store.get('board/y')).toBeUndefined()
    expect(store.get('board/x')).toBe(1)
  })

  it('picks up changes made in another tab', () => {
    const storage = memoryStorage()
    const events = new EventTarget()
    const store = createLocalStore({ seed: {}, storage, events })
    storage.setItem(LOCAL_STORE_KEY, JSON.stringify({ 'board/z': true }))
    events.dispatchEvent(Object.assign(new Event('storage'), { key: LOCAL_STORE_KEY }))
    expect(store.get('board/z')).toBe(true)
  })
})

/**
 * A stand-in for the parts of the Supabase client the store uses. `failWrites` makes writes fail
 * with an error; `blockDeletes` makes deletes do nothing without an error, as access rules do.
 */
function fakeSupabase(rows, { failWrites = false, blockDeletes = false } = {}) {
  const table = new Map(rows.map((r) => [r.path, r.data]))
  let onChange = null
  const reply = (data, error = null) => Promise.resolve({ data, error })
  const client = {
    pagesRead: 0,
    from: () => ({
      select: () => ({
        order: () => ({
          range(from, to) {
            client.pagesRead++
            const all = [...table].sort().map(([path, data]) => ({ path, data }))
            return reply(all.slice(from, to + 1))
          },
        }),
        eq: (_, path) => ({
          maybeSingle: () => reply(table.has(path) ? { data: table.get(path) } : null),
        }),
      }),
      upsert: (row) =>
        failWrites
          ? reply(null, { message: 'denied' })
          : (table.set(row.path, row.data), reply(null)),
      delete: () => ({
        eq: (_, path) => ({
          select() {
            if (failWrites) return reply(null, { message: 'denied' })
            if (blockDeletes || !table.has(path)) return reply([])
            table.delete(path)
            return reply([{ path }])
          },
        }),
      }),
    }),
    channel: () => ({
      on(_, __, callback) {
        onChange = callback
        return this
      },
      subscribe() {
        return this
      },
    }),
    auth: { getSession: () => reply({ session: { user: {} } }) },
    rpc: () => reply(true),
    /** Sends a realtime change, as if another visitor made it. */
    push: (change) => onChange(change),
  }
  return client
}

describe('Supabase store', () => {
  it('loads every document, a page at a time', async () => {
    const rows = Array.from({ length: 2500 }, (_, i) => ({ path: `marks/${i}`, data: { i } }))
    const client = fakeSupabase(rows)
    const store = createSupabaseStore(client, { document: null })
    expect(store.status).toBe('loading')
    await store.loaded
    expect(store.status).toBe('ready')
    expect(client.pagesRead).toBe(3)
    expect(store.list('marks')).toHaveLength(2500)
  })

  it('applies changes from other visitors', async () => {
    const client = fakeSupabase([{ path: 'board/a', data: 1 }])
    const store = createSupabaseStore(client, { document: null })
    await store.loaded
    client.push({ eventType: 'UPDATE', new: { path: 'board/a', data: 2 } })
    expect(store.get('board/a')).toBe(2)
    client.push({ eventType: 'DELETE', old: { path: 'board/a' } })
    expect(store.get('board/a')).toBeUndefined()
  })

  it('shows a write at once and saves it', async () => {
    const client = fakeSupabase([])
    const store = createSupabaseStore(client, { document: null })
    await store.loaded
    const saving = store.set('marks/0-1', { at: 5 })
    expect(store.get('marks/0-1')).toEqual({ at: 5 })
    await saving
    expect(store.get('marks/0-1')).toEqual({ at: 5 })
  })

  it('undoes a write the database refuses', async () => {
    const client = fakeSupabase([{ path: 'board/a', data: { n: 1 } }], { failWrites: true })
    const store = createSupabaseStore(client, { document: null })
    await store.loaded
    await expect(store.update('board/a', { n: 2 })).rejects.toMatchObject({
      code: 'permission_denied',
    })
    expect(store.get('board/a')).toEqual({ n: 1 })
    await expect(store.remove('board/a')).rejects.toMatchObject({ code: 'permission_denied' })
    expect(store.get('board/a')).toEqual({ n: 1 })
  })

  it('deletes a document', async () => {
    const client = fakeSupabase([{ path: 'marks/0-1', data: { at: 5 } }])
    const store = createSupabaseStore(client, { document: null })
    await store.loaded
    await store.remove('marks/0-1')
    expect(store.get('marks/0-1')).toBeUndefined()
    await store.remove('marks/0-1')
  })

  it('puts back a delete the access rules refuse without an error', async () => {
    const client = fakeSupabase([{ path: 'marks/0-1', data: { at: 5 } }], { blockDeletes: true })
    const store = createSupabaseStore(client, { document: null })
    await store.loaded
    await expect(store.remove('marks/0-1')).rejects.toMatchObject({ code: 'permission_denied' })
    expect(store.get('marks/0-1')).toEqual({ at: 5 })
  })

  it('asks the database whether the visitor is an admin', async () => {
    const store = createSupabaseStore(fakeSupabase([]), { document: null })
    expect(await store.isAdmin()).toBe(true)
  })
})

describe('hooks', () => {
  it('give components cleaned documents and collections', () => {
    const store = createLocalStore({
      seed: { 'board/a': { n: 2 }, 'marks/0-1': {}, 'marks/1-1': {} },
      storage: memoryStorage(),
      events: null,
    })
    function Show() {
      const doc = useDoc('board/a', (d) => d.n * 10)
      const marks = useCollection('marks')
      return `${doc} ${marks.map((m) => m.id).join(',')}`
    }
    const html = renderToString(
      createElement(StoreContext.Provider, { value: store }, createElement(Show)),
    )
    expect(html).toBe('20 0-1,1-1')
  })
})
