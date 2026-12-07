// Dates as the site stores them: "YYYY-MM-DD" strings in the visitor's own time zone.

const pad = (n) => String(n).padStart(2, '0')
const DAY_MS = 864e5

/** "YYYY-MM-DD" for a Date, in local time. */
export function isoDay(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** "today", "yesterday", "3 days ago", or a short date for anything a week old or more. */
export function timeAgo(time, now = Date.now()) {
  const date = new Date(time)
  if (isNaN(date)) return ''
  const days = Math.floor((now - date) / DAY_MS)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 7) return `${days} days ago`
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/** "2026-12-07" → a local Date, or null. */
export function parseDay(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text || '')
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null
}

/** "2025-03-14" → "14 Mar 2025" (in the visitor's language). Unreadable dates are shown as they are. */
export function longDay(text) {
  if (!text) return ''
  const date = new Date(text + 'T00:00')
  return isNaN(date)
    ? text
    : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}
