// The data model in code. Every document read from the database goes through one of these
// functions, which keep only the fields the site knows, of the right type and length. Anything else
// is dropped, so a bad or old document can't break a page. docs/DATA-MODEL.md describes the shapes.
import { DEFAULT_BINGO } from '../game/bingo.js'
import { BOSS_IDS, bossIconList, isBossId } from '../game/bosses.js'
import { AUTO_CATEGORIES, CALENDAR_CATEGORIES } from '../game/calendar.js'
import { CLAN_SYMBOLS, STAFF_ROLES } from '../game/clan.js'
import { BIL_TIMES } from '../game/billionaire.js'
import { RACE_COLORS, RACE_DEFAULT_TILES, RACE_TILE_KINDS } from '../game/race.js'
import { RANKS, normaliseName } from '../game/ranks.js'
import { SAYS_TASKS, defaultSaysTasks, taskPoints } from '../game/says.js'
import { PASSWORD_HASH } from '../lib/passwords.js'

const DAY = /^\d{4}-\d{2}-\d{2}$/
const UPLOAD_ID = /^[A-Za-z0-9_.:-]{1,160}$/
const INLINE_IMAGE = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/
const SITE_IMAGE = /^[\w/.-]+\.(jpe?g|png|webp|gif)$/i
const DISCORD_CHAT = /^\d{5,25}\/\d{5,25}$/

const asObject = (d) => (d && typeof d === 'object' ? d : {})
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))

