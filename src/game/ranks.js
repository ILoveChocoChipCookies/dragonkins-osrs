// Rank tracker rules (board/ranks). Members climb the ladder by attending events; special ranks
// are earned in game, and staff ranks are given.

/** [id, label, events needed, colour], lowest first. Guest needs nothing. */
export const RANK_LADDER = [
  ['guest', 'Guest', null, '#6b6b6b'],
  ['gnome_child', 'Gnome Child', 0, '#5c9e3f'],
  ['recruit', 'Recruit', 1, '#b9a24a'],
  ['sergeant', 'Sergeant', 3, '#8d8f96'],
  ['sapphire', 'Sapphire', 5, '#2f6fd6'],
  ['ruby', 'Ruby', 7, '#c0392b'],
  ['dragonstone', 'Dragonstone', 9, '#9a4bd6'],
  ['onyx', 'Onyx', 11, '#2b2b2b'],
  ['dragon', 'Dragon', 15, '#d6502e'],
  ['templar', 'Templar', 20, '#e3c35a'],
]

/** [id, label, how to earn it]. */
export const SPECIAL_RANKS = [
  ['achiever', 'Achiever', 'All Achievement Diaries / Achievement Cape'],
  ['blood', 'Blood', 'OG member, joined on or before 1 May 2025'],
  ['crusader', 'Crusader', '250+ total raids, 25+ kc in each raid'],
  ['defiler', 'Defiler', 'Completed both Colosseum and Inferno'],
  ['infantry', 'Infantry', 'Master Combat Achievements or higher'],
  ['maxed', 'Maxed', 'Max stats'],
  ['merchant', 'Merchant', '750+ collection logs'],
  ['oak', 'Oak', 'Teaches and carries others; approved by admins'],
  ['paladin', 'Paladin', '126 Combat'],
  ['quester', 'Quester', 'Quest cape'],
  ['sniper', 'Sniper', 'Fortis Colosseum completion'],
  ['tzkal', 'TzKal', 'Inferno completion'],
]

/** [id, label, in-game rank, colour]. */
export const STAFF_RANKS = [
  ['owner', 'Owner', 'Gold Key', '#e8b923'],
  ['deputy_owner', 'Deputy Owner', 'Silver Key', '#c9ccd4'],
  ['general', 'Senior Administrator', 'General (gold star)', '#f0c44a'],
  ['captain', 'Administrator', 'Captain (silver star)', '#b8bcc6'],
]

/** Members who joined on or before this date can claim the Blood rank. */
export const BLOOD_JOINED_BY = '2025-05-01'

/** Every rank by id: { k, l (label), c (colour), kind: ladder|special|champ|staff, req, d, i }. */
export const RANKS = (() => {
  const ranks = {}
  RANK_LADDER.forEach(([k, l, req, c], i) => (ranks[k] = { k, l, req, c, kind: 'ladder', i }))
  SPECIAL_RANKS.forEach(([k, l, d]) => (ranks[k] = { k, l, d, c: '#2f7f7a', kind: 'special' }))
  ranks.smiter = {
    k: 'smiter',
    l: 'Smiter',
    c: '#ff7a1a',
    kind: 'champ',
    d: 'Current clan champion of the last bingo or big event',
  }
  STAFF_RANKS.forEach(([k, l, d, c]) => (ranks[k] = { k, l, d, c, kind: 'staff' }))
  return ranks
})()

/** Rank picture names on the OSRS Wiki. */
export const RANK_ICON_NAMES = {
  guest: 'Guest',
  gnome_child: 'Gnome_Child',
  recruit: 'Recruit',
  sergeant: 'Sergeant',
  sapphire: 'Sapphire',
  ruby: 'Ruby',
  dragonstone: 'Dragonstone',
  onyx: 'Onyx',
  dragon: 'Dragon',
  templar: 'Templar',
  achiever: 'Achiever',
  blood: 'Blood',
  crusader: 'Crusader',
  defiler: 'Defiler',
  infantry: 'Infantry',
  maxed: 'Maxed',
  merchant: 'Merchant',
  oak: 'Oak',
  paladin: 'Paladin',
  quester: 'Quester',
  sniper: 'Sniper',
  tzkal: 'TzKal',
  smiter: 'Smiter',
  owner: 'Owner',
  deputy_owner: 'Deputy_owner',
  general: 'General',
  captain: 'Captain',
}

export const rankIconUrl = (rank) =>
  RANK_ICON_NAMES[rank]
    ? `https://oldschool.runescape.wiki/images/Clan_icon_-_${RANK_ICON_NAMES[rank]}.png`
    : ''

/** A name for matching: lower case, with spaces, underscores and dashes made single spaces. */
export const normaliseName = (name) =>
  String(name || '')
    .toLowerCase()
    .replace(/[\s_-]+/g, ' ')
    .trim()

/** Wise Old Man group members by normalised name: { name, role, joined }. Null without a group. */
export function womMembersByName(group) {
  const memberships = Array.isArray(group?.memberships) ? group.memberships : null
  if (!memberships) return null
  const byName = new Map()
  for (const m of memberships) {
    const name = m?.player?.displayName
    if (name) {
      byName.set(normaliseName(name), {
        name,
        role: String(m.role || ''),
        joined: String(m.createdAt || '').slice(0, 10),
      })
    }
  }
  return byName
}

