// Calendar: admins' events, plus entries worked out from other data (Boss/Skill of the Week and
// the clan birthday), which aren't stored.
import { CLAN_BIRTHDAY, CLAN_FOUNDED_YEAR } from '../config.js'

/** Category id → [label, colour]. */
export const CALENDAR_CATEGORIES = {
  bday: ['Clan birthday', '#ff7ab8'],
  event: ['Clan event', '#5a9ce8'],
  botw: ['Boss of the Week', '#e0565b'],
  sotw: ['Skill of the Week', '#4fbf6a'],
  pvm: ['PvM and raids', '#ff8a3d'],
  skill: ['Skilling', '#2fc7b0'],
  social: ['Social', '#c77dff'],
  comp: ['Competition', '#f0c23c'],
  other: ['Other', '#8aa0b8'],
}

/** Categories the calendar fills in itself; admins can't pick them for an event. */
export const AUTO_CATEGORIES = new Set(['botw', 'sotw', 'bday'])

/** "Dragonkins' 2nd birthday", or "Dragonkins founded" in the founding year. */
export function birthdayTitle(year) {
  const n = year - CLAN_FOUNDED_YEAR
  if (n <= 0) return 'Dragonkins founded'
  const suffixes = ['th', 'st', 'nd', 'rd']
  const teen = ((n % 100) - 20) % 10 > 3 || (n % 100 > 10 && n % 100 < 14)
  const last = n % 10
  const suffix = suffixes[teen ? 0 : Math.min(last, 4) % 4 === 0 ? 0 : last < 4 ? last : 0]
  return `Dragonkins' ${n}${suffix} birthday`
}

/** The years to show birthdays for: the one on screen, this year and next. */
export const calendarYears = (shownYear, today = new Date()) => [
  ...new Set([shownYear, today.getFullYear(), today.getFullYear() + 1]),
]

/**
 * Everything on the calendar, sorted by start date then title, without duplicates.
 * `history` is board/history weeks; `womCompetitions` are Wise Old Man competitions not yet in it.
 * Each item is { id, cat, title, start, end, … }; admins' events also have ev: true.
 */
export function calendarItems({ events, history, womCompetitions, years }) {
  const out = []
  for (const e of events) {
    out.push({
      id: e.id,
      ev: true,
      cat: e.cat || 'event',
      title: e.title,
      start: e.date,
      end: e.end || e.date,
      time: e.time,
      desc: e.desc,
      status: e.status,
    })
  }
  const have = new Set()
  for (const week of history) {
    if (!week.start) continue
    have.add(week.id)
    out.push({
      id: week.id,
      cat: week.type === 'sotw' ? 'sotw' : 'botw',
      title: week.title || (week.type === 'sotw' ? 'Skill of the Week' : 'Boss of the Week'),
      start: week.start,
      end: week.end && week.end >= week.start ? week.end : week.start,
    })
  }
  for (const w of womCompetitions) if (!have.has(w.id) && w.start) out.push(w)
  for (const year of years) {
    out.push({
      id: 'bday-' + year,
      cat: 'bday',
      title: birthdayTitle(year),
      start: `${year}-${CLAN_BIRTHDAY}`,
      end: `${year}-${CLAN_BIRTHDAY}`,
      desc: 'Happy birthday, Dragonkins! Another year of bossing, skilling and good times together.',
    })
  }
  const seen = new Set()
  return out
    .filter((item) => {
      const byId = 'id:' + item.id
      const bySame = [item.cat, item.title.toLowerCase(), item.start, item.end].join('|')
      if (seen.has(byId) || seen.has(bySame)) return false
      seen.add(byId)
      seen.add(bySame)
      return true
    })
    .sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title))
}

/** Items happening on `day` (YYYY-MM-DD). */
export const itemsOnDay = (items, day) => items.filter((i) => i.start <= day && day <= i.end)