/** "#rrggbb", or grey. */
export const cleanColor = (c) => (/^#[0-9a-fA-F]{6}$/.test(c) ? c : '#888888')

/** A stored password hash, or "" for no password. */
const cleanHash = (pw) => (PASSWORD_HASH.test(pw) ? pw : '')

export { bossIconList as cleanIconList }

/** Players of Nella Says and the Tile Race: up to 20, each { name, color, pw }. */
function cleanPlayers(list) {
  if (!Array.isArray(list)) return []
  return list
    .slice(0, 20)
    .map((p) => ({
      name: String(p?.name ?? '')
        .trim()
        .slice(0, 24),
      color: cleanColor(p?.color),
      pw: cleanHash(p?.pw),
    }))
    .filter((p) => p.name)
}

/** Leaderboard rows: up to 100 { name, score } with a name and a whole score of 0 or more. */
function cleanEntries(list) {
  if (!Array.isArray(list)) return []
  return list
    .slice(0, 100)
    .map((e) => ({
      name: String(e?.name ?? '').slice(0, 24),
      score: Math.max(0, Math.floor(+e?.score || 0)),
    }))
    .filter((e) => e.name)
}

/* ---------- board/config ---------- */

/** board/config: names for each staff role. */
export function cleanStaff(staff) {
  const x = asObject(staff)
  const out = {}
  for (const { id } of STAFF_ROLES) {
    out[id] = Array.isArray(x[id])
      ? x[id]
          .map((n) => String(n).slice(0, 30))
          .filter(Boolean)
          .slice(0, 20)
      : []
  }
  return out
}

/** board/config: the bingo board and site settings. A missing document gives the default board. */
export function cleanBoardConfig(data) {
  if (data === undefined) return structuredClone(DEFAULT_BINGO)
  const d = data || {}
  return {
    layout: Array.isArray(d.layout) ? d.layout.slice(0, 25).map((n) => Math.floor(+n)) : undefined,
    event: typeof d.event === 'string' ? d.event : DEFAULT_BINGO.event,
    live: d.live !== false,
    about: typeof d.about === 'string' ? d.about.slice(0, 1500) : '',
    staff: cleanStaff(d.staff),
    discord: typeof d.discord === 'string' ? d.discord.slice(0, 120) : '',
    chat: typeof d.chat === 'string' && DISCORD_CHAT.test(d.chat) ? d.chat : '',
    wom: Number.isInteger(+d.wom) && +d.wom > 0 ? +d.wom : 0,
    teams:
      Array.isArray(d.teams) && d.teams.length
        ? d.teams.slice(0, 20).map((t) => ({
            name: String(t?.name ?? 'Team'),
            color: cleanColor(t?.color),
            pw: cleanHash(t?.pw),
          }))
        : DEFAULT_BINGO.teams,
    tiles:
      Array.isArray(d.tiles) && d.tiles.length === 64
        ? d.tiles.map((t) => ({
            icons: bossIconList(t?.icons),
            label: String(t?.label ?? ''),
            drops: Array.isArray(t?.drops)
              ? t.drops.map((x) => String(x).slice(0, 80)).slice(0, 40)
              : [],
          }))
        : DEFAULT_BINGO.tiles,
  }
}

/* ---------- marks/* and teamicons/* ---------- */

/** A bingo stamp id: "team-tile". */
export const isMarkId = (id) => /^\d{1,2}-\d{1,2}$/.test(id)

/** The marks collection: the set of stamp ids, and each stamp's { drop, at }. */
export function cleanMarks(docs) {
  const stamps = docs.filter((doc) => isMarkId(doc.id))
  return {
    marks: new Set(stamps.map((doc) => doc.id)),
    info: new Map(
      stamps.map((doc) => {
        const v = doc.data || {}
        return [
          doc.id,
          { drop: typeof v.drop === 'string' ? v.drop.slice(0, 80) : '', at: +v.at || 0 },
        ]
      }),
    ),
  }
}

/** The teamicons collection: { t0: "Skull", p3: "Rose", … } (t team, p says player, r race player). */
export function cleanTeamIcons(docs) {
  const out = {}
  for (const doc of docs) {
    if (!/^[tpr]\d{1,2}$/.test(doc.id)) continue
    const symbol = doc.data?.sym
    if (CLAN_SYMBOLS.includes(symbol)) out[doc.id] = symbol
  }
  return out
}

/**
 * Per-player documents (race/t3, says/p0, bil/p12) as { index: cleaned }.
 * `prefix` is the letter before the number.
 */
export function cleanNumberedDocs(docs, prefix, clean) {
  const pattern = new RegExp(`^${prefix}(\\d{1,2})$`)
  const out = {}
  for (const doc of docs) {
    const m = pattern.exec(doc.id)
    if (m) out[+m[1]] = clean(doc.data)
  }
  return out
}

/* ---------- board/events and board/memories ---------- */

export function cleanEvents(data) {
  if (!Array.isArray(data?.list)) return []
  return data.list
    .slice(0, 400)
    .map((e) => ({
      id: String(e?.id || '').slice(0, 20),
      title: String(e?.title || '').slice(0, 60),
      date: DAY.test(e?.date) ? e.date : '',
      time: String(e?.time || '').slice(0, 30),
      end: DAY.test(e?.end) && e.end > e.date ? e.end : '',
      cat: CALENDAR_CATEGORIES[e?.cat] && !AUTO_CATEGORIES.has(e.cat) ? e.cat : 'event',
      desc: String(e?.desc || '').slice(0, 600),
      img: UPLOAD_ID.test(e?.img || '') ? e.img : '',
      status: ['live', 'ended'].includes(e?.status) ? e.status : 'scheduled',
    }))
    .filter((e) => e.id && e.title && e.date)
}

export function cleanMemories(data) {
  if (!Array.isArray(data?.list)) return []
  const okSrc = (src) =>
    typeof src === 'string' &&
    ((INLINE_IMAGE.test(src) && src.length < 900000) || SITE_IMAGE.test(src))
  return data.list
    .slice(0, 60)
    .map((m) => ({
      id: String(m?.id || '').slice(0, 20),
      img: UPLOAD_ID.test(m?.img || '') ? m.img : '',
      src: okSrc(m?.src) ? m.src : '',
      cap: String(m?.cap || '').slice(0, 80),
    }))
    .filter((m) => m.id && (m.img || m.src))
}

/* ---------- board/botw, board/sotw and board/history ---------- */

/** board/botw or board/sotw. Only Boss of the Week has an icon. */
export function cleanWeek(data, isBoss) {
  const d = data || {}
  return {
    title: typeof d.title === 'string' ? d.title.slice(0, 40) : '',
    icon: isBoss && BOSS_IDS.includes(d.icon) ? d.icon : '',
    start: typeof d.start === 'string' ? d.start : '',
    end: typeof d.end === 'string' ? d.end : '',
    entries: cleanEntries(d.entries),
  }
}

/** board/history: the last 300 finished weeks, each id once. */
export function cleanHistory(data) {
  if (!Array.isArray(data?.weeks)) return []
  const seen = new Set()
  return data.weeks
    .slice(-300)
    .map((w) => ({
      id: String(w?.id || '').slice(0, 24),
      type: w?.type === 'sotw' ? 'sotw' : 'botw',
      title: String(w?.title || '').slice(0, 40),
      icon: isBossId(w?.icon) ? w.icon : '',
      start: typeof w?.start === 'string' ? w.start : '',
      end: typeof w?.end === 'string' ? w.end : '',
      entries: cleanEntries(w?.entries),
    }))
    .filter((w) => w.id)
    .filter((w) => {
      if (seen.has(w.id)) return false
      seen.add(w.id)
      return true
    })
}

/** board/history.skip: Wise Old Man competitions ("wom-123") an admin chose not to import. */
export function cleanHistorySkip(data) {
  if (!Array.isArray(data?.skip)) return []
  return data.skip
    .map(String)
    .filter((x) => /^wom-\d+$/.test(x))
    .slice(-500)
}

/* ---------- Nella Says ---------- */

/** Saved task lists: up to 300 { t, p }, or null if there is no list. */
export function cleanSaysTasks(list) {
  if (!Array.isArray(list)) return null
  return list
    .map((x) => ({
      t: String(x?.t ?? '')
        .trim()
        .slice(0, 140),
      p: taskPoints(x?.p),
    }))
    .filter((x) => x.t)
    .slice(0, 300)
}

/** board/says. With no saved tasks, the built-in list is used. */
export function cleanSaysBoard(data) {
  const d = asObject(data)
  const tasks = cleanSaysTasks(d.tasks)
  return {
    live: d.live !== false,
    tasks: tasks && tasks.length ? tasks : defaultSaysTasks(),
    players: cleanPlayers(d.players),
  }
}

// Very old documents stored a task as its number in the built-in list.
const taskText = (v) =>
  typeof v === 'number' ? SAYS_TASKS[v]?.[0] || '' : String(v ?? '').slice(0, 140)
const taskPts = (v, tp) => (typeof v === 'number' ? SAYS_TASKS[v]?.[1] || 1 : taskPoints(tp))

/** says/p{N}: a player's current task, score, tasks already done and recent log. */
export function cleanSaysPlayer(data) {
  const d = asObject(data)
  return {
    task: taskText(d.task),
    tp: taskPts(d.task, d.tp),
    trap: !!d.trap,
    score: clamp(Math.round(+d.score || 0), -9999, 9999),
    used: Array.isArray(d.used) ? d.used.map(taskText).filter(Boolean).slice(-80) : [],
    log: Array.isArray(d.log)
      ? d.log
          .slice(-40)
          .map((l) => ({
            task: taskText(l?.task),
            tp: taskPts(l?.task, l?.tp),
            trap: !!l?.trap,
            act: l?.act === 'no' ? 'no' : 'do',
            pts: clamp(Math.round(+l?.pts || 0), -9, 9),
            at: +l?.at || 0,
          }))
          .filter((l) => l.task)
      : [],
  }
}

/* ---------- Tile Race ---------- */

/** board/race. A board must have 16–64 tiles in whole rows of 8, otherwise the default is used. */
export function cleanRaceBoard(data) {
  const d = asObject(data)
  const okLength =
    Array.isArray(d.tiles) &&
    d.tiles.length >= 16 &&
    d.tiles.length <= 64 &&
    d.tiles.length % 8 === 0
  const tiles = okLength
    ? d.tiles.map((x) => ({
        label: String(x?.label ?? '').slice(0, 40) || 'Tile',
        color: RACE_COLORS.includes(x?.color) ? x.color : 'blue',
        kind: RACE_TILE_KINDS.includes(x?.kind) ? x.kind : 'task',
        n: clamp(Math.floor(+x?.n || 0), 0, 9),
        icon: BOSS_IDS.includes(x?.icon) ? x.icon : '',
        tier: Number.isInteger(x?.tier) && x.tier >= 0 && x.tier <= 7 ? x.tier : -1,
        jump: x?.jump === undefined ? 0 : clamp(Math.floor(+x.jump || 0), 0, 64),
        drops: Array.isArray(x?.drops)
          ? x.drops
              .map((v) => String(v).slice(0, 80))
              .filter(Boolean)
              .slice(0, 30)
          : [],
      }))
    : RACE_DEFAULT_TILES
  return { live: d.live !== false, tiles, players: cleanPlayers(d.players) }
}

/** race/t{N}: a team's position and its last 80 moves. */
export function cleanRaceTeam(data) {
  const d = data || {}
  return {
    pos: clamp(Math.floor(+d.pos || 0), 0, 63),
    finished: !!d.finished,
    finishedAt: +d.finishedAt || 0,
    log: Array.isArray(d.log)
      ? d.log.slice(-80).map((l) => ({
          from: clamp(+l?.from || 0, 0, 63),
          to: clamp(+l?.to || 0, 0, 63),
          drop: String(l?.drop || '').slice(0, 80),
          note: String(l?.note || '').slice(0, 120),
          at: +l?.at || 0,
          admin: !!l?.admin,
          fin: !!l?.fin,
          roll: clamp(Math.floor(+l?.roll || 0), 0, 4),
        }))
      : [],
  }
}

/* ---------- Billionaire ---------- */

/** board/bil: the show is open only when live is true. */
export function cleanBilBoard(data) {
  const d = asObject(data)
  const players = Array.isArray(d.players)
    ? d.players
        .slice(0, 50)
        .map((p) => ({
          name: String(p?.name || '')
            .trim()
            .slice(0, 24),
          pw: cleanHash(p?.pw || ''),
        }))
        .filter((p) => p.name)
    : []
  return { live: d.live === true, time: BIL_TIMES.includes(+d.time) ? +d.time : 15, players }
}

const BIL_STATUSES = ['playing', 'won', 'lost', 'walked', 'timeout', 'left']

/** bil/p{N}: a player's latest run. */
export function cleanBilRun(data) {
  const d = asObject(data)
  return {
    status: BIL_STATUSES.includes(d.status) ? d.status : 'lost',
    q: clamp(+d.q | 0, 0, 50),
    gp: clamp(+d.gp || 0, 0, 1e9),
    at: +d.at || 0,
    end: +d.end || 0,
    life: d.life === 0 ? 0 : 1,
    log: Array.isArray(d.log)
      ? d.log.slice(0, 60).map((l) => ({
          q: String(l?.q || '').slice(0, 200),
          a: String(l?.a || '').slice(0, 80),
          ok: !!l?.ok,
        }))
      : [],
  }
}

/* ---------- board/ranks ---------- */

/** board/ranks: up to 1000 members, each name once (ignoring case, spaces and dashes). */
export function cleanRanks(data) {
  const d = asObject(data)
  const seen = new Set()
  const members = (Array.isArray(d.members) ? d.members : [])
    .slice(0, 1000)
    .map((m) => ({
      n: String(m?.n ?? '')
        .trim()
        .slice(0, 24),
      j: DAY.test(m?.j) ? m.j : '',
      e: clamp(Math.floor(+m?.e || 0), 0, 999),
      c: RANKS[m?.c] ? m.c : '',
      p: RANKS[m?.p] ? m.p : '',
      t: Array.isArray(m?.t) ? [...new Set(m.t.filter((k) => RANKS[k]?.kind === 'special'))] : [],
      x: String(m?.x ?? '').slice(0, 140),
    }))
    .filter((m) => {
      const key = normaliseName(m.n)
      if (!key || seen.has(key)) return false
      seen.add(key)
      return true
    })
  return { members, auto: d.auto !== false }
}
