import { describe, expect, it, vi } from 'vitest'
import { importAll, importSome, saveHistory } from './hiscores.js'

/** A store holding board/history, with the given status. */
function fakeStore(history, status = 'ready') {
  const docs = { 'board/history': history }
  return {
    status,
    get: (path) => docs[path],
    set: vi.fn(async (path, data) => {
      docs[path] = data
    }),
    docs,
  }
}

const week = (id) => ({
  id,
  type: 'botw',
  title: 'Vorkath',
  icon: '',
  start: '',
  end: '',
  entries: [{ name: 'A', score: 1 }],
})
const competition = (id, end) => ({
  x: {
    id,
    title: 'Vorkath week',
    metric: 'vorkath',
    startsAt: '2026-11-01T00:00:00Z',
    endsAt: end,
    e: +new Date(end),
  },
  kind: 'botw',
})
const details = {
  participations: [{ player: { displayName: 'Zezima' }, progress: { gained: 12 } }],
}
const womReturning = (reply) => ({ get: vi.fn(async () => reply) })

describe('clan hiscores saving', () => {
  it("doesn't save before the data has loaded", async () => {
    const store = fakeStore(undefined, 'loading')
    expect(await saveHistory(store, [week('a')], [])).toBe(false)
    expect(store.set).not.toHaveBeenCalled()
  })

  it("doesn't import before the data has loaded, so the saved weeks can't be replaced", async () => {
    const store = fakeStore(undefined, 'loading')
    const wom = womReturning(details)
    await importSome(store, wom, [competition(1, '2026-11-08T00:00:00Z')])
    expect(wom.get).not.toHaveBeenCalled()
    expect(store.set).not.toHaveBeenCalled()
  })

  it('imports up to four missing competitions and keeps the weeks already there', async () => {
    const store = fakeStore({ weeks: [week('manual'), week('wom-1')], skip: [] })
    const past = [5, 4, 3, 2, 1].map((n) => competition(n, `2026-11-0${n + 1}T00:00:00Z`))
    await importSome(store, womReturning(details), past)
    const ids = store.docs['board/history'].weeks.map((w) => w.id)
    expect(ids).toEqual(['manual', 'wom-1', 'wom-5', 'wom-4', 'wom-3', 'wom-2'])
  })

  it('skips competitions nobody scored in', async () => {
    const store = fakeStore({ weeks: [], skip: [] })
    await importSome(store, womReturning({ participations: [] }), [
      competition(7, '2026-11-08T00:00:00Z'),
    ])
    expect(store.docs['board/history']).toEqual({ weeks: [], skip: ['wom-7'] })
  })

  it('says so when "Import all" is pressed before the data has loaded', async () => {
    const say = vi.fn()
    await importAll(fakeStore(undefined, 'loading'), womReturning(details), [], say)
    expect(say).toHaveBeenCalledWith("The clan hiscores haven't loaded yet. Try again in a moment.")
  })
})
