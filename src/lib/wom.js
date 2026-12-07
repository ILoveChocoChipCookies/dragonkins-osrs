// Wise Old Man (wiseoldman.net): the clan's group, weekly gains and competitions. The API is public
// and rate-limited, so replies are cached in sessionStorage for 10 minutes.
import { BOSS_NAMES, BOSS_WOM_METRICS } from '../game/bosses.js'
import { SKILLS } from '../game/clan.js'
import { WOM_GROUP_ID } from '../config.js'
import { isoDay } from './dates.js'

export const WOM_API = 'https://api.wiseoldman.net/v2'
export const WOM_CACHE_MS = 10 * 60 * 1000

/** Skill metric → skill name ("runecrafting" → "Runecraft"). */
export const WOM_SKILL_METRICS = Object.fromEntries(
  SKILLS.map((skill) => [skill === 'Runecraft' ? 'runecrafting' : skill.toLowerCase(), skill]),
)

/** Every metric that counts as a boss for competitions. */
export const WOM_BOSS_METRICS = new Set([...Object.values(BOSS_WOM_METRICS).flat(), 'ehb'])

/** The group to use: board/config.wom, else WOM_GROUP_ID. */
export function womGroupId(configWom) {
  return configWom || WOM_GROUP_ID
}

/**
 * A client for the API. `fetch`, `storage` and `now` can be swapped in tests.
 * get(path, fresh) returns the JSON reply, from the cache when it's under 10 minutes old.
 */
export function createWomClient({
  fetch = globalThis.fetch,
  storage = globalThis.sessionStorage,
  now = Date.now,
} = {}) {
  async function get(path, fresh = false) {
    const key = 'wom:' + path
    if (!fresh) {
      try {
        const cached = JSON.parse(storage.getItem(key) || 'null')
        if (cached && now() - cached.t < WOM_CACHE_MS) return cached.d
      } catch {
        // No storage, or a broken entry: ask the API.
      }
    }
    const reply = await fetch(WOM_API + path, { headers: { Accept: 'application/json' } })
    if (!reply.ok) throw new Error(String(reply.status))
    const data = await reply.json()
    try {
      storage.setItem(key, JSON.stringify({ t: now(), d: data }))
    } catch {
      // Storage full or blocked: fine, it just isn't cached.
    }
    return data
  }

  /** Every competition of a group (up to 500), 50 per request. */
  async function allCompetitions(groupId, fresh = false) {
    const all = new Map()
    for (let offset = 0; offset < 500; offset += 50) {
      const page = await get(`/groups/${groupId}/competitions?limit=50&offset=${offset}`, fresh)
      if (!Array.isArray(page)) break
      let added = 0
      for (const c of page) {
        if (c && c.id != null && !all.has(c.id)) {
          all.set(c.id, c)
          added++
        }
      }
      if (page.length < 50 || !added) break
    }
    return [...all.values()]
  }

  return { get, allCompetitions }
}

/** The metrics to total for a Boss or Skill of the Week board. */
export function weekMetrics(isBoss, week) {
  if (isBoss) return BOSS_WOM_METRICS[week.icon] || []
  if (!SKILLS.includes(week.title)) return []
  return [week.title === 'Runecraft' ? 'runecrafting' : week.title.toLowerCase()]
}

/** A board date (YYYY-MM-DD) as an API time: start of day, or end of day (never in the future). */
export function womTime(day, isEnd = false, now = new Date()) {
  const time = new Date(day + (isEnd ? 'T23:59:59' : 'T00:00:00'))
  if (isNaN(time)) return ''
  return (isEnd && time > now ? now : time).toISOString()
}

/** Adds up gains per player from one or more /gained replies: [{ name, score }]. */
export function totalGains(lists) {
  const totals = new Map()
  for (const list of lists) {
    for (const x of Array.isArray(list) ? list : []) {
      const name = String(x?.player?.displayName || '').slice(0, 24)
      const gained = Math.max(0, Math.floor(+x?.data?.gained || 0))
      if (name && gained > 0) totals.set(name, (totals.get(name) || 0) + gained)
    }
  }
  return [...totals].map(([name, score]) => ({ name, score }))
}

export function competitionMetrics(competition) {
  const metrics =
    Array.isArray(competition?.metrics) && competition.metrics.length
      ? competition.metrics.map((x) => x?.metric || x)
      : [competition?.metric]
  return metrics.filter((x) => typeof x === 'string')
}

