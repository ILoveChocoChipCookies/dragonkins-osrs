// The Members page data from Wise Old Man: the group's
// memberships with total level, XP, EHP, EHB and collection log, then the clan's raid kill
// counts and XP over the last 30 days.
import { useEffect, useState } from 'react'
import { wom } from './client.js'

/** Raids counted for "Raid KC · 30 days". */
export const RAID_METRICS = [
  'chambers_of_xeric',
  'chambers_of_xeric_challenge_mode',
  'theatre_of_blood',
  'theatre_of_blood_hard_mode',
  'tombs_of_amascut',
  'tombs_of_amascut_expert',
]

const LOADING = { ok: null, rows: [], raid: null, gain: null, loadedAt: 0 }
const sumGains = (list) =>
  (Array.isArray(list) ? list : []).reduce((a, x) => a + Math.max(0, +x?.data?.gained || 0), 0)

async function loadMembers(id) {
  const [group, overall, logs] = await Promise.all([
    wom.get(`/groups/${id}`),
    wom.get(`/groups/${id}/hiscores?metric=overall&limit=500`).catch(() => []),
    wom.get(`/groups/${id}/hiscores?metric=collections_logged&limit=500`).catch(() => []),
  ])
  const levels = new Map(
    (Array.isArray(overall) ? overall : []).map((x) => [x?.player?.id, x?.data]),
  )
  const collections = new Map(
    (Array.isArray(logs) ? logs : []).map((x) => [x?.player?.id, x?.data]),
  )
  return (Array.isArray(group?.memberships) ? group.memberships : [])
    .map((m) => {
      const p = m.player || {}
      const o = levels.get(p.id) || {}
      const c = collections.get(p.id) || {}
      return {
        n: String(p.displayName || ''),
        user: String(p.username || p.displayName || ''),
        type: String(p.type || 'regular'),
        role: String(m.role || ''),
        joined: String(m.createdAt || '').slice(0, 10),
        lvl: +o.level > 0 ? +o.level : 0,
        xp: +(o.experience ?? p.exp) || 0,
        ehp: +p.ehp || 0,
        ehb: +p.ehb || 0,
        clog: +c.score > 0 ? +c.score : 0,
        changed: p.lastChangedAt || '',
      }
    })
    .filter((r) => r.n)
}

/** { ok, rows, raid, gain, loadedAt }: ok is null while loading and false if Wise Old Man can't be reached. */
export function useWomMembers(groupId) {
  const [state, setState] = useState(LOADING)
  useEffect(() => {
    if (!groupId) return undefined
    let stopped = false
    const set = (s) => !stopped && setState(s)
    ;(async () => {
      let rows
      try {
        rows = await loadMembers(groupId)
      } catch {
        return set({ ...LOADING, ok: false })
      }
      let current = { ok: true, rows, raid: null, gain: null, loadedAt: Date.now() }
      set(current)
      try {
        const raids = await Promise.all(
          RAID_METRICS.map((m) =>
            wom.get(`/groups/${groupId}/gained?metric=${m}&period=month`).catch(() => null),
          ),
        )
        current = {
          ...current,
          raid: raids.some(Boolean) ? raids.reduce((a, list) => a + sumGains(list), 0) : null,
        }
      } catch {
        // Leave "…"
      }
      try {
        current = {
          ...current,
          gain: sumGains(await wom.get(`/groups/${groupId}/gained?metric=overall&period=month`)),
        }
      } catch {
        // Leave "…"
      }
      set(current)
    })()
    return () => {
      stopped = true
    }
  }, [groupId])
  return groupId ? state : LOADING
}
