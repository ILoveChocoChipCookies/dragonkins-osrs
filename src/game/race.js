// Tile Race rules. The board is 16–64 tiles in rows of 8, snaking up the screen. Players roll a
// four-sided die; special tiles move them on or back, and `jump` turns a tile into a snake or ladder.
import { bossIconList } from './bosses.js'
import { secureRandomInt } from '../lib/random.js'

export const RACE_COLORS = ['blue', 'yellow', 'purple', 'red', 'green', 'white', 'orange']

/** task: complete it to move on; skip/back: move n tiles; restart: back to tile 1; repeat: do it again. */
export const RACE_TILE_KINDS = ['task', 'repeat', 'skip', 'back', 'restart']

/** The board before an admin saves board/race. */
export const RACE_DEFAULT_TILES = [
  {
    label: 'Boss tile',
    color: 'white',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  {
    label: 'Boss tile',
    color: 'yellow',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: 'Boss tile',
    color: 'yellow',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 10,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: 'Start Over',
    color: 'red',
    kind: 'restart',
    n: 0,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: 'Repeat last tile',
    color: 'purple',
    kind: 'repeat',
    n: 0,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: 'Boss tile',
    color: 'yellow',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: 'Complete any 2 previous tiles',
    color: 'red',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 7, tier: -1 },
  {
    label: 'Boss tile',
    color: 'yellow',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  {
    label: 'Boss tile',
    color: 'blue',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 19,
    tier: -1,
  },
  {
    label: 'Skip 2 tiles',
    color: 'purple',
    kind: 'skip',
    n: 2,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: 'Boss tile',
    color: 'yellow',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 14,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: '1 level in RC / Agility',
    color: 'red',
    kind: 'task',
    n: 0,
    icon: '',
    drops: ['Runecraft level', 'Agility level'],
    jump: 0,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: 'Boss tile',
    color: 'yellow',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 27,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: 'Back 2 tiles',
    color: 'purple',
    kind: 'back',
    n: 2,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: 'Boss tile',
    color: 'yellow',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 21,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: 'Boss tile',
    color: 'yellow',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  {
    label: 'Clue worth over 500k',
    color: 'green',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  {
    label: 'Boss tile',
    color: 'yellow',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  {
    label: 'Boss tile',
    color: 'blue',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 35,
    tier: -1,
  },
  {
    label: 'Repeat last tile',
    color: 'purple',
    kind: 'repeat',
    n: 0,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: 'Boss tile',
    color: 'yellow',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 30,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  { label: 'Jar Drop', color: 'red', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: 'Boss tile',
    color: 'yellow',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 43,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: 'Skip 2 tiles',
    color: 'purple',
    kind: 'skip',
    n: 2,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: 'Boss tile',
    color: 'yellow',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: 'Back 2 tiles',
    color: 'purple',
    kind: 'back',
    n: 2,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  {
    label: 'Boss tile',
    color: 'blue',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 39,
    tier: -1,
  },
  {
    label: 'Boss tile',
    color: 'yellow',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
  { label: 'Boss tile', color: 'blue', kind: 'task', n: 0, icon: '', drops: [], jump: 0, tier: -1 },
  {
    label: 'Boss tile',
    color: 'white',
    kind: 'task',
    n: 0,
    icon: '',
    drops: [],
    jump: 0,
    tier: -1,
  },
]

/** A team's state before its race/t{N} document exists. */
export const emptyRaceTeam = () => ({ pos: 0, finished: false, finishedAt: 0, log: [] })

/** The race's own players, or the bingo teams when it has none. */
export const racePlayers = (race, bingoTeams) => (race.players?.length ? race.players : bingoTeams)

/** Grid row (1 = top) and column (1–8) of tile `index` on a board of `tileCount` tiles. */
export function tilePosition(index, tileCount) {
  const row = Math.floor(index / 8)
  const col = index % 8
  return { row: tileCount / 8 - row, col: (row % 2 ? 7 - col : col) + 1 }
}

/** Where a ladder on tile `index` leads (0-based), or -1 if it isn't a ladder. */
export function ladderTarget(tiles, index) {
  const tile = tiles[index]
  return tile && tile.jump && tile.jump - 1 > index ? tile.jump - 1 : -1
}

export const rollD4 = (randomInt = secureRandomInt) => 1 + randomInt(4)

/**
 * Where a roll from tile `from` ends up, following skips, backs, restarts and snakes (at most six in
 * a row). Ladders don't move you: you must complete the tile to climb. Returns { to, notes }.
 */
export function resolveMove(tiles, from, roll) {
  const last = tiles.length - 1
  let to = Math.min(last, from + (roll || 1))
  const notes = []
  for (let k = 0; k < 6 && to <= last; k++) {
    const tile = tiles[to]
    if (tile.kind === 'skip') {
      const n = tile.n || 2
      notes.push(`landed on ${tile.label}, skipped ${n} tiles`)
      to = Math.min(last, to + n + 1)
    } else if (tile.kind === 'back') {
      const n = tile.n || 2
      notes.push(`landed on ${tile.label}, went back ${n}`)
      to = Math.max(0, to - n)
    } else if (tile.kind === 'restart') {
      notes.push(`landed on ${tile.label}, back to tile 1`)
      to = 0
    } else if (tile.jump && tile.jump - 1 < to) {
      const target = tile.jump - 1
      notes.push(`slid down a snake from tile ${to + 1} to tile ${target + 1}`)
      to = target
    } else if (tile.jump && tile.jump - 1 > to) {
      notes.push(`reached a ladder on tile ${to + 1}: complete it to climb to tile ${tile.jump}`)
      break
    } else break
  }
  return { to: Math.min(last, to), notes }
}

/**
 * A new board from the bingo pool: every plain task tile (not red or green) gets a bingo tile of
 * about the same difficulty, never the same one twice.
 */
export function randomRaceTiles(raceTiles, bingoTiles, randomInt = secureRandomInt) {
  const tiles = raceTiles.map((tile) => ({ ...tile }))
  const used = new Set()
  tiles.forEach((tile, i) => {
    if (tile.kind !== 'task' || tile.color === 'red' || tile.color === 'green') return
    const tier = Math.min(7, Math.floor((i * 8) / tiles.length))
    const pool = []
    for (let d = 0; d < 8 && !pool.length; d++) {
      for (const row of new Set([tier - d, tier + d])) {
        if (row < 0 || row > 7) continue
        for (let k = 0; k < 8; k++) if (!used.has(row * 8 + k)) pool.push(row * 8 + k)
      }
    }
    if (!pool.length) return
    const pick = pool[randomInt(pool.length)]
    used.add(pick)
    const bingo = bingoTiles[pick]
    tiles[i] = {
      ...tile,
      label: (bingo.label || 'Boss').slice(0, 40),
      icon: bossIconList(bingo.icons)[0],
      drops: (bingo.drops || []).slice(0, 30),
      tier: Math.floor(pick / 8),
      color: i === 0 || i === tiles.length - 1 ? 'white' : i % 2 ? 'yellow' : 'blue',
    }
  })
  return tiles
}

/**
 * Race standings: finished teams first (earliest first), then by position, then whoever got there
 * first. `teams` maps a player index to its race/t{N} state.
 */
export function raceStandings(players, teams) {
  const lastMove = (state) => state.log.at(-1)?.at || 0
  return players
    .map((player, index) => ({ player, index, ...(teams[index] || emptyRaceTeam()) }))
    .sort(
      (a, b) =>
        b.finished - a.finished ||
        (a.finished && b.finished ? a.finishedAt - b.finishedAt : 0) ||
        b.pos - a.pos ||
        lastMove(a) - lastMove(b),
    )
}
