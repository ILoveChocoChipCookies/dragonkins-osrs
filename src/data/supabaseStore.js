// The live data source: Supabase (supabase.com). Every document is a row in the "docs" table
// (path, data, updated_at); realtime pushes other visitors' changes. Row-level security decides
// who can write (see docs/DATA-MODEL.md).
//
// The Supabase client is passed in, so this file doesn't need the supabase-js package:
//   createSupabaseStore(createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_OPTIONS))
import { cloneJson, createDocCache, mergeInto } from './store.js'

export const SUPABASE_URL = 'https://cdkcuiuodhhhmlidyamj.supabase.co'
/** The publishable key is meant to be public. Never put a secret or service_role key here. */
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_jUiUxtbgqlhuy0ShJcyEXw_NwI5WXBj'
export const SUPABASE_OPTIONS = {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
}

const PAGE = 1000

/** The address of a picture in the public "uploads" bucket. */
export const uploadUrl = (id) =>
  `${SUPABASE_URL}/storage/v1/object/public/uploads/${encodeURIComponent(id)}`

export function createSupabaseStore(client, { document = globalThis.document } = {}) {
  const cache = createDocCache()
  let ready = false

  async function loadAll() {
    let rows = []
    for (let from = 0; ; from += PAGE) {
      const reply = await client
        .from('docs')
        .select('path,data')
        .order('path')
        .range(from, from + PAGE - 1)
      if (reply.error) throw reply.error
      rows = rows.concat(reply.data || [])
      if (!reply.data || reply.data.length < PAGE) break
    }
    cache.replaceAll(Object.fromEntries(rows.map((row) => [row.path, row.data])))
    ready = true
    cache.setStatus('ready')
  }
  const loading = loadAll().catch((error) => {
    console.error("Dragonkins data didn't load", error)
    cache.setStatus('error')
  })
  const reload = () => loadAll().catch(() => {})

  // Changes made by other visitors.
  client
    .channel('docs-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, (change) => {
      const path = change.new?.path || change.old?.path
      if (!path) return
      cache.put(path, change.eventType === 'DELETE' ? undefined : change.new.data)
    })
    .subscribe((state) => {
      // After a reconnect, catch up on anything missed.
      if (state === 'SUBSCRIBED' && ready) reload()
    })
  document?.addEventListener?.('visibilitychange', () => {
    if (!document.hidden && ready) reload()
  })

  async function write(path, data) {
    const before = cache.get(path)
    cache.put(path, data)
    const reply = await client
      .from('docs')
      .upsert({ path, data, updated_at: new Date().toISOString() })
    if (reply.error) {
      cache.put(path, before)
      throw { code: 'permission_denied', message: reply.error.message }
    }
  }

  return {
    get status() {
      return cache.status
    },
    get: cache.get,
    list: cache.list,
    subscribe: cache.subscribe,
    local: false,
    /** Resolves once the first load has finished (or failed). */
    loaded: loading,
    set: (path, data) => write(path, cloneJson(data)),
    async update(path, patch) {
      await loading
      const current = cache.get(path)
      if (current === undefined) throw { code: 'invalid_argument', message: 'missing' }
      await write(path, mergeInto(cloneJson(current), cloneJson(patch)))
    },
    async remove(path) {
      const before = cache.get(path)
      cache.put(path, undefined)
      const reply = await client.from('docs').delete().eq('path', path).select('path')
      if (reply.error) {
        cache.put(path, before)
        throw { code: 'permission_denied', message: reply.error.message }
      }
      // Access rules that block a delete give no error: nothing is deleted. If the document is
      // still there, put it back on screen and report the refusal.
      if (before !== undefined && !reply.data?.length) {
        const still = await client.from('docs').select('data').eq('path', path).maybeSingle()
        if (still.data) {
          cache.put(path, still.data.data)
          throw { code: 'permission_denied', message: 'The delete was refused.' }
        }
      }
    },
    /**
     * Runs a game function in the database (supabase/*.sql). A refusal throws
     * { code: 'game', reason, message }, where message is written for the player.
     */
    async rpc(name, args) {
      const reply = await client.rpc(name, args)
      if (reply.error) {
        throw {
          code: 'game',
          reason: reply.error.message,
          message: reply.error.hint || "That didn't work. Check your connection and try again.",
        }
      }
      return reply.data
    },
    /** Signed in, and listed in the admins table (the is_admin() database function). */
    async isAdmin() {
      try {
        const session = (await client.auth.getSession()).data.session
        if (!session) return false
        const reply = await client.rpc('is_admin')
        return !reply.error && reply.data === true
      } catch {
        return false
      }
    },
  }
}

/** Uploads a picture to the "uploads" bucket (admins only) and returns its id. */
export async function uploadPicture(client, blob) {
  const type = blob?.type || 'image/jpeg'
  const ext = { 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[type] || 'jpg'
  const id = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}.${ext}`
  const reply = await client.storage
    .from('uploads')
    .upload(id, blob, { contentType: type, upsert: false })
  if (reply.error) throw reply.error
  return id
}
