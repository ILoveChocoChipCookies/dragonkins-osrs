import { describe, expect, it, vi } from 'vitest'
import { WOM_API, createWomClient, pickCompetitions, totalGains, womGroupId } from './wom.js'

function memoryStorage() {
  const map = new Map()
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) }
}
const okReply = (data) => ({ ok: true, json: async () => data })

describe('Wise Old Man client', () => {
  it('caches replies for 10 minutes', async () => {
    let now = 0
    const fetch = vi.fn(async () => okReply({ id: 1 }))
    const client = createWomClient({ fetch, storage: memoryStorage(), now: () => now })
    await client.get('/groups/1')
    now = 9 * 60 * 1000
    await client.get('/groups/1')
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledWith(WOM_API + '/groups/1', expect.anything())
    now = 11 * 60 * 1000
    await client.get('/groups/1')
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('skips the cache when asked for fresh data', async () => {
    const fetch = vi.fn(async () => okReply([]))
    const client = createWomClient({ fetch, storage: memoryStorage() })
    await client.get('/x')
    await client.get('/x', true)
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('throws the status when the API fails', async () => {
    const client = createWomClient({
      fetch: async () => ({ ok: false, status: 429 }),
      storage: memoryStorage(),
    })
    await expect(client.get('/x')).rejects.toThrow('429')
  })

  it('pages through competitions until a short page', async () => {
    const page = (offset, size) => Array.from({ length: size }, (_, i) => ({ id: offset + i }))
    const fetch = vi.fn(async (url) => {
      const offset = +/offset=(\d+)/.exec(url)[1]
      return okReply(offset === 0 ? page(0, 50) : page(50, 7))
    })
    const client = createWomClient({ fetch, storage: memoryStorage() })
    expect(await client.allCompetitions(10639)).toHaveLength(57)
    expect(fetch).toHaveBeenCalledTimes(2)
  })
})

describe('Wise Old Man data', () => {
  it('uses the board setting, else the built-in group', () => {
    expect(womGroupId(123)).toBe(123)
    expect(womGroupId(0)).toBe(10639)
  })

  it('adds up gains per player over several metrics', () => {
    const gained = (name, n) => ({ player: { displayName: name }, data: { gained: n } })
    expect(totalGains([[gained('A', 2), gained('B', 0)], [gained('A', 3)], null])).toEqual([
      { name: 'A', score: 5 },
    ])
  })

  it('shows the running competition, else one that just ended, else the next one', () => {
    const day = 864e5
    const comp = (id, start, end) => ({
      id,
      metric: 'zulrah',
      startsAt: new Date(start * day).toISOString(),
      endsAt: new Date(end * day).toISOString(),
    })
    const now = 100 * day
    const pick = (list) => pickCompetitions(list, 'botw', now).current?.id
    expect(pick([comp(1, 90, 95), comp(2, 99, 105), comp(3, 110, 117)])).toBe(2)
    expect(pick([comp(1, 90, 98), comp(3, 110, 117)])).toBe(1)
    expect(pick([comp(1, 80, 90), comp(3, 110, 117)])).toBe(3)
    expect(
      pickCompetitions([comp(1, 80, 90), comp(2, 85, 95)], 'botw', now).past.map((c) => c.id),
    ).toEqual([2, 1])
  })
})
