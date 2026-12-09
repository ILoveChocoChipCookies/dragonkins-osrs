import { describe, expect, it } from 'vitest'
import { BIL_GRACE_SECONDS, createLocalGames, sampleQuestionBank } from './localGames.js'

const PW = 'a'.repeat(64)

/** Local games over an in-memory set of documents, with a clock the test moves. */
function setup({ live = true, time = 15 } = {}) {
  const docs = new Map([
    [
      'board/bil',
      {
        live,
        time,
        players: [
          { name: 'Zezima', pw: PW },
          { name: 'Lynx', pw: '' },
        ],
      },
    ],
  ])
  const clock = { now: 1_000_000 }
  const games = createLocalGames({
    get: (path) => docs.get(path),
    put: (path, data) => docs.set(path, data),
    now: () => clock.now,
  })
  const turn = (args = {}) => ({ p: 0, pw: PW, ...args })
  /** The right answer to the question on screen, found by its text (the sample bank's answer). */
  const right = (d) => d.opts.indexOf('The right answer')
  return { docs, clock, games, turn, right, run: () => docs.get('bil/p0') }
}

describe('local Billionaire (the twin of supabase/billionaire.sql)', () => {
  it('checks the show is live and the password is right', () => {
    const { games, turn } = setup({ live: false })
    expect(() => games.bil_start(turn())).toThrow(expect.objectContaining({ reason: 'bil:closed' }))
    const open = setup()
    expect(() => open.games.bil_start(open.turn({ pw: 'b'.repeat(64) }))).toThrow(
      expect.objectContaining({ reason: 'bil:password' }),
    )
    // A player with no password can't play.
    expect(() => open.games.bil_start(open.turn({ p: 1, pw: '' }))).toThrow(
      expect.objectContaining({ reason: 'bil:password' }),
    )
  })

  it('hands out questions without their answers and pays the ladder for right answers', () => {
    const { games, turn, right, run } = setup()
    const d = games.bil_start(turn())
    expect(d).toMatchObject({ n: 0, life: 1, ff: true, tt: true, left_ms: 15000 })
    expect(d).not.toHaveProperty('a')
    expect(d.opts).toHaveLength(4)
    // Asking again gives the same question, not a new one.
    expect(games.bil_question(turn()).q).toBe(d.q)
    const r = games.bil_answer(turn({ k: right(d) }))
    expect(r).toMatchObject({ ok: true, n: 1, gp: 12000, status: 'playing' })
    expect(run()).toMatchObject({ status: 'playing', q: 1, gp: 12000 })
    expect(() => games.bil_answer(turn({ k: 0 }))).toThrow(
      expect.objectContaining({ reason: 'bil:over' }),
    )
  })

  it('spends the free life on the first mistake, then ends with the safe winnings', () => {
    const { games, turn, right, run } = setup()
    const wrong = (d) => (right(d) + 1) % 4
    let d = games.bil_start(turn())
    for (let i = 0; i < 11; i++) {
      games.bil_answer(turn({ k: right(d) }))
      d = games.bil_question(turn())
    }
    expect(games.bil_answer(turn({ k: wrong(d) }))).toMatchObject({
      ok: false,
      status: 'playing',
      life: 0,
    })
    d = games.bil_question(turn())
    expect(d.life).toBe(0)
    expect(games.bil_answer(turn({ k: wrong(d) }))).toMatchObject({
      status: 'lost',
      gp: 100000,
    })
    expect(run()).toMatchObject({ status: 'lost', q: 11, gp: 100000 })
    expect(run().log).toHaveLength(13)
    // A finished run can't start again until an admin resets it.
    expect(() => games.bil_start(turn())).toThrow(expect.objectContaining({ reason: 'bil:played' }))
  })

  it('times answers on its own clock, with grace and the +5 seconds lifeline', () => {
    const { games, turn, right, clock } = setup()
    let d = games.bil_start(turn())
    expect(games.bil_lifeline(turn({ kind: 'time' }))).toEqual({ extra: 5 })
    expect(() => games.bil_lifeline(turn({ kind: 'time' }))).toThrow(
      expect.objectContaining({ reason: 'bil:lifeline' }),
    )
    clock.now += (15 + 5 + BIL_GRACE_SECONDS) * 1000
    expect(games.bil_answer(turn({ k: right(d) })).ok).toBe(true)
    d = games.bil_question(turn())
    clock.now += (15 + BIL_GRACE_SECONDS) * 1000 + 1
    expect(games.bil_answer(turn({ k: right(d) }))).toMatchObject({ ok: false, late: true })
    d = games.bil_question(turn())
    expect(games.bil_answer(turn({ k: -1 }))).toMatchObject({ status: 'timeout', late: true })
  })

  it('50:50 removes two wrong answers, which then can’t be picked', () => {
    const { games, turn, right } = setup()
    const d = games.bil_start(turn())
    const { removed } = games.bil_lifeline(turn({ kind: '5050' }))
    expect(removed).toHaveLength(2)
    expect(removed).not.toContain(right(d))
    expect(games.bil_question(turn()).removed).toEqual(removed)
    expect(() => games.bil_answer(turn({ k: removed[0] }))).toThrow(
      expect.objectContaining({ reason: 'bil:answer' }),
    )
  })

  it('wins the billion after 50 right answers, all different questions', () => {
    const { games, turn, right, run } = setup()
    let d = games.bil_start(turn())
    const asked = new Set()
    let r
    for (let i = 0; i < 50; i++) {
      asked.add(d.q)
      r = games.bil_answer(turn({ k: right(d) }))
      if (i < 49) d = games.bil_question(turn())
    }
    expect(r).toMatchObject({ status: 'won', gp: 1e9, n: 50 })
    expect(asked.size).toBe(50)
    expect(run().status).toBe('won')
  })

  it('leaving ends the run, and a run left open ends when the player comes back', () => {
    const { games, turn, docs, run } = setup()
    games.bil_start(turn())
    expect(games.bil_leave(turn())).toMatchObject({ status: 'left', gp: 0 })
    docs.delete('bil/p0')
    games.bil_start(turn())
    expect(games.bil_start(turn())).toMatchObject({ ended: { status: 'left' } })
    expect(run().status).toBe('left')
  })

  it('has enough sample questions for a whole run', () => {
    const bank = sampleQuestionBank()
    for (const tier of [1, 2, 3]) {
      expect(bank.filter((q) => q[3] === tier).length).toBeGreaterThanOrEqual(17)
    }
  })
})