/** "sotw" if a competition tracks only skills, "botw" if it tracks bosses, otherwise null. */
export function competitionKind(competition) {
  const metrics = competitionMetrics(competition)
  if (!metrics.length) return null
  if (metrics.every((m) => m in WOM_SKILL_METRICS)) return 'sotw'
  if (
    metrics.every((m) => WOM_BOSS_METRICS.has(m) || !(m in WOM_SKILL_METRICS)) &&
    metrics.some((m) => WOM_BOSS_METRICS.has(m))
  ) {
    return 'botw'
  }
  return null
}

/** "the_leviathan" → "The Leviathan". */
export const metricName = (metric) =>
  metric.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

/** The title and boss icon to show for a competition. */
export function competitionLabel(competition, kind) {
  const metrics = competitionMetrics(competition)
  if (kind === 'sotw') {
    return {
      title:
        metrics.length === 1
          ? WOM_SKILL_METRICS[metrics[0]]
          : String(competition.title || 'Skill of the week').slice(0, 40),
      icon: '',
    }
  }
  const icons = [
    ...new Set(
      metrics
        .map((m) => Object.keys(BOSS_WOM_METRICS).find((id) => BOSS_WOM_METRICS[id].includes(m)))
        .filter(Boolean),
    ),
  ]
  const icon = icons.length === 1 ? icons[0] : ''
  const title = icon
    ? BOSS_NAMES[icon]
    : metrics.length === 1
      ? metricName(metrics[0])
      : String(competition.title || 'Boss of the week').slice(0, 40)
  return { title, icon }
}

/** An API time as a board date. End times are exclusive, so they count as the day before. */
export function womDay(time, isEnd = false) {
  const date = new Date(time)
  if (isNaN(date)) return ''
  if (isEnd) date.setTime(date.getTime() - 1)
  return isoDay(date)
}

/** Scores from a competition's details: [{ name, score }] for everyone who gained something. */
export function competitionEntries(details) {
  const participations = Array.isArray(details?.participations) ? details.participations : []
  return participations
    .map((p) => {
      const deltas = Array.isArray(p?.deltas) ? p.deltas : []
      const delta = deltas.find((x) => x?.metric === 'total') || deltas[0]
      const gained = delta?.values?.gained ?? p?.progress?.gained ?? 0
      return {
        name: String(p?.player?.displayName || '').slice(0, 24),
        score: Math.max(0, Math.floor(+gained || 0)),
      }
    })
    .filter((x) => x.name && x.score > 0)
}

/** A finished competition as a board/history week, or null if nobody scored. */
export function competitionWeek(competition, kind, details) {
  const entries = competitionEntries(details)
  if (!entries.length) return null
  const label = competitionLabel(competition, kind)
  return {
    id: 'wom-' + competition.id,
    type: kind,
    title: label.title,
    icon: label.icon,
    start: womDay(competition.startsAt),
    end: womDay(competition.endsAt, true),
    entries: entries.sort((a, b) => b.score - a.score).slice(0, 100),
  }
}

/** Competitions as calendar items (Boss/Skill of the Week ones only). */
export function competitionCalendarItems(competitions) {
  return competitions
    .map((x) => {
      const kind = competitionKind(x)
      if (!kind) return null
      const label = competitionLabel(x, kind)
      return {
        id: 'wom-' + x.id,
        cat: kind,
        title: label.title || x.title || '',
        start: womDay(x.startsAt),
        end: womDay(x.endsAt, true),
      }
    })
    .filter((w) => w && w.start && w.end)
}

/**
 * For one kind ("botw" or "sotw"): the competition to show (the running one; else one that ended
 * under three days ago; else the next upcoming; else the latest) and the finished ones, newest first.
 */
export function pickCompetitions(competitions, kind, now = Date.now()) {
  const list = competitions
    .filter((x) => competitionKind(x) === kind)
    .map((x) => ({ ...x, s: +new Date(x.startsAt), e: +new Date(x.endsAt) }))
  const running = list.filter((x) => x.s <= now && now < x.e).sort((a, b) => a.e - b.e)[0]
  const past = list.filter((x) => x.e <= now).sort((a, b) => b.e - a.e)
  const upcoming = list.filter((x) => x.s > now).sort((a, b) => a.s - b.s)[0]
  const recent = past[0] && now - past[0].e < 3 * 864e5 ? past[0] : null
  return { current: running || recent || upcoming || past[0] || null, past }
}

/** Finished competitions not yet in board/history and not skipped by an admin. */
export function missingCompetitions(past, history, skipped) {
  const have = new Set(history.map((h) => h.id))
  return past.filter(({ x }) => !have.has('wom-' + x.id) && !skipped.has('wom-' + x.id))
}
