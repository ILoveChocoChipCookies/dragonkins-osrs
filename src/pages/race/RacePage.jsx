import { useState } from 'react'
import { Link } from 'react-router'
import { useAdmin } from '../../auth/admin.js'
import SymbolPicker from '../../components/SymbolPicker.jsx'
import TeamHelm from '../../components/TeamHelm.jsx'
import UnlockDialog from '../../components/UnlockDialog.jsx'
import { UNLOCK_LOOKS } from '../../components/unlockLooks.js'
import { useCollection, useDoc, useStore } from '../../data/hooks.js'
import { saveDoc } from '../../data/save.js'
import {
  cleanBoardConfig,
  cleanNumberedDocs,
  cleanRaceBoard,
  cleanRaceTeam,
  cleanTeamIcons,
} from '../../data/schema.js'
import {
  emptyRaceTeam,
  ladderTarget,
  racePlayers,
  raceStandings,
  randomRaceTiles,
  resolveMove,
  rollD4,
} from '../../game/race.js'
import { useClanSymbolsShown, symbolFor } from '../../lib/clanSymbols.js'
import { isUnlocked } from '../../lib/passwords.js'
import RaceBoard from './RaceBoard.jsx'
import {
  ConfirmDialog,
  DoneDialog,
  RacePlayersDialog,
  RollDialog,
  TileDialog,
} from './RaceDialogs.jsx'

const raceTeams = (docs) => cleanNumberedDocs(docs, 't', cleanRaceTeam)
const TIERS = ['Easy', 'Medium', 'Hard', 'Elite']

function readMe() {
  try {
    const v = localStorage.getItem('raceMe')
    return v !== null && +v >= 0 && +v < 20 ? +v : -1
  } catch {
    return -1
  }
}
function rememberMe(i) {
  try {
    localStorage.setItem('raceMe', String(i))
  } catch {
    // Private browsing: the team is asked for again next time.
  }
}

function LogLine({ tm, l }) {
  return (
    <>
      <b style={{ '--c': tm.color }}>{tm.name}</b>{' '}
      {l.admin
        ? 'moved by an admin to'
        : l.fin
          ? 'finished the race!'
          : `completed tile ${l.from + 1}${l.drop ? ` with ${l.drop}` : ''}${l.roll ? `, rolled ${l.roll}` : ''}, now on`}{' '}
      {l.fin ? '' : `tile ${l.to + 1}`}
      {l.note && (
        <>
          <br />
          <span>{l.note}</span>
        </>
      )}
    </>
  )
}

/** A team's race document after an admin moves it to tile `value` (or "fin" for finished). */
function movedByAdmin(m, value, last) {
  const now = Date.now()
  const fin = value === 'fin'
  const to = fin ? last : +value
  return {
    pos: to,
    finished: fin,
    finishedAt: fin ? now : 0,
    log: [...m.log, { from: m.pos, to, drop: '', note: '', at: now, admin: true }].slice(-80),
  }
}

