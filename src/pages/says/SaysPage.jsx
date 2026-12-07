import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAdmin } from '../../auth/admin.js'
import Modal from '../../components/Modal.jsx'
import SymbolPicker from '../../components/SymbolPicker.jsx'
import TeamHelm from '../../components/TeamHelm.jsx'
import { useCollection, useDoc, useStore } from '../../data/hooks.js'
import { saveDoc } from '../../data/save.js'
import {
  cleanNumberedDocs,
  cleanSaysBoard,
  cleanSaysPlayer,
  cleanTeamIcons,
} from '../../data/schema.js'
import {
  dealTask,
  emptySaysPlayer,
  saysPoints,
  saysStandings,
  tasksHeldByOthers,
} from '../../game/says.js'
import { useClanSymbolsShown, symbolFor } from '../../lib/clanSymbols.js'
import { isUnlocked } from '../../lib/passwords.js'
import { siteAsset } from '../../lib/siteAssets.js'
import { SaysLine } from '../home/LiveEvents.jsx'
import { PasswordDialog, PlayersDialog, TasksDialog } from './SaysDialogs.jsx'
import { useTyping } from './useTyping.jsx'

const saysPlayers = (docs) => cleanNumberedDocs(docs, 'p', cleanSaysPlayer)
const REDUCED_MOTION = (() => {
  try {
    return matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
})()
const FX_MS = 2200
// Floating embers around Nella: [left, delay, duration, size].
const EMBERS = [
  ['12%', '0s', '5.5s', '4px'],
  ['24%', '1.8s', '6.5s', '3px'],
  ['33%', '3.1s', '5s', '5px'],
  ['45%', '0.7s', '7s', '3px'],
  ['58%', '2.4s', '6s', '4px'],
  ['66%', '4.2s', '5.2s', '3px'],
  ['74%', '1.1s', '6.8s', '5px'],
  ['85%', '3.6s', '5.8s', '4px'],
  ['20%', '5s', '6.2s', '3px'],
  ['52%', '4.6s', '5.4s', '4px'],
]

function readMe() {
  try {
    const v = localStorage.getItem('saysMe')
    return v !== null ? +v : -1
  } catch {
    return -1
  }
}
function rememberMe(i) {
  try {
    localStorage.setItem('saysMe', String(i))
  } catch {
    // Private browsing: the name is asked for again next time.
  }
}

export default function SaysPage() {
  const store = useStore()
  const { isAdmin } = useAdmin()
  const says = useDoc('board/says', cleanSaysBoard)
  const states = useCollection('says', saysPlayers)
  const icons = useCollection('teamicons', cleanTeamIcons)
  const symbolsShown = useClanSymbolsShown()
  const players = says.players
  const on = says.live

  const [chosen, setChosen] = useState(readMe)
  const [note, setNote] = useState('')
  const [message, setMessage] = useState({ key: '', text: '' })
  const [fx, setFx] = useState(null)
  const [dialog, setDialog] = useState(null) // 'players' | 'tasks' | 'reset' | 'symbol' | { password: i }
  const busy = useRef(false)
  const hold = useRef(0)
  const box = useRef(null)

  const stateOf = (i) => states[i] || emptySaysPlayer()
  const me =
    chosen >= 0 && chosen < players.length && isUnlocked('says', chosen, players[chosen]?.pw)
      ? chosen
      : -1
  const mine = me >= 0 ? stateOf(me) : null
  const cardKey = on && mine?.task ? `${me}|${mine.task}|${mine.trap}` : ''
  const taskText = mine?.task.replace(/[.!?]$/, '') || ''
  const parts = !cardKey ? [] : mine.trap ? [taskText + '.'] : ['Nella says…', taskText + '.']
  const typing = useTyping(cardKey, parts, REDUCED_MOTION, hold)

  // The green or red "Correct!" / "Wrong!" panel, and the card's glow or shake, for 2.2 seconds.
  useEffect(() => {
    if (!fx) return undefined
    const el = box.current
    el.classList.remove('shake', 'glow')
    void el.offsetWidth
    el.classList.add(fx.good ? 'glow' : 'shake')
    const timer = setTimeout(() => {
      el.classList.remove('shake', 'glow')
      setFx(null)
    }, FX_MS)
    return () => clearTimeout(timer)
  }, [fx])

  const deal = (i, held = tasksHeldByOthers(players.length, states, i), player = stateOf(i)) =>
    dealTask({ tasks: says.tasks, player, heldByOthers: held })

  async function savePlayer(i, next) {
    const ok = await saveDoc(store, 'says/p' + i, cleanSaysPlayer(next))
    if (!ok) {
      const now = cleanSaysPlayer(store.get('says/p' + i))
      setMessage({ key: `${i}|${now.task}|${now.trap}`, text: "That didn't save. Try again." })
    }
    return ok
  }
  const saveBoard = (next) => saveDoc(store, 'board/says', next)

  async function choose(i) {
    setNote('')
    if (!isUnlocked('says', i, players[i]?.pw)) {
      if (!players[i]?.pw) {
        setNote(
          `${players[i]?.name || 'This player'} doesn't have a password yet. Ask an admin to set one in Edit players.`,
        )
        return
      }
      setDialog({ password: i })
      return
    }
    play(i)
  }

  async function play(i) {
    setChosen(i)
    rememberMe(i)
    if (on && !stateOf(i).task) await savePlayer(i, { ...stateOf(i), ...deal(i) })
  }

  async function answer(act) {
    if (!on || me < 0 || busy.current || !mine.task) return
    busy.current = true
    const m = mine
    const pts = saysPoints(m, act)
    const next = deal(me)
    hold.current = Date.now() + (REDUCED_MOTION ? 0 : FX_MS)
    const ok = await savePlayer(me, {
      task: next.task,
      tp: next.tp,
      trap: next.trap,
      score: m.score + pts,
      used: [...m.used, m.task].slice(-80),
      log: [...m.log, { task: m.task, tp: m.tp, trap: m.trap, act, pts, at: Date.now() }].slice(
        -40,
      ),
    })
    busy.current = false
    if (!ok) return
    const right = m.trap ? act === 'no' : act === 'do'
    setFx({
      good: right,
      title: right
        ? m.trap
          ? "Correct! Nella didn't say"
          : 'Correct!'
        : m.trap
          ? "Wrong! Nella didn't say"
          : 'Wrong! Nella did say',
      sub: right
        ? m.trap
          ? 'You spotted the trick. +1 point'
          : `Task done. +${pts} point${pts > 1 ? 's' : ''}`
        : m.trap
          ? 'That was a trick. −2 points'
          : 'That was a real order. −1 point',
    })
    setMessage({
      key: `${me}|${next.task}|${next.trap}`,
      text: m.trap
        ? act === 'no'
          ? "Sharp! Nella didn't say. +1"
          : "Nella didn't say! −2"
        : act === 'do'
          ? `Nice work. +${pts}`
          : 'Nella did say! −1',
    })
  }

  async function newTask(i) {
    await savePlayer(i, { ...stateOf(i), ...deal(i) })
  }

  function undo(i) {
    const m = stateOf(i)
    const l = m.log.at(-1)
    if (!l) return
    savePlayer(i, {
      ...m,
      task: l.task,
      tp: l.tp,
      trap: l.trap,
      score: m.score - l.pts,
      log: m.log.slice(0, -1),
      used: m.used.filter((v, k) => !(k === m.used.length - 1 && v === l.task)),
    })
  }

  async function dealEveryone(reset) {
    const held = new Set()
    for (let i = 0; i < players.length; i++) {
      // A reset deals as if the player had no tasks yet.
      const base = reset ? emptySaysPlayer() : stateOf(i)
      const d = deal(i, held, base)
      held.add(d.task)
      await savePlayer(i, { ...base, task: d.task, tp: d.tp, trap: d.trap })
    }
  }

  const status = !on
    ? 'This event has ended. Scores below are final.'
    : !players.length
      ? 'No players yet. An admin can add up to 20 players.'
      : note ||
        (me < 0
          ? 'Pick your name below and enter your password to get your task from Nella.'
          : `Playing as ${players[me].name}.`)
  const standings = saysStandings(players, states)
  const calls = players
    .flatMap((p, i) => stateOf(i).log.map((l) => ({ ...l, p })))
    .sort((a, b) => b.at - a.at)
  const meSymbol = me >= 0 ? symbolFor(icons, 'p' + me) : ''

  return (
    <div id="v-says">
      <nav className="crumb" aria-label="Breadcrumb">
        <Link to="/events">Events</Link> › Nella Says
      </nav>
      <div className="swrap">
        <div className="shead">
          <h2>Nella Says</h2>
          <p id="sStatus">{status}</p>
        </div>
        <nav className="rteams" id="sPlayers" aria-label="Choose your name">
          {players.map((p, i) => (
            <button
              key={i}
              className="chip"
              style={{ '--c': p.color }}
              data-sp={i}
              aria-pressed={i === me ? 'true' : 'false'}
              onClick={() => choose(i)}
            >
              <TeamHelm color={p.color} symbol={symbolFor(icons, 'p' + i)} />
              {p.name}
              {!isUnlocked('says', i, p.pw) && (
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
            id="symS"
            hidden={!(symbolsShown && me >= 0)}
            onClick={() => setDialog('symbol')}
          >
            {me >= 0 && <TeamHelm color={players[me].color} symbol={meSymbol} />}
            Change my icon
          </button>
        </div>
        <div className="sgrid">
          <section className="scard" id="sBox" ref={box}>
            <div
              className={'sfx ' + (fx ? (fx.good ? 'good' : 'bad') : '')}
              id="sFx"
              role="alert"
              hidden={!fx}
            >
              {fx && (
                <div>
                  <span className="ico">{fx.good ? '✓' : '✕'}</span>
                  <b>{fx.title}</b>
                  <small>{fx.sub}</small>
                </div>
              )}
            </div>
            <div className={'nella' + (typing.talking ? ' talk' : '')} id="sNella">
              <span className="aura" aria-hidden="true" />
              <img
                className="nbody"
                src={siteAsset('images/nella/nella-throne.png')}
                alt="Nella sitting on a throne of skulls"
              />
              <img
                className="nglow"
                src={siteAsset('images/nella/nella-glow.png')}
                alt=""
                aria-hidden="true"
              />
              <span className="nup" aria-hidden="true">
                <img className="ntorso" src={siteAsset('images/nella/nella-torso.png')} alt="" />
                <img className="nhead" src={siteAsset('images/nella/nella-head.png')} alt="" />
                <img className="nhand l" src={siteAsset('images/nella/nella-handL.png')} alt="" />
                <img className="nhand r" src={siteAsset('images/nella/nella-handR.png')} alt="" />
              </span>
              <span className="embers" aria-hidden="true">
                {EMBERS.map(([x, d, t, s]) => (
                  <i key={x + d} style={{ '--x': x, '--d': d, '--t': t, '--s': s }} />
                ))}
              </span>
            </div>
            <div className="bubble" id="sCard">
              {!on ? (
                <>
                  <span className="ns">Nella has spoken.</span>
                  <q>This round of Nella Says is over. Thanks for playing!</q>
                </>
              ) : me < 0 ? (
                <>
                  <span className="ns">Nella says…</span>
                  <q>
                    {players.length
                      ? "Pick your name above and I'll give you a task."
                      : 'Wait for an admin to add the players.'}
                  </q>
                </>
              ) : !mine.task ? (
                <>
                  <div className="who">
                    <TeamHelm color={players[me].color} symbol={meSymbol} />
                    {players[me].name}
                  </div>
                  <q>Nella is thinking of a task for you…</q>
                  <div className="sbtns">
                    <button className="btn gold" data-sdeal="" onClick={() => newTask(me)}>
                      Get my task
                    </button>
                  </div>
                  <p id="sMsg" />
                </>
              ) : (
                <>
                  <div className="who">
                    <TeamHelm color={players[me].color} symbol={meSymbol} />
                    {players[me].name}&apos;s task
                  </div>
                  {!mine.trap && <span className="ns">{typing.text(0)}</span>}
                  <q>{typing.text(mine.trap ? 0 : 1)}</q>
                  <div className={'after' + (typing.done ? '' : ' wait')}>
                    <span className="pts">
                      Worth {mine.tp} point{mine.tp > 1 ? 's' : ''}
                    </span>
                    <p className="proof">Post a screenshot in the Discord as proof.</p>
                    <div className="sbtns">
                      <button
                        className="btn gold"
                        data-sa="do"
                        disabled={!typing.done}
                        onClick={() => answer('do')}
                      >
                        Done it
                      </button>
                      <button
                        className="btn no"
                        data-sa="no"
                        disabled={!typing.done}
                        onClick={() => answer('no')}
                      >
                        Nella didn&apos;t say!
                      </button>
                    </div>
                  </div>
                  <p id="sMsg">{message.key === cardKey ? message.text : ''}</p>
                </>
              )}
            </div>
          </section>
          <aside className="rside">
            <section className="rpanel">
              <h3>Scores</h3>
              <ol className="rstand stand2" id="sStand">
                {standings.length ? (
                  standings.map((r, k) => (
                    <li key={r.index} className={k === 0 && r.score > 0 ? 'win' : ''}>
                      <span className="k">{k + 1}</span>
                      <TeamHelm color={r.player.color} symbol={symbolFor(icons, 'p' + r.index)} />
                      <span className="nm">
                        {r.player.name}
                        <small>
                          {r.log.filter((l) => l.act === 'do' && !l.trap).length} done ·{' '}
                          {r.log.filter((l) => l.trap && l.act === 'no').length} tricks spotted
                        </small>
                      </span>
                      <span className="ps">{r.score}</span>
                      {isAdmin && (
                        <span className="adm">
                          <button
                            className="btn"
                            data-sx="undo"
                            disabled={!r.log.length}
                            onClick={() => undo(r.index)}
                          >
                            Undo
                          </button>
                          <button className="btn" data-sx="new" onClick={() => newTask(r.index)}>
                            New task
                          </button>
                        </span>
                      )}
                    </li>
                  ))
                ) : (
                  <li style={{ display: 'block', color: 'var(--mute)' }}>No players yet.</li>
                )}
              </ol>
            </section>
            <section className="rpanel">
              <h3>How it works</h3>
              <ul className="rrules">
                <li>
                  Pick your name. Nella gives you your own random task. No two players get the same
                  task at the same time.
                </li>
                <li>
                  If the task starts with <b>&quot;Nella says&quot;</b>, do it, then press{' '}
                  <b>Done it</b> to score its points (1 to 3).
                </li>
                <li>
                  If it doesn&apos;t say &quot;Nella says&quot;, it&apos;s a trick. Press{' '}
                  <b>Nella didn&apos;t say!</b> for +1.
                </li>
                <li>
                  Pressing Done it on a trick costs 2 points. Calling out a real task costs 1.
                </li>
                <li>
                  You get a new random task after every answer. Post a screenshot in the Discord as
                  proof.
                </li>
              </ul>
            </section>
            <section className="rpanel">
              <h3>Recent calls</h3>
              <ol className="rlog slog" id="sLog">
                {calls.length ? (
                  calls.slice(0, 15).map((l, k) => (
                    <li key={k}>
                      <SaysLine entry={l} name={l.p.name} color={l.p.color} />
                    </li>
                  ))
                ) : (
                  <li>No calls yet. Nella is waiting.</li>
                )}
              </ol>
            </section>
            <section className="rpanel" id="sAdmin" hidden={!isAdmin}>
              <h3>Admin</h3>
              <div className="rbtns">
                <button
                  className="btn"
                  id="sLiveBtn"
                  onClick={() => saveBoard({ ...says, live: !on })}
                >
                  {on ? 'Stop event' : 'Start event'}
                </button>
                <button className="btn" id="sEditBtn" onClick={() => setDialog('players')}>
                  Edit players
                </button>
                <button className="btn" id="stEditBtn" onClick={() => setDialog('tasks')}>
                  Edit tasks
                </button>
                <button className="btn gold" id="sDealBtn" onClick={() => dealEveryone(false)}>
                  Deal new tasks to everyone
                </button>
                <button className="btn danger" id="sResetBtn" onClick={() => setDialog('reset')}>
                  Reset scores
                </button>
              </div>
              <p style={{ fontSize: 13, color: 'var(--mute)', margin: '10px 0 0' }}>
                Use Undo or New task next to a player in Scores to fix a mistake or swap a task.
              </p>
            </section>
          </aside>
        </div>
      </div>
      <Modal id="sResetDlg" open={dialog === 'reset' && isAdmin} onClose={() => setDialog(null)}>
        <form
          method="dialog"
          onSubmit={(e) => {
            e.preventDefault()
            setDialog(null)
            dealEveryone(true)
          }}
        >
          <h3>Reset Nella Says?</h3>
          <p>
            Every player&apos;s score and history is cleared and everyone gets a fresh task. This
            can&apos;t be undone.
          </p>
          <div className="rbtns" style={{ justifyContent: 'flex-end' }}>
            <button className="btn" type="button" value="no" onClick={() => setDialog(null)}>
              Cancel
            </button>
            <button className="btn danger" value="yes">
              Reset scores
            </button>
          </div>
        </form>
      </Modal>
      <PlayersDialog
        open={dialog === 'players' && isAdmin}
        players={players}
        onClose={() => setDialog(null)}
        onSave={(list) => saveBoard({ ...says, players: list })}
      />
      <TasksDialog
        open={dialog === 'tasks' && isAdmin}
        tasks={says.tasks}
        onClose={() => setDialog(null)}
        onSave={(tasks) => saveBoard({ ...says, tasks })}
      />
      <PasswordDialog
        index={dialog?.password ?? -1}
        player={players[dialog?.password]}
        onClose={() => setDialog(null)}
        onUnlocked={(i) => {
          setDialog(null)
          play(i)
        }}
      />
      <SymbolPicker
        target={
          dialog === 'symbol' && me >= 0
            ? { key: 'p' + me, name: players[me].name, color: players[me].color, current: meSymbol }
            : null
        }
        onClose={() => setDialog(null)}
      />
    </div>
  )
}
