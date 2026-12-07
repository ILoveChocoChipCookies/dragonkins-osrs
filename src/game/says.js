// Nella Says rules. Each player is dealt a task; about a quarter of deals are traps ("Nella didn't
// say…"). Doing a real task scores its points (1–3); refusing a trap scores 1.

/** The built-in tasks, used until an admin saves a list: [text, points]. */
export const SAYS_TASKS = [
  ['Kill 10 chickens in Lumbridge', 1],
  ['Catch 20 raw shrimp', 1],
  ['Chop 50 logs of any kind', 1],
  ['Bury 25 bones', 1],
  ['Light 20 fires', 1],
  ['Mine 30 iron ore', 1],
  ['Cook 30 pieces of food', 1],
  ["Pick 10 flax in Seers' Village", 1],
  ['Steal from a market stall 20 times', 1],
  ['Kill 5 cows and bank the cowhides', 1],
  ['Craft 100 runes of any kind', 1],
  ['Do one lap of any rooftop agility course', 1],
  ['Fletch 50 arrow shafts', 1],
  ['Smith 10 items at any anvil', 1],
  ['Kill 3 Moss Giants', 1],
  ['Kill a Hill Giant', 1],
  ['Get a beginner clue scroll from any source', 1],
  ['Do the Dance emote at the Grand Exchange', 1],
  ['Type "All hail Nella" in the clan chat', 1],
  ['Take a screenshot with a clanmate and post it in the Discord', 1],
  ['Bow to a clanmate at the Grand Exchange', 1],
  ['Trade a clanmate a cabbage', 1],
  ["Wear a chef's hat and cook something in the Lumbridge Castle kitchen", 1],
  ['Do the Jig emote on the roof of Lumbridge Castle', 1],
  ['Buy a beer at the Rising Sun Inn and do the Cheer emote', 1],
  ['Teleport to Varrock and shout "Dragonkins!" in public chat', 1],
  ['Take a screenshot standing next to a dragon', 1],
  ['Catch 3 implings of any kind', 1],
  ['Complete a game of Wintertodt with 500+ points', 2],
  ['Complete a Tempoross game', 2],
  ['Open a Barrows chest', 2],
  ['Complete a medium clue scroll', 2],
  ['Kill Obor or Bryophyta', 2],
  ['Kill 25 monsters on a Slayer task', 2],
  ["Make a sword at the Giants' Foundry", 2],
  ['Win a game of Castle Wars', 2],
  ['Complete a Guardians of the Rift game', 2],
  ['Kill the Giant Mole', 2],
  ['Kill Scurrius', 2],
  ['Gain 25,000 XP in any skill', 2],
  ['Complete floor 2 of the Hallowed Sepulchre', 2],
  ['Kill Sarachnis', 2],
  ['Complete a Volcanic Mine game', 2],
  ['Do 10 laps of any rooftop agility course', 2],
  ['Kill 10 blue dragons', 2],
  ['Complete a Mahogany Homes contract', 2],
  ['Track and harvest a Herbiboar', 2],
  ['Kill Brutus', 2],
  ['Complete a game of Pest Control', 2],
  ['Kill a Dagannoth King', 2],
  ['Kill Bryophyta and Obor back to back', 2],
  ['Kill the Royal Titans', 3],
  ['Kill Yama', 3],
  ['Complete a Chambers of Xeric raid', 3],
  ['Complete a Theatre of Blood raid (any mode)', 3],
  ['Complete a Tombs of Amascut raid at 150+ invocation', 3],
  ['Kill Zulrah', 3],
  ['Complete a hard clue scroll', 3],
  ['Complete the Corrupted Gauntlet', 3],
  ['Kill Vorkath', 3],
  ['Kill Phantom Muspah', 3],
  ['Kill the Kalphite Queen', 3],
  ['Kill Duke Sucellus', 3],
  ['Kill Cerberus', 3],
  ['Gain 100,000 XP in any skill', 3],
  ['Kill a wilderness boss', 3],
  ['Complete an elite clue scroll', 3],
  ['Kill any God Wars Dungeon boss', 3],
  ["Kill The Nightmare or Phosani's Nightmare", 3],
  ['Kill 5 Tormented Demons', 3],
  ['Kill Araxxor', 3],
]

export const SAYS_TRAP_CHANCE = 0.25

export const defaultSaysTasks = () => SAYS_TASKS.map(([t, p]) => ({ t, p }))

/** Points for a task: a whole number from 1 to 3. */
export const taskPoints = (value) => Math.max(1, Math.min(3, Math.round(+value) || 1))

/** A player's state before their says/p{N} document exists. */
export const emptySaysPlayer = () => ({ task: '', tp: 1, trap: false, score: 0, used: [], log: [] })

/** The tasks other players hold right now, which nobody else may be dealt. */
export function tasksHeldByOthers(playerCount, states, index) {
  const held = []
  for (let k = 0; k < playerCount; k++) {
    if (k !== index && states[k]?.task) held.push(states[k].task)
  }
  return new Set(held)
}

/**
 * A new task for a player: one they haven't had that nobody else holds; failing that, any task
 * nobody else holds; failing that, any task. Returns { task, tp, trap }.
 */
export function dealTask({ tasks, player, heldByOthers, extraUsed = [], random = Math.random }) {
  const used = new Set([...player.used, ...extraUsed, player.task])
  let pool = tasks.filter((x) => !used.has(x.t) && !heldByOthers.has(x.t))
  if (!pool.length) pool = tasks.filter((x) => !heldByOthers.has(x.t) && x.t !== player.task)
  if (!pool.length) pool = tasks
  const pick = pool[Math.floor(random() * pool.length)]
  return { task: pick.t, tp: pick.p, trap: random() < SAYS_TRAP_CHANCE }
}

/** Points for doing ("do") or refusing ("no") a dealt task. */
export function saysPoints(dealt, action) {
  if (dealt.trap) return action === 'no' ? 1 : -2
  return action === 'do' ? dealt.tp : -1
}

/** Players by score, highest first; ties keep list order. */
export function saysStandings(players, states) {
  return players
    .map((player, index) => ({ player, index, ...(states[index] || emptySaysPlayer()) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
}