export default function RacePage() {
  const store = useStore()
  const { isAdmin } = useAdmin()
  const race = useDoc('board/race', cleanRaceBoard)
  const config = useDoc('board/config', cleanBoardConfig)
  const teams = useCollection('race', raceTeams)
  const icons = useCollection('teamicons', cleanTeamIcons)
  const symbolsShown = useClanSymbolsShown()
  const ownPlayers = race.players.length > 0
  const players = racePlayers(race, config.teams)
  const tiles = race.tiles
  const last = tiles.length - 1
  const on = race.live

  const [chosen, setChosen] = useState(readMe)
  const [message, setMessage] = useState('')
  const [editing, setEditing] = useState(false)
  const [dialog, setDialog] = useState(null)
  const [roll, setRoll] = useState(null)

  const game = ownPlayers ? 'race' : 'bingo'
  const unlocked = (i) => isUnlocked(game, i, players[i]?.pw)
  const me = chosen >= 0 && chosen < players.length && unlocked(chosen) ? chosen : -1
  const stateOf = (k) => teams[k] || emptyRaceTeam()
  const symbolOf = (k) => symbolFor(icons, (ownPlayers ? 'r' : 't') + k)

  async function saveTeam(k, next) {
    const ok = await saveDoc(store, 'race/t' + k, next)
    if (!ok) setMessage("That move didn't save. Try again.")
    return ok
  }
  async function saveRace(next) {
    const ok = await saveDoc(store, 'board/race', {
      live: next.live,
      tiles: next.tiles,
      players: next.players,
    })
    if (!ok) setMessage('Only admins can change the race.')
    return ok
  }

  function select(i) {
    setChosen(i)
    rememberMe(i)
  }
  function choose(i) {
    if (unlocked(i)) return select(i)
    setDialog({ unlock: i })
  }

  function currentTile(m) {
    const t = tiles[m.pos]
    const prev = m.pos > 0 ? tiles[m.pos - 1] : null
    return { t, prev, repeat: t.kind === 'repeat' && prev }
  }

  function openDone() {
    if (!on || me < 0) return
    const m = stateOf(me)
    const { t, prev, repeat } = currentTile(m)
    const ladder = ladderTarget(tiles, m.pos)
    setDialog({
      done: {
        title: `Tile ${m.pos + 1}: ${repeat ? 'Repeat ' + prev.label : t.label}`,
        text:
          m.pos === last
            ? 'This is the last tile. Marking it done finishes the race for you.'
            : ladder >= 0
              ? `This tile has a ladder. After you confirm, you climb to tile ${ladder + 1} instead of rolling.`
              : 'After you confirm, you roll a 4-sided dice and moves forward 1 to 4 tiles.',
        drops: repeat ? prev.drops : t.drops,
      },
    })
  }

  async function markDone(drop) {
    const k = me
    const m = stateOf(k)
    const now = Date.now()
    if (m.pos === last) {
      await saveTeam(k, {
        pos: last,
        finished: true,
        finishedAt: now,
        log: [...m.log, { from: last, to: last, drop, note: '', at: now, fin: true }].slice(-80),
      })
      setMessage('You finished the race!')
      return
    }
    const ladder = ladderTarget(tiles, m.pos)
    if (ladder >= 0) {
      const from = m.pos
      const ok = await saveTeam(k, {
        pos: ladder,
        finished: false,
        finishedAt: 0,
        log: [
          ...m.log,
          {
            from,
            to: ladder,
            drop,
            roll: 0,
            note: `completed the ladder tile and climbed from tile ${from + 1} to tile ${ladder + 1}`,
            at: now,
          },
        ].slice(-80),
      })
      if (ok) setMessage(`Ladder climbed! Now on tile ${ladder + 1}.`)
      return
    }
    const value = rollD4()
    const move = resolveMove(tiles, m.pos, value)
    const from = m.pos
    setRoll({
      n: now,
      value,
      from,
      to: move.to,
      label: tiles[move.to].label,
      notes: move.notes,
    })
    const ok = await saveTeam(k, {
      pos: move.to,
      finished: false,
      finishedAt: 0,
      log: [
        ...m.log,
        { from, to: move.to, drop, roll: value, note: move.notes.join('; '), at: now },
      ].slice(-80),
    })
    if (!ok) return setRoll(null)
    setMessage(`Rolled ${value}. Now on tile ${move.to + 1}.`)
  }

  async function undo() {
    const m = stateOf(me)
    const l = m.log.at(-1)
    if (!l) return
    if (
      await saveTeam(me, { pos: l.from, finished: false, finishedAt: 0, log: m.log.slice(0, -1) })
    )
      setMessage('Last move undone.')
  }

  function adminMove(k, value) {
    saveTeam(k, movedByAdmin(stateOf(k), value, last))
  }

  async function reset() {
    for (let i = 0; i < players.length; i++) {
      await saveDoc(store, 'race/t' + i, emptyRaceTeam())
    }
    setMessage('Race reset.')
  }

  const standings = raceStandings(players, teams)
  const log = []
  players.forEach((tm, i) => stateOf(i).log.forEach((l) => log.push({ tm, l })))
  log.sort((a, b) => b.l.at - a.l.at)
  const mine = me >= 0 ? stateOf(me) : null

  let current
  if (me < 0) {
    current = (
      <>
        <h3>Your tile</h3>
        <p style={{ margin: 0, color: 'var(--mute)' }}>
          Pick your name above to see your tile and mark it done.
        </p>
      </>
    )
  } else if (mine.finished) {
    current = (
      <>
        <h3>Your tile</h3>
        <p style={{ margin: 0, color: '#e0eaf5', fontSize: 18 }}>
          {players[me].name} has finished the race!
        </p>
        {isAdmin && (
          <div className="rbtns">
            <button className="btn" id="rUndo" onClick={undo}>
              Undo last move
            </button>
          </div>
        )}
        <p id="rMsg" role="status">
          {message}
        </p>
      </>
    )
  } else {
    const { t, prev, repeat } = currentTile(mine)
    const ladder = ladderTarget(tiles, mine.pos)
    current = (
      <>
        <h3>Your tile</h3>
        <div className="cur">
          <span className={`big rt c-${t.color}`} style={{ aspectRatio: 'auto' }}>
            {mine.pos + 1}
          </span>
          <div>
            <b>{repeat ? `Get the drop from tile ${mine.pos}: ${prev.label}` : t.label}</b>
            <span>
              Tile {mine.pos + 1} of {tiles.length}
              {t.tier >= 0 ? ` · ${TIERS[t.tier >> 1]}` : ''}
              {t.drops.length ? ` · ${t.drops.length} possible drops` : ''}
            </span>
          </div>
        </div>
        {ladder >= 0 && (
          <p className="rlad">🪜 Ladder! Complete this tile to climb to tile {ladder + 1}.</p>
        )}
        <div className="rbtns">
          <button className="btn gold" id="rDone" disabled={!on} onClick={openDone}>
            Mark tile done
          </button>
          {mine.log.length > 0 && isAdmin && (
            <button className="btn" id="rUndo" onClick={undo}>
              Undo last move
            </button>
          )}
        </div>
        <p id="rMsg" role="status">
          {message}
        </p>
      </>
    )
  }

  return (
    <div id="v-race">
      <nav className="crumb" aria-label="Breadcrumb">
        <Link to="/events">Events</Link> › Tile Race
      </nav>
      <div className="rwrap">
        <div className="rhead">
          <div>
            <h2>Tile Race</h2>
            <p id="rStatus">
              {!on
                ? 'This race has ended. The board shows the final positions.'
                : me < 0
                  ? 'Pick your name, complete your tile, race to the finish.'
                  : `Racing as ${players[me].name}.`}
            </p>
          </div>
        </div>
        <nav className="rteams" id="rTeams" aria-label="Choose your team">
          {players.map((t, i) => (
            <button
              key={i}
              className="chip"
              style={{ '--c': t.color }}
              data-rt={i}
              aria-pressed={i === me ? 'true' : 'false'}
              onClick={() => choose(i)}
            >
              <TeamHelm color={t.color} symbol={symbolOf(i)} />
              {t.name}
              {t.pw && !unlocked(i) && (
                <svg aria-label="locked">
                  <use href="#i-lock" />
                </svg>
              )}
            </button>
          ))}
        </nav>
        <div style={{ margin: '-4px 0 12px' }}>
          <button
            className="symb"
            type="button"
            id="symR"
            hidden={!(symbolsShown && me >= 0)}
            onClick={() => setDialog('symbol')}
          >
            {me >= 0 && <TeamHelm color={players[me].color} symbol={symbolOf(me)} />}
            Change team icon
          </button>
        </div>
        <div className="rgrid">
          <RaceBoard
            tiles={tiles}
            players={players}
            teams={teams}
            mine={mine}
            editing={editing && isAdmin}
            symbolOf={symbolOf}
            onTile={(i) => setDialog({ tile: i })}
            onFinish={(name) => setMessage(`${name} reached the finish!`)}
          />
          <aside className="rside">
            <section className="rpanel" id="rCur">
              {current}
            </section>
            <section className="rpanel">
              <h3>Standings</h3>
              <ol className="rstand" id="rStand">
                {standings.map((r, k) => (
                  <li key={r.index} className={k === 0 && (r.finished || r.pos > 0) ? 'win' : ''}>
                    <span className="k">{k + 1}</span>
                    <TeamHelm color={r.player.color} symbol={symbolOf(r.index)} />
                    <span className="nm">
                      {r.player.name}
                      <small>
                        {r.finished ? 'Finished' : `Tile ${r.pos + 1}: ${tiles[r.pos].label}`}
                      </small>
                    </span>
                    {isAdmin ? (
                      <select
                        data-rmove={r.index}
                        aria-label={`Move ${r.player.name}`}
                        value={r.finished ? 'fin' : String(r.pos)}
                        onChange={(e) => adminMove(r.index, e.target.value)}
                      >
                        {tiles.map((_, j) => (
                          <option key={j} value={j}>
                            {j + 1}
                          </option>
                        ))}
                        <option value="fin">Done</option>
                      </select>
                    ) : (
                      <span className="ps">{r.finished ? '🏁' : r.pos + 1}</span>
                    )}
                  </li>
                ))}
              </ol>
            </section>
            <section className="rpanel">
              <h3>How it works</h3>
              <ul className="rrules">
                <li>Every team starts on tile 1. Get that tile&apos;s drop and mark it done.</li>
                <li>
                  Then roll the 4-sided dice and move forward 1 to 4 tiles. Special tiles only count
                  if you land on them.
                </li>
                <li>
                  <b>Skip 2 tiles</b> jumps you past the next two tiles.
                </li>
                <li>
                  <b>Back 2 tiles</b> sends you back two tiles.
                </li>
                <li>
                  <b>Start Over</b> sends you back to tile 1.
                </li>
                <li>
                  <b>Repeat last tile</b> means getting the previous tile&apos;s drop again.
                </li>
                <li>
                  Tiles get harder as you climb. The number badge shows difficulty:
                  <span className="dleg">
                    <i className="d0">Easy</i>
                    <i className="d1">Medium</i>
                    <i className="d2">Hard</i>
                    <i className="d3">Elite</i>
                  </span>
                </li>
                <li>
                  <b>Ladders</b>: land at the bottom, then complete that tile to climb to the top
                  (instead of rolling). <b>Snakes</b> slide you down as soon as you land on the
                  head. Neither moves you more than 6 tiles.
                </li>
                <li>
                  Red skull tiles are extra-hard tasks. First team to complete the last tile wins.
                </li>
              </ul>
            </section>
            <section className="rpanel">
              <h3>Race log</h3>
              <ol className="rlog" id="rLog">
                {log.length ? (
                  log.slice(0, 25).map(({ tm, l }, k) => (
                    <li key={k}>
                      <LogLine tm={tm} l={l} />
                    </li>
                  ))
                ) : (
                  <li>
                    <span>No moves yet.</span>
                  </li>
                )}
              </ol>
            </section>
            <section className="rpanel" id="rAdmin" hidden={!isAdmin}>
              <h3>Admin</h3>
              <div className="rbtns">
                <button
                  className="btn"
                  id="rLiveBtn"
                  onClick={() => saveRace({ ...race, live: !on })}
                >
                  {on ? 'Stop race' : 'Start race'}
                </button>
                <button
                  className="btn"
                  id="rEditBtn"
                  aria-pressed="false"
                  onClick={() => {
                    setEditing(!editing)
                    setMessage(editing ? '' : 'Editing: click a tile to change it.')
                  }}
                >
                  {editing ? 'Done editing' : 'Edit tiles'}
                </button>
                <button className="btn" id="rpEditBtn" onClick={() => setDialog('players')}>
                  Edit players
                </button>
                <button className="btn gold" id="rRandBtn" onClick={() => setDialog('random')}>
                  Randomise board
                </button>
                <button className="btn danger" id="rResetBtn" onClick={() => setDialog('reset')}>
                  Reset race
                </button>
              </div>
              <p style={{ fontSize: 13, color: 'var(--mute)', margin: '10px 0 0' }}>
                Move a team by picking a tile next to its name in Standings.
              </p>
            </section>
          </aside>
        </div>
      </div>
      <DoneDialog done={dialog?.done} onClose={() => setDialog(null)} onDone={markDone} />
      <RollDialog roll={roll} onClose={() => setRoll(null)} />
      <TileDialog
        edit={
          dialog?.tile != null && isAdmin
            ? { index: dialog.tile, tile: tiles[dialog.tile], count: tiles.length }
            : null
        }
        onClose={() => setDialog(null)}
        onSave={(tile) =>
          saveRace({ ...race, tiles: tiles.map((t, i) => (i === dialog.tile ? tile : t)) })
        }
      />
      <RacePlayersDialog
        open={dialog === 'players' && isAdmin}
        players={race.players}
        onClose={() => setDialog(null)}
        onSave={async (list) => {
          await saveRace({ ...race, players: list })
          setMessage(
            list.length
              ? `Saved ${list.length} race player${list.length === 1 ? '' : 's'}. Reset the race if it hasn't started yet.`
              : 'The race now uses the bingo teams.',
          )
        }}
      />
      <ConfirmDialog
        id="rRandDlg"
        open={dialog === 'random' && isAdmin}
        title="Randomise the board?"
        text="Every drop tile gets a new random boss from the bingo board, using its bingo drop list. Tiles get harder along the path: the first tiles use bingo row 1 and the last tiles use row 8. Special tiles, red challenge tiles, snakes and ladders stay where they are. Team positions are kept, so reset the race too if it hasn't started."
        no="Cancel"
        yes="Randomise"
        onClose={() => setDialog(null)}
        onYes={() => {
          saveRace({ ...race, tiles: randomRaceTiles(tiles, config.tiles) })
          setMessage('New random board made from the bingo drops.')
        }}
      />
      <ConfirmDialog
        id="rResetDlg"
        open={dialog === 'reset' && isAdmin}
        title="Reset the tile race?"
        text="Every team goes back to tile 1 and the race log is cleared."
        no="Keep it"
        yes="Reset race"
        danger
        onClose={() => setDialog(null)}
        onYes={reset}
      />
      <UnlockDialog
        ids={ownPlayers ? 'rpw' : 'pw'}
        game={game}
        look={UNLOCK_LOOKS[game]}
        target={
          dialog?.unlock != null && players[dialog.unlock]
            ? {
                index: dialog.unlock,
                name: players[dialog.unlock].name,
                hash: players[dialog.unlock].pw,
              }
            : null
        }
        onClose={() => setDialog(null)}
        onUnlocked={(i) => {
          setDialog(null)
          select(i)
        }}
      />
      <SymbolPicker
        target={
          dialog === 'symbol' && me >= 0
            ? {
                key: (ownPlayers ? 'r' : 't') + me,
                name: players[me].name,
                color: players[me].color,
                current: symbolOf(me),
              }
            : null
        }
        onClose={() => setDialog(null)}
      />
    </div>
  )
}
