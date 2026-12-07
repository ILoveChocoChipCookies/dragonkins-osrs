// Examples of the game rules, in plain terms.
import { describe, expect, it } from 'vitest'
import { boardLayout, defaultLayout, markKey, randomLayout, scoreTeam } from './bingo.js'
import {
  BIL_LADDER,
  abandonRun,
  banked,
  pickQuestion,
  newQuestionHistory,
  safeWinnings,
} from './billionaire.js'
import { birthdayTitle } from './calendar.js'
import { hiscoreStandings } from './hiscores.js'
import { resolveMove } from './race.js'
import { RANKS, rankInfo } from './ranks.js'
import { dealTask, saysPoints } from './says.js'

describe('bingo', () => {
  const layout = defaultLayout()

  it('scores tiles by row, plus 5 for each completed line', () => {
    // The top board row is pool tiles 0–4 (1 point each).
    const marks = new Set([0, 1, 2, 3, 4].map((tile) => markKey(0, tile)))
    expect(scoreTeam(layout, marks, 0)).toMatchObject({ tiles: 5, bingos: 1, pts: 10 })
    expect(scoreTeam(layout, marks, 1)).toMatchObject({ tiles: 0, bingos: 0, pts: 0 })
  })

  it('uses the default layout when the saved one is broken', () => {
    expect(boardLayout([1, 2, 3])).toEqual(layout)
  })

  it('draws each board row from its difficulty band', () => {
    const random = randomLayout((n) => n - 1)
    expect(random).toHaveLength(25)
    expect(random.slice(0, 5).every((tile) => tile < 16)).toBe(true)
    expect(random.slice(20).every((tile) => tile >= 56)).toBe(true)
  })
})

describe('tile race', () => {
  const tile = (kind, extra = {}) => ({ label: kind, kind, n: 0, jump: 0, ...extra })
  const board = Array.from({ length: 16 }, () => tile('task'))
  board[3] = tile('skip', { n: 2 })
  board[8] = tile('task', { jump: 2 }) // a snake down to tile 2
  board[10] = tile('task', { jump: 15 }) // a ladder up to tile 15

  it('skips, slides down snakes and stops at ladders', () => {
    expect(resolveMove(board, 0, 3).to).toBe(6)
    expect(resolveMove(board, 4, 4)).toMatchObject({ to: 1 })
    expect(resolveMove(board, 6, 4).notes[0]).toContain('complete it to climb to tile 15')
  })

  it('never goes past the last tile', () => {
    expect(resolveMove(board, 14, 4).to).toBe(15)
  })
})

describe('Nella Says', () => {
  it('scores doing a task, refusing a trap, and getting it wrong', () => {
    expect(saysPoints({ tp: 3, trap: false }, 'do')).toBe(3)
    expect(saysPoints({ tp: 3, trap: false }, 'no')).toBe(-1)
    expect(saysPoints({ tp: 3, trap: true }, 'no')).toBe(1)
    expect(saysPoints({ tp: 3, trap: true }, 'do')).toBe(-2)
  })

  it("deals a task the player hasn't had and nobody else holds", () => {
    const tasks = ['a', 'b', 'c'].map((t) => ({ t, p: 1 }))
    const player = { task: 'a', used: ['b'] }
    const dealt = dealTask({ tasks, player, heldByOthers: new Set(), random: () => 0.9 })
    expect(dealt).toEqual({ task: 'c', tp: 1, trap: false })
  })
})

describe('Billionaire', () => {
  it('keeps the last safe point after a wrong answer', () => {
    expect(safeWinnings(9)).toBe(0)
    expect(safeWinnings(10)).toBe(BIL_LADDER[9])
    expect(safeWinnings(45)).toBe(BIL_LADDER[39])
  })

  it('pays the last rung reached when walking away', () => {
    expect(banked(0)).toBe(0)
    expect(banked(50)).toBe(1e9)
  })

  it('ends a run left open as "left" with the safe winnings', () => {
    expect(abandonRun({ status: 'playing', q: 12, gp: 99 }, 5)).toEqual({
      status: 'left',
      q: 12,
      gp: BIL_LADDER[9],
      end: 5,
    })
  })

  it("asks questions of the right tier, and doesn't repeat them", () => {
    const bank = [
      ['Q1', ['right', 'w1', 'w2', 'w3'], 0, 1, 'Bosses'],
      ['Q2', ['right', 'w1', 'w2', 'w3'], 0, 1, 'Skills'],
      ['Hard', ['right', 'w1', 'w2', 'w3'], 0, 3, 'Bosses'],
    ]
    const history = newQuestionHistory()
    const first = pickQuestion(bank, 0, history, () => 0)
    const second = pickQuestion(bank, 1, history, () => 0)
    expect(new Set([first.q, second.q])).toEqual(new Set(['Q1', 'Q2']))
    expect(first.opts[first.a]).toBe('right')
    expect(pickQuestion(bank, 40, history, () => 0).q).toBe('Hard')
  })
})

describe('ranks', () => {
  const member = (extra) => ({ n: 'X', j: '', e: 0, c: '', p: '', t: [], x: '', ...extra })

  it('is eligible for the highest ladder rank its events allow', () => {
    const info = rankInfo(member({ c: 'recruit', e: 6 }), null)
    expect(info.elig).toBe('sapphire')
    expect(info.next).toBe('ruby')
    expect(info.need).toBe(1)
  })

  it('falls back to the in-game role, then guest', () => {
    const wom = new Map([['x', { name: 'X', role: 'ruby', joined: '' }]])
    expect(rankInfo(member(), wom).cur).toBe('ruby')
    expect(rankInfo(member(), null).cur).toBe('guest')
    expect(RANKS.guest.kind).toBe('ladder')
  })
})

describe('hiscores', () => {
  it('gives 10, 7 and 5 points to the top three and 1 to everyone else', () => {
    const week = {
      type: 'botw',
      entries: ['a', 'b', 'c', 'd'].map((name, i) => ({ name, score: 10 - i })),
    }
    expect(hiscoreStandings([week]).map((r) => [r.name, r.pts])).toEqual([
      ['a', 10],
      ['b', 7],
      ['c', 5],
      ['d', 1],
    ])
  })
})

describe('calendar', () => {
  it('names the clan birthdays', () => {
    expect(birthdayTitle(2024)).toBe('Dragonkins founded')
    expect(birthdayTitle(2025)).toBe("Dragonkins' 1st birthday")
    expect(birthdayTitle(2026)).toBe("Dragonkins' 2nd birthday")
    expect(birthdayTitle(2035)).toBe("Dragonkins' 11th birthday")
  })
})
