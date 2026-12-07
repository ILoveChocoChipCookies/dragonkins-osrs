// Where the data comes from: the local test copy on localhost, the live database everywhere else.
// Add ?db=live or ?db=local to the address (before the #) to choose.
import { createLocalStore } from './localStore.js'
import {
  SUPABASE_OPTIONS,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
  createSupabaseStore,
} from './supabaseStore.js'

/** "local" or "live". */
export function dataSourceKind(location = window.location) {
  const asked = new URLSearchParams(location.search).get('db')
  if (asked === 'local' || asked === 'live') return asked
  const local =
    /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:'
  return local ? 'local' : 'live'
}

/** The snapshot the local copy starts from (localSeed.json), loaded only for the local copy. */
async function loadLocalSeed() {
  try {
    return (await import('./localSeed.json')).default
  } catch {
    return {}
  }
}

/**
 * Opens the data source. Returns { kind, store, client, signInLink }:
 * - client: the Supabase client (for sign-in and uploads), or null for the local copy;
 * - signInLink: "invite" or "recovery" when the visitor came from an invite or password-reset
 *   email, otherwise "".
 * Waits until Supabase has read any sign-in link in the address (#access_token=…), so the router
 * can't remove it first.
 */
export async function openDataSource(kind = dataSourceKind()) {
  if (kind === 'local') {
    const store = createLocalStore({ seed: await loadLocalSeed() })
    return { kind, store, client: null, signInLink: '' }
  }
  const link = /[#&?]type=(invite|recovery)/.exec(window.location.hash + window.location.search)
  // Loaded only here, so the local copy doesn't download the Supabase library.
  const { createClient } = await import('@supabase/supabase-js')
  const client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_OPTIONS)
  await client.auth.getSession().catch(() => null)
  return { kind, store: createSupabaseStore(client), client, signInLink: link?.[1] || '' }
}
