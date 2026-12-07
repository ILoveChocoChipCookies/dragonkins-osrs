// Loads the clan's Wise Old Man data once for the whole app:
// on start, when the group or the hand-set weeks change, when an admin signs in, and every
// 10 minutes while the page is visible. Replies are cached for 10 minutes (sessionStorage).
// While an admin is signed in, each load also adds a few finished competitions to the hiscores.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useAdmin } from '../auth/admin.js'
import { useDoc, useStore, useStoreStatus } from '../data/hooks.js'
import { cleanBoardConfig, cleanWeek } from '../data/schema.js'
import {
  competitionCalendarItems,
  competitionEntries,
  competitionKind,
  competitionLabel,
  pickCompetitions,
  totalGains,
  weekMetrics,
  womDay,
  womGroupId,
  womTime,
} from '../lib/wom.js'
import { wom } from './client.js'
import { importAll, importSome } from './hiscores.js'
import { EMPTY_WOM, WomContext } from './womContext.js'

const KINDS = ['botw', 'sotw']
const cleanBotw = (d) => cleanWeek(d, true)
const cleanSotw = (d) => cleanWeek(d, false)

/** The competition shown on a Boss/Skill of the Week card, with its scores so far. */
async function currentCompetition(pick, kind, fresh, now) {
  if (!pick) return null
  const details = pick.s <= now ? await wom.get(`/competitions/${pick.id}`, fresh) : null
  const label = competitionLabel(pick, kind)
  return {
    id: pick.id,
    name: String(pick.title || '').slice(0, 60),
    title: label.title,
    icon: label.icon,
    start: womDay(pick.startsAt),
    end: womDay(pick.endsAt, true),
    entries: details ? competitionEntries(details) : [],
    upcoming: pick.s > now,
  }
}

/** Gains for a week set by hand, or null if it has no dates or metric, or hasn't started. */
async function weekGains(week, isBoss, groupId, fresh) {
  const metrics = weekMetrics(isBoss, week)
  const start = womTime(week.start)
  const end = womTime(week.end, true)
  if (!metrics.length || !start || !end || new Date(start) > new Date()) return null
  const lists = await Promise.all(
    metrics.map((m) =>
      wom.get(
        `/groups/${groupId}/gained?metric=${m}&startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`,
        fresh,
      ),
    ),
  )
  return totalGains(lists)
}

async function load(groupId, weeks, fresh) {
  const [group, gain, ach] = await Promise.all([
    wom.get(`/groups/${groupId}`, fresh),
    wom.get(`/groups/${groupId}/gained?metric=overall&period=week`, fresh),
    wom.get(`/groups/${groupId}/achievements?limit=10`, fresh),
  ])
  const state = {
    ok: true,
    groupId,
    group,
    gain: Array.isArray(gain) ? gain : [],
    ach: Array.isArray(ach) ? ach : [],
    comps: { botw: null, sotw: null },
    weeks: { botw: null, sotw: null },
    calendar: [],
    past: [],
    counts: null,
  }
  try {
    const competitions = await wom.allCompetitions(groupId, fresh)
    const now = Date.now()
    state.calendar = competitionCalendarItems(competitions)
    state.counts = {
      all: competitions.length,
      botw: competitions.filter((x) => competitionKind(x) === 'botw').length,
      sotw: competitions.filter((x) => competitionKind(x) === 'sotw').length,
    }
    for (const kind of KINDS) {
      const { current, past } = pickCompetitions(competitions, kind, now)
      state.comps[kind] = await currentCompetition(current, kind, fresh, now)
      for (const x of past) state.past.push({ x, kind })
    }
    state.past.sort((a, b) => b.x.e - a.x.e)
  } catch {
    // Competitions are optional: the cards fall back to the weeks set by hand.
  }
  for (const kind of KINDS) {
    try {
      state.weeks[kind] = await weekGains(weeks[kind], kind === 'botw', groupId, fresh)
    } catch {
      state.weeks[kind] = null
    }
  }
  return state
}

export default function WomProvider({ children }) {
  const store = useStore()
  const { isAdmin } = useAdmin()
  // Loading again once the data is ready lets the hiscores import run (it waits for the data).
  const status = useStoreStatus()
  const config = useDoc('board/config', cleanBoardConfig)
  const botw = useDoc('board/botw', cleanBotw)
  const sotw = useDoc('board/sotw', cleanSotw)
  const groupId = womGroupId(config.wom)
  const [data, setData] = useState({ ...EMPTY_WOM, groupId })
  const [importing, setImporting] = useState(false)
  const latest = useRef({})
  const loads = useRef(0)
  const busy = useRef(false)
  // What the next load should use. Layout effects run before the load effect below.
  useLayoutEffect(() => {
    latest.current = { groupId, weeks: { botw, sotw }, isAdmin }
  })

  const reload = useCallback(
    async (fresh = false) => {
      const { groupId: id, weeks, isAdmin: admin } = latest.current
      const run = ++loads.current
      let next
      try {
        next = { ...(await load(id, weeks, fresh)), loadedAt: Date.now() }
      } catch {
        next = { ...EMPTY_WOM, groupId: id, ok: false }
      }
      if (run !== loads.current) return next // a newer load has started; it wins
      setData(next)
      if (next.ok && admin && !busy.current) {
        busy.current = true
        try {
          await importSome(store, wom, next.past)
        } finally {
          busy.current = false
        }
      }
      return next
    },
    [store],
  )

  const weekKey = KINDS.map((k) => {
    const w = k === 'botw' ? botw : sotw
    return [w.title, w.icon, w.start, w.end].join('|')
  }).join('/')

  useEffect(() => {
    reload(false)
  }, [reload, groupId, weekKey, isAdmin, status])

  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) reload(true)
    }, 6e5)
    return () => clearInterval(timer)
  }, [reload])

  const runImportAll = useCallback(
    async (say) => {
      if (busy.current) return say('An import is already running. Try again in a moment.')
      busy.current = true
      setImporting(true)
      try {
        await importAll(store, wom, data.past, say)
      } finally {
        busy.current = false
        setImporting(false)
      }
    },
    [store, data.past],
  )

  const value = useMemo(
    () => ({ ...data, importing, reload, importAll: runImportAll }),
    [data, importing, reload, runImportAll],
  )
  return <WomContext.Provider value={value}>{children}</WomContext.Provider>
}
