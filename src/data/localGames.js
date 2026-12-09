// The local copy's stand-in for the game functions in supabase/*.sql, so the games can be tested on
// localhost. It follows the same rules. The private parts (the question on screen and its answer)
// stay in memory here, as the database keeps them where visitors can't read them.
import {
  BIL_LADDER,
  BIL_QUESTION_COUNT,
  banked,
  newQuestionHistory,
  pickQuestion,
  safeWinnings,
} from '../game/billionaire.js'
import { secureRandomInt, shuffled } from '../lib/random.js'
import { cleanBilBoard, cleanBilRun } from './schema.js'

/** Seconds of grace the server allows after the timer, for the curtains and a slow connection. */
export const BIL_GRACE_SECONDS = 4

/** Made-up questions for testing. The real bank is only in the database. */
export function sampleQuestionBank() {
  const bank = []
  ;['easy', 'medium', 'hard'].forEach((level, t) => {
    for (let i = 1; i <= 40; i++) {
      bank.push([
        `Sample ${level} question ${i}: which answer is right?`,
        ['The right answer', 'Wrong answer A', 'Wrong answer B', 'Wrong answer C'],
        0,
        t + 1,
        `Sample topic ${(i % 4) + 1}`,
      ])
    }
  })
  return bank
}

/** A refusal, shaped like the live store's: `reason` is the code, `message` is for the player. */
const refuse = (reason, message) => ({ code: 'game', reason, message })

/**
 * The game functions, working on the local documents. `get(path)` reads a document and
 * `put(path, data)` writes one. Returns { bil_start, bil_question, … }, each taking the same
 * arguments object as the database function.
 */
export function createLocalGames({
  get,
  put,
  now = Date.now,
  bank = sampleQuestionBank(),
  randomInt = secureRandomInt,
} = {}) {
  const turns = new Map()

  function check(p, pw) {
    const board = cleanBilBoard(get('board/bil'))
    if (!board.live) throw refuse('bil:closed', "The game show isn't live right now.")
    const player = board.players[p]
    if (!player) throw refuse('bil:player', "That player isn't in the show.")
    if (!player.pw || pw !== player.pw) {
      throw refuse('bil:password', 'Wrong password. Pick your name again.')
    }
    return board
  }

  const runOf = (p) => {
    const data = get('bil/p' + p)
    return data === undefined ? null : cleanBilRun(data)
  }

  function ask(p, board) {
    const t = turns.get(p)
    const run = runOf(p)
    if (!t || !run || run.status !== 'playing') throw refuse('bil:over', 'This run is over.')
    if (!t.open) {
      const pick = pickQuestion(bank, run.q, t.history, randomInt)
      Object.assign(t, {
        q: pick.q,
        opts: pick.opts,
        correct: pick.a,
        topic: pick.topic,
        askedAt: now(),
        extra: 0,
        removed: [],
        open: true,
      })
    }
    return {
      q: t.q,
      opts: [...t.opts],
      topic: t.topic,
      n: run.q,
      removed: [...t.removed],
      ff: t.ff,
      tt: t.tt,
      life: run.life,
      left_ms: Math.max(0, (board.time + t.extra) * 1000 - (now() - t.askedAt)),
    }
  }

  function finish(p, status) {
    const t = turns.get(p)
    if (t) t.open = false
    const run = runOf(p)
    if (!run || run.status !== 'playing') return run
    const next = { ...run, status, gp: safeWinnings(run.q), end: now() }
    put('bil/p' + p, next)
    return next
  }

  return {
    bil_start({ p, pw }) {
      const board = check(p, pw)
      const run = runOf(p)
      if (run?.status === 'playing') return { ended: finish(p, 'left') }
      if (run) throw refuse('bil:played', "You've already played. Ask an admin to reset your run.")
      put('bil/p' + p, { status: 'playing', q: 0, gp: 0, at: now(), end: 0, life: 1, log: [] })
      turns.set(p, {
        history: newQuestionHistory(),
        ff: true,
        tt: true,
        open: false,
        extra: 0,
        removed: [],
      })
      return ask(p, board)
    },

    bil_question({ p, pw }) {
      return ask(p, check(p, pw))
    },

    bil_lifeline({ p, pw, kind }) {
      check(p, pw)
      const t = turns.get(p)
      if (!t?.open) throw refuse('bil:over', "There's no question to use it on.")
      if (kind === '5050' && t.ff) {
        t.ff = false
        t.removed = shuffled(
          [0, 1, 2, 3].filter((k) => k !== t.correct),
          randomInt,
        ).slice(0, 2)
        return { removed: [...t.removed] }
      }
      if (kind === 'time' && t.tt) {
        t.tt = false
        t.extra += 5
        return { extra: 5 }
      }
      throw refuse('bil:lifeline', 'That lifeline is used up.')
    },

    bil_answer({ p, pw, k }) {
      const board = check(p, pw)
      const t = turns.get(p)
      const run = runOf(p)
      if (!t?.open || !run || run.status !== 'playing') {
        throw refuse('bil:over', 'This question was already answered.')
      }
      if (!Number.isInteger(k) || k < -1 || k > 3 || t.removed.includes(k)) {
        throw refuse('bil:answer', "That answer isn't available.")
      }
      const late = k < 0 || now() - t.askedAt > (board.time + t.extra + BIL_GRACE_SECONDS) * 1000
      const ok = !late && k === t.correct
      let { q: n, life } = run
      let status = 'playing'
      let gp
      if (ok) {
        n++
        if (n >= BIL_QUESTION_COUNT) {
          status = 'won'
          gp = 1e9
        } else gp = BIL_LADDER[n - 1]
      } else if (life > 0) {
        life = 0
        gp = banked(n)
      } else {
        status = late ? 'timeout' : 'lost'
        gp = safeWinnings(n)
      }
      put('bil/p' + p, {
        ...run,
        status,
        q: n,
        gp,
        life,
        end: status === 'playing' ? 0 : now(),
        log: [...run.log, { q: t.q.slice(0, 200), a: t.opts[t.correct].slice(0, 80), ok }].slice(
          -60,
        ),
      })
      t.open = false
      return { ok, late, correct: t.correct, status, n, gp, life }
    },

    bil_leave({ p, pw }) {
      check(p, pw)
      return finish(p, 'left')
    },
  }
}
