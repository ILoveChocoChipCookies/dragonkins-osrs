// Rank tracker changes that don't need the page: syncing from Wise Old Man, the spreadsheet export
// and import.
import { RANKS, normaliseName, parseSheetDate, rankFromLabel, rankInfo } from './ranks.js'

/** A new, empty tracker member. */
export const blankMember = (name = '', joined = '') => ({
  n: name,
  j: joined,
  e: 0,
  c: '',
  p: '',
  t: [],
  x: '',
})

/**
 * Adds everyone in the Wise Old Man group who isn't on the tracker, and fills in missing join
 * dates. Returns { members, added, changed }; `members` is the same list when nothing changed.
 */
export function syncFromWom(members, womMembers) {
  const have = new Set(members.map((m) => normaliseName(m.n)))
  const add = []
  for (const [key, w] of womMembers) if (!have.has(key)) add.push(blankMember(w.name, w.joined))
  const filled = members.map((m) => {
    const w = womMembers.get(normaliseName(m.n))
    return w && !m.j && w.joined ? { ...m, j: w.joined } : m
  })
  const changed = add.length > 0 || filled.some((m, i) => m !== members[i])
  return { members: changed ? [...filled, ...add] : members, added: add.length, changed }
}

/** A day as "5-Mar-2025", the way the clan's spreadsheet writes dates. */
export function sheetDate(day) {
  if (!day) return ''
  const d = new Date(day + 'T00:00')
  if (isNaN(d)) return day
  return `${d.getDate()}-${d.toLocaleString('en', { month: 'short' })}-${d.getFullYear()}`
}

/** The export: one row per member, with the spreadsheet's column names. */
export function sheetRows(members, womMembers) {
  return members.map((m) => {
    const info = rankInfo(m, womMembers)
    return {
      Name: m.n,
      Joined: sheetDate(m.j),
      'Events attended': m.e,
      'Previous Rank': m.p ? RANKS[m.p].l : '',
      'Current Rank': RANKS[info.cur].l,
      'Next Rank': info.elig
        ? `Eligible: ${RANKS[info.elig].l}`
        : info.next
          ? `${RANKS[info.next].l} (${info.need} more)`
          : '',
      Tags: m.t.map((k) => RANKS[k].l).join(', '),
      Note: m.x,
    }
  })
}

/** The export as CSV text, for when the Excel library can't be loaded. */
export function sheetCsv(rows) {
  const columns = Object.keys(rows[0] || { Name: '' })
  const cell = (v) => `"${String(v).replace(/"/g, '""')}"`
  return [columns.join(','), ...rows.map((r) => columns.map((c) => cell(r[c])).join(','))].join(
    '\n',
  )
}

/** The value of the first column whose name is, or starts with, one of `names`. */
function pick(row, ...names) {
  for (const k in row) {
    const n = normaliseName(k)
    if (names.some((x) => n === x || n.startsWith(x))) return row[k]
  }
  return ''
}

/**
 * Merges imported spreadsheet rows into the tracker: members with the same name are updated,
 * the rest are added. Returns { members, added, updated }.
 */
export function mergeSheet(members, rows) {
  const list = members.slice()
  const index = new Map(list.map((m, i) => [normaliseName(m.n), i]))
  let added = 0
  let updated = 0
  for (const r of rows) {
    const n = String(pick(r, 'osrs name', 'name', 'player', 'rsn'))
      .trim()
      .slice(0, 24)
    if (!n) continue
    const events = pick(r, 'events attended', 'events (logged)', 'events')
    const tags = String(pick(r, 'tags', 'achievement tags'))
      .split(/[,;]/)
      .map(rankFromLabel)
      .filter((k) => RANKS[k]?.kind === 'special')
    const m = {
      n,
      j: parseSheetDate(pick(r, 'joined', 'join date', 'date joined')),
      e: Math.max(0, Math.floor(+events || 0)),
      c: rankFromLabel(pick(r, 'current rank', 'rank')),
      p: rankFromLabel(pick(r, 'previous rank')),
      t: tags,
      x: String(pick(r, 'note', 'notes')).slice(0, 140),
    }
    const key = normaliseName(n)
    if (index.has(key)) {
      list[index.get(key)] = { ...list[index.get(key)], ...m }
      updated++
    } else {
      index.set(key, list.length)
      list.push(m)
      added++
    }
  }
  return { members: list, added, updated }
}
