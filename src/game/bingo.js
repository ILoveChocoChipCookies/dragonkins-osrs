// Bingo rules. The pool has 64 tiles in 8 difficulty rows of 8; the 5×5 board shows 25 of them.
import { secureRandomInt, shuffled } from '../lib/random.js'

/** The board before an admin saves board/config. */
export const DEFAULT_BINGO = {
  event: 'Dragonkins OSRS Bingo Event',
  teams: [
    { name: 'Team Dragon', color: '#d2483c' },
    { name: 'Team Wizard', color: '#4a7ad6' },
    { name: 'Team Goblin', color: '#4fa548' },
    { name: 'Team Knight', color: '#d9a52e' },
  ],
  tiles: [
    { icons: ['b00'], label: 'Brutus' },
    { icons: ['b01'], label: 'Wintertodt' },
    { icons: ['b02'], label: 'Tempoross' },
    { icons: ['b03'], label: 'Barrows' },
    { icons: ['b04', 'b05'], label: 'Obor & Bryophyta' },
    { icons: ['b06'], label: 'Deranged archaeologist' },
    { icons: ['b07'], label: 'Scurrius' },
    { icons: ['b08'], label: 'Shellbane Gryphon' },
    { icons: ['b09'], label: 'Barbarian Assault' },
    { icons: ['b10'], label: 'Amoxliatl' },
    { icons: ['b11'], label: 'The Hueycoatl' },
    { icons: ['b12'], label: 'Hespori' },
    { icons: ['b13'], label: 'Giant Mole' },
    { icons: ['b14', 'b15'], label: 'Crazy arch. & Chaos Fanatic' },
    { icons: ['b16'], label: 'Kraken' },
    { icons: ['b17'], label: 'Sarachnis' },
    { icons: ['b18'], label: 'King Black Dragon' },
    { icons: ['b19'], label: 'Zalcano' },
    { icons: ['b20'], label: 'Thermy smoke devil' },
    { icons: ['b21'], label: 'The Mimic' },
    { icons: ['b22'], label: 'Royal Titans' },
    { icons: ['b23'], label: 'Moons of Peril' },
    { icons: ['b24'], label: 'Mad Angel' },
    { icons: ['b25'], label: 'GWD bosses (Teams)' },
    { icons: ['b26'], label: 'Scorpia' },
    { icons: ['b27'], label: 'Chaos Elemental' },
    { icons: ['b28'], label: "Vet'ion and Calvar'ion" },
    { icons: ['b29'], label: 'Venenatis and Spindel' },
    { icons: ['b30'], label: 'Callisto and Artio' },
    { icons: ['b31'], label: 'Dagannoth Kings' },
    { icons: ['b32'], label: 'Grotesque Guardians' },
    { icons: ['b33'], label: 'Skotizo' },
    { icons: ['b34'], label: 'TzTok-Jad' },
    { icons: ['b35'], label: 'Demonic gorillas' },
    { icons: ['b36'], label: 'Tormented Demons' },
    { icons: ['b37'], label: 'The Gauntlet' },
    { icons: ['b38'], label: 'Abyssal Sire' },
    { icons: ['b39'], label: 'Cerberus' },
    { icons: ['b40'], label: 'Araxxor' },
    { icons: ['b41'], label: 'Alchemical Hydra' },
    { icons: ['b42'], label: 'Corporeal Beast' },
    { icons: ['b43'], label: 'Kalphite Queen' },
    { icons: ['b44'], label: 'Zilyana (Solo)' },
    { icons: ['b45'], label: "K'ril (Solo)" },
    { icons: ['b46'], label: 'Zulrah' },
    { icons: ['b47'], label: 'Vorkath' },
    { icons: ['b48'], label: 'Phantom Muspah' },
    { icons: ['b49'], label: 'Duke Sucellus' },
    { icons: ['b50'], label: 'Maggot King' },
    { icons: ['b51'], label: 'The Corrupted Gauntlet' },
    { icons: ['b52'], label: 'The Whisperer' },
    { icons: ['b53'], label: 'The Leviathan' },
    { icons: ['b54'], label: 'Vardorvis' },
    { icons: ['b55'], label: 'Nex (Small teams)' },
    { icons: ['b56'], label: 'Yama' },
    { icons: ['b57'], label: 'Tombs of Amascut (300+)' },
    { icons: ['b58'], label: 'Chambers of Xeric' },
    { icons: ['b59'], label: "Nightmare & Phosani's" },
    { icons: ['b60'], label: 'Demonic Brutus' },
    { icons: ['b61'], label: 'Doom of Mokhaiotl' },
    { icons: ['b62'], label: 'The Fractured Archive' },
    { icons: ['b63'], label: 'Theatre of Blood' },
    { icons: ['b64'], label: 'Sol Heredit' },
    { icons: ['b65'], label: 'TzKal-Zuk' },
  ],
}

/** Points for a pool tile: 1 in the first row, then 1.5 more for each harder row. */
export const tilePoints = (tile) => 1 + 1.5 * Math.floor(tile / 8)

/** Points for each completed line (row, column or diagonal) on the 5×5 board. */
export const LINE_POINTS = 5

/** Which pool rows each board row is drawn from, top to bottom. */
export const LAYOUT_BANDS = [[0, 1], [2, 3], [4], [5, 6], [7]]

/** The 12 lines of the 5×5 board, as board positions 0–24. */
export const BOARD_LINES = (() => {
  const lines = []
  for (let i = 0; i < 5; i++) {
    lines.push([0, 1, 2, 3, 4].map((j) => i * 5 + j))
    lines.push([0, 1, 2, 3, 4].map((j) => j * 5 + i))
  }
  lines.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20])
  return lines
})()

/** The id of a stamp: team 2 on pool tile 17 is "2-17" (the marks/2-17 document). */
export const markKey = (team, tile) => `${team}-${tile}`

/** The first five tiles of each band's first row. */
export function defaultLayout() {
  return LAYOUT_BANDS.flatMap((band) => [0, 1, 2, 3, 4].map((col) => band[0] * 8 + col))
}

/** 25 different pool tiles (0–63). */
export function isValidLayout(layout) {
  return (
    Array.isArray(layout) &&
    layout.length === 25 &&
    layout.every((n) => Number.isInteger(n) && n >= 0 && n < 64) &&
    new Set(layout).size === 25
  )
}

/** The saved layout (board/config.layout) when it is valid, otherwise the default. */
export const boardLayout = (saved) => (isValidLayout(saved) ? saved : defaultLayout())

/** A new board: five random tiles from each band. */
export function randomLayout(randomInt = secureRandomInt) {
  return LAYOUT_BANDS.flatMap((band) => {
    const pool = band.flatMap((row) => [0, 1, 2, 3, 4, 5, 6, 7].map((col) => row * 8 + col))
    return shuffled(pool, randomInt).slice(0, 5)
  })
}

/**
 * A team's score on the board. `marks` is the set of stamp ids ("team-tile").
 * Returns the tiles stamped, completed lines, points, and the pool tiles in completed lines.
 */
export function scoreTeam(layout, marks, team) {
  const stamped = (tile) => marks.has(markKey(team, tile))
  let tiles = 0
  let tilePts = 0
  for (const tile of layout) {
    if (stamped(tile)) {
      tiles++
      tilePts += tilePoints(tile)
    }
  }
  const done = BOARD_LINES.map((line) => line.map((pos) => layout[pos])).filter((line) =>
    line.every(stamped),
  )
  return {
    tiles,
    bingos: done.length,
    pts: tilePts + LINE_POINTS * done.length,
    inline: new Set(done.flat()),
  }
}