/**
 * Where a member stands. `womMembers` is from womMembersByName, or null if Wise Old Man isn't loaded.
 * Returns { cur, role, auto, ev, elig, next, need, claim, bloodHint, left, inGame }:
 * - cur: current rank (saved rank, else their in-game role, else guest); ev: events attended;
 * - elig: a higher ladder rank they have enough events for; next/need: the next rank and events to go;
 * - claim: special ranks they hold besides the current one (Templar and above);
 * - bloodHint: joined early enough for Blood but doesn't have it; left: not in the WOM group;
 * - inGame: their in-game role, when it differs from the saved rank.
 */
export function rankInfo(member, womMembers) {
  const wom = womMembers ? womMembers.get(normaliseName(member.n)) : null
  const role = wom && RANKS[wom.role] ? wom.role : ''
  const cur = member.c || role || 'guest'
  const auto = 0 // events are logged by admins only
  const ev = member.e + auto
  const rank = RANKS[cur]
  let elig = null
  let next = null
  let need = 0
  if (rank.kind === 'ladder') {
    let best = null
    for (const [k, , req] of RANK_LADDER) if (req !== null && ev >= req) best = k
    if (best && RANKS[best].i > rank.i) elig = best
    const upcoming = RANK_LADDER.find(
      ([k, , req]) => req !== null && RANKS[k].i > rank.i && !(elig && RANKS[k].i <= RANKS[elig].i),
    )
    if (upcoming) {
      next = upcoming[0]
      need = upcoming[2] - ev
    }
  }
  const templarPlus = cur === 'templar' || rank.kind === 'special'
  const claim = templarPlus ? member.t.filter((k) => k !== cur) : []
  const bloodHint =
    templarPlus &&
    cur !== 'blood' &&
    member.j &&
    member.j <= BLOOD_JOINED_BY &&
    !member.t.includes('blood')
  return {
    cur,
    role,
    auto,
    ev,
    elig,
    next,
    need,
    claim,
    bloodHint,
    left: !!womMembers && !wom,
    inGame: role && member.c && member.c !== role ? role : '',
  }
}

/** The rank page filters: all, elig, near, templar, special, staff, left. */
export function matchesRankFilter(filter, info) {
  const kind = RANKS[info.cur].kind
  if (filter === 'elig') return !!info.elig
  if (filter === 'near') return !info.elig && info.need === 1
  if (filter === 'templar') return info.cur === 'templar'
  if (filter === 'special') return ['special', 'champ', 'staff'].includes(kind)
  if (filter === 'staff') return kind === 'staff'
  if (filter === 'left') return info.left
  return true
}

const RANK_ALIASES = {
  'gold key': 'owner',
  'silver key': 'deputy_owner',
  owner: 'owner',
  'deputy owner': 'deputy_owner',
  general: 'general',
  captain: 'captain',
  'senior administrator': 'general',
  administrator: 'captain',
}

/** The rank id for a label in an imported spreadsheet ("Sapphire", "Gold Key (owner)"…), or "". */
export function rankFromLabel(label) {
  const l = normaliseName(label)
    .replace(/\(.*?\)/g, '')
    .trim()
  if (!l) return ''
  for (const k in RANKS) if (normaliseName(RANKS[k].l) === l || normaliseName(k) === l) return k
  return RANK_ALIASES[l] || ''
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** A join date from a spreadsheet (Excel day number, "5-Mar-2025", or anything Date reads) as YYYY-MM-DD. */
export function parseSheetDate(value) {
  if (value == null || value === '') return ''
  if (typeof value === 'number') {
    return new Date(Math.round((value - 25569) * 864e5)).toISOString().slice(0, 10)
  }
  const s = String(value).trim()
  const m = /^(\d{1,2})[-\s/]([A-Za-z]{3,})[-\s/](\d{2,4})$/.exec(s)
  if (m) {
    const month = MONTHS.indexOf(m[2].slice(0, 3).toLowerCase())
    if (month >= 0) {
      const year = +m[3] < 100 ? 2000 + +m[3] : +m[3]
      return `${year}-${String(month + 1).padStart(2, '0')}-${String(+m[1]).padStart(2, '0')}`
    }
  }
  const d = new Date(s)
  if (isNaN(d)) return ''
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Rows of a CSV file as objects keyed by the header row. Blank rows are skipped. */
export function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else quoted = false
      } else field += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else field += ch
  }
  if (field || row.length) {
    row.push(field)
    rows.push(row)
  }
  const header = rows.shift() || []
  return rows
    .filter((r) => r.some((x) => x))
    .map((r) => Object.fromEntries(header.map((k, i) => [k, r[i] ?? ''])))
}

/** How long ago someone joined: "new", "7 mo", "1 yr 2 mo". */
export function memberFor(joined, now = Date.now()) {
  if (!joined) return ''
  const months = Math.floor((now - new Date(joined + 'T00:00')) / (30.44 * 864e5))
  if (months < 1) return 'new'
  if (months < 12) return `${months} mo`
  return `${Math.floor(months / 12)} yr ${months % 12} mo`
}
