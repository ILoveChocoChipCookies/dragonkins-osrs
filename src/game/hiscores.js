// Clan hiscores: points from finished Boss and Skill of the Week boards (board/history).

/** Points for 1st, 2nd and 3rd place; everyone else who took part gets 1. */
export const HISCORE_POINTS = [10, 7, 5]

export const pointsForPlace = (place) => (place < 3 ? HISCORE_POINTS[place] : 1)

/**
 * Totals per player over the finished weeks, best first. `type` is "all", "botw" or "sotw".
 * Each row is { name, pts, g, s, b, wk }: points, golds, silvers, bronzes and weeks played.
 */
export function hiscoreStandings(weeks, type = 'all') {
  const players = new Map()
  for (const week of weeks) {
    if (type !== 'all' && week.type !== type) continue
    ;[...week.entries]
      .sort((a, b) => b.score - a.score)
      .forEach((entry, place) => {
        const name = entry.name.trim()
        const key = name.toLowerCase()
        if (!key) return
        const row = players.get(key) || { name, pts: 0, g: 0, s: 0, b: 0, wk: 0 }
        row.name = name
        row.pts += pointsForPlace(place)
        row.wk++
        if (place === 0) row.g++
        else if (place === 1) row.s++
        else if (place === 2) row.b++
        players.set(key, row)
      })
  }
  return [...players.values()].sort(
    (a, b) => b.pts - a.pts || b.g - a.g || b.s - a.s || b.b - a.b || a.name.localeCompare(b.name),
  )
}
