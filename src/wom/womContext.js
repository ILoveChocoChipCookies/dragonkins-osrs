// The clan's Wise Old Man data, shared by every page: const wom = useWom()
import { createContext, useContext } from 'react'

/**
 * - ok: null while loading, true once loaded, false if Wise Old Man can't be reached
 * - groupId, group: the group in use and its details (name, memberCount…)
 * - gain, ach: top XP gained this week, and recent achievements (raw API replies)
 * - comps: { botw, sotw } the competition shown on each Boss/Skill of the Week card, or null
 * - weeks: { botw, sotw } live gains for weeks set by hand, or null
 * - calendar: Boss/Skill of the Week competitions as calendar items
 * - past: finished Boss/Skill of the Week competitions, newest first: [{ x, kind }]
 * - counts: { all, botw, sotw } competitions found, or null until known
 * - loadedAt: when the data last loaded (ms), or 0
 * - importing: true while finished competitions are being added to the clan hiscores
 * - reload(fresh): loads again (fresh skips the 10-minute cache); resolves to the new state
 * - importAll(say): adds every missing finished competition to the clan hiscores, one every
 *   3.5 seconds; say(text) reports progress
 */
export const EMPTY_WOM = {
  ok: null,
  groupId: 0,
  group: null,
  gain: [],
  ach: [],
  comps: { botw: null, sotw: null },
  weeks: { botw: null, sotw: null },
  calendar: [],
  past: [],
  counts: null,
  loadedAt: 0,
  importing: false,
  reload: async () => EMPTY_WOM,
  importAll: async () => {},
}

export const WomContext = createContext(EMPTY_WOM)
export const useWom = () => useContext(WomContext)
