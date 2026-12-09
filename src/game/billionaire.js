// Who Wants to Be a Billionaire rules. 50 questions climb a money ladder to 1,000,000,000 gp.
// On the live site the database runs the game (supabase/billionaire.sql) from its private question
// bank; these rules are its JavaScript twin, used by the local copy (data/localGames.js) and the
// page. A bank is a list of [question, [right answer, 3 wrong], id?, tier 1–3, topic].
import { secureRandomInt, shuffled } from '../lib/random.js'

export const BIL_LADDER = [
  12000, 15000, 20000, 25000, 30000, 40000, 50000, 60000, 75000, 100000, 120000, 150000, 200000,
  250000, 300000, 400000, 500000, 600000, 750000, 1000000, 1200000, 1500000, 2000000, 2500000,
  3000000, 4000000, 5000000, 6000000, 7500000, 10000000, 12000000, 15000000, 20000000, 25000000,
  30000000, 40000000, 50000000, 60000000, 75000000, 100000000, 120000000, 150000000, 200000000,
  250000000, 300000000, 400000000, 500000000, 600000000, 750000000, 1000000000,
]

/** After passing these questions (0-based), a wrong answer still pays that rung. */
export const BIL_SAFE_POINTS = [9, 19, 29, 39]

export const BIL_QUESTION_COUNT = BIL_LADDER.length

/** Seconds per question an admin can choose. */
export const BIL_TIMES = [5, 10, 15, 20, 30]

export const BIL_COLORS = [
  '#e0565b',
  '#5a9ce8',
  '#4fbf6a',
  '#f0c23c',
  '#c77dff',
  '#ff8a3d',
  '#2fc7b0',
  '#ff7ab8',
  '#8aa0b8',
  '#a3e635',
]

export const bilPlayerColor = (index) => BIL_COLORS[index % BIL_COLORS.length]

/** Drops malformed questions from the bank file. */
export const cleanQuestionBank = (bank) =>
  bank.filter((q) => Array.isArray(q) && q.length >= 4 && Array.isArray(q[1]) && q[1].length === 4)

/** Difficulty for question `number` (0-based): tier 1 for the first 17, then 2, then 3. */
export const questionTier = (number) => (number < 17 ? 1 : number < 34 ? 2 : 3)

/** What a run has asked so far: the question texts, and the topic of the last one. */
export const newQuestionHistory = () => ({ asked: new Set(), lastTopic: undefined })

/**
 * Picks question `number` (0-based): one of the right tier not yet asked, from a topic other than
 * the last one (topics weighted by the square root of their size), with the answers shuffled.
 * Updates `history`. Returns { q, opts, a, topic }, where `a` is the index of the right answer.
 */
export function pickQuestion(bank, number, history, randomInt = secureRandomInt) {
  const tier = questionTier(number)
  let pool = bank.filter((q) => q[3] === tier && !history.asked.has(q[0]))
  if (!pool.length) pool = bank.filter((q) => q[3] === tier)
  const byTopic = {}
  for (const q of pool) (byTopic[q[4] || 'General'] ||= []).push(q)
  let topics = Object.keys(byTopic)
  if (topics.length > 1) topics = topics.filter((t) => t !== history.lastTopic)
  const weights = topics.map((t) => Math.sqrt(byTopic[t].length))
  const total = weights.reduce((x, y) => x + y, 0)
  let r = (randomInt(1e6) / 1e6) * total
  let ti = 0
  while (ti < topics.length - 1 && (r -= weights[ti]) > 0) ti++
  const list = byTopic[topics[ti]]
  const q = list[randomInt(list.length)]
  history.asked.add(q[0])
  history.lastTopic = topics[ti]
  const order = shuffled([0, 1, 2, 3], randomInt)
  return { q: q[0], opts: order.map((k) => q[1][k]), a: order.indexOf(0), topic: q[4] }
}

/** Winnings after a wrong answer with `answered` questions right: the last safe point passed. */
export function safeWinnings(answered) {
  let gp = 0
  for (const k of BIL_SAFE_POINTS) if (answered > k) gp = BIL_LADDER[k]
  return gp
}

/** Winnings when walking away (or while playing) with `answered` questions right. */
export const banked = (answered) => (answered ? BIL_LADDER[answered - 1] : 0)

/** A run left "playing" when its page closed ends as "left", keeping the safe winnings. */
export const abandonRun = (run, now = Date.now()) => ({
  ...run,
  status: 'left',
  gp: safeWinnings(run.q),
  end: now,
})
