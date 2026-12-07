// Saving the clan hiscores (board/history), and adding finished Wise Old Man competitions to
// them.
import { cleanHistory, cleanHistorySkip } from '../data/schema.js'
import { saveDoc } from '../data/save.js'
import { competitionWeek, missingCompetitions } from '../lib/wom.js'

/** The hiscores as they are in the store right now: { weeks, skip }. */
export function currentHistory(store) {
  const doc = store.get('board/history')
  return { weeks: cleanHistory(doc), skip: cleanHistorySkip(doc) }
}

/**
 * Saves board/history: each week id once, and the last 500 skipped competitions.
 * Refuses (returns false) until the data has loaded: saving a list built before then would
 * replace the real hiscores with a short one.
 */
export async function saveHistory(store, weeks, skip) {
  if (store.status !== 'ready') return false
  const seen = new Set()
  const unique = weeks.filter((w) => !seen.has(w.id) && seen.add(w.id))
  return saveDoc(store, 'board/history', { weeks: unique, skip: [...new Set(skip)].slice(-500) })
}

/** Finished competitions not on the hiscores yet and not skipped. */
export function missingWeeks(store, past) {
  const { weeks, skip } = currentHistory(store)
  return missingCompetitions(past, weeks, new Set(skip))
}

/**
 * Adds up to four missing finished competitions (newest first). Competitions nobody scored in
 * are skipped from then on. Run after each load while an admin is signed in.
 */
export async function importSome(store, wom, past) {
  if (store.status !== 'ready') return
  const records = []
  const skipped = []
  for (const { x, kind } of missingWeeks(store, past).slice(0, 4)) {
    try {
      const week = competitionWeek(x, kind, await wom.get(`/competitions/${x.id}`))
      if (week) records.push(week)
      else skipped.push('wom-' + x.id)
    } catch {
      // Try again on the next visit.
    }
  }
  const { weeks, skip } = currentHistory(store)
  const have = new Set(weeks.map((w) => w.id))
  const fresh = records.filter((r) => !have.has(r.id))
  if (fresh.length || skipped.length)
    await saveHistory(store, [...weeks, ...fresh], [...skip, ...skipped])
}

const pause = (ms) => new Promise((done) => setTimeout(done, ms))
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

/** Adds every missing finished competition, one every 3.5 seconds so Wise Old Man isn't overloaded. */
export async function importAll(store, wom, past, say) {
  if (store.status !== 'ready')
    return say("The clan hiscores haven't loaded yet. Try again in a moment.")
  const missing = missingWeeks(store, past)
  if (!missing.length) return say('All past competitions are already on the clan hiscores.')
  let done = 0
  for (const { x, kind } of missing) {
    say(`Importing ${done + 1} of ${missing.length}: ${x.title || 'competition'}…`)
    const { weeks, skip } = currentHistory(store)
    if (weeks.some((w) => w.id === 'wom-' + x.id)) {
      done++
      continue
    }
    try {
      const week = competitionWeek(x, kind, await wom.get(`/competitions/${x.id}`))
      if (week && !weeks.some((w) => w.id === week.id))
        await saveHistory(store, [...weeks, week], skip)
      else await saveHistory(store, weeks, [...skip, 'wom-' + x.id])
    } catch {
      say('Wise Old Man is busy. Wait a minute and press Import again.')
      break
    }
    done++
    await pause(3500)
  }
  if (done === missing.length) {
    say(`Done. ${plural(done, 'past competition')} checked and added to the clan hiscores.`)
  }
}
