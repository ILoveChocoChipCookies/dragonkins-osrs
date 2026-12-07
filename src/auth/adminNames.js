import { ADMIN_EMAIL_DOMAIN } from '../config.js'

/** The sign-in email for what staff type: "Nella Love" → "nella-love@admins.dragonkinsosrs.com". */
export function adminEmailFor(name) {
  const typed = String(name || '').trim()
  if (typed.includes('@')) return typed
  const local = typed
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${local}@${ADMIN_EMAIL_DOMAIN}`
}

/** The name to show for a signed-in Supabase user. */
export function adminNameOf(user) {
  const name = user?.user_metadata?.name
  if (name) return name
  const email = user?.email || ''
  return email.endsWith('@' + ADMIN_EMAIL_DOMAIN) ? email.split('@')[0] : email
}
