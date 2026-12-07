import { useRef, useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { TEAM_COLORS } from '../../game/clan.js'
import { defaultSaysTasks } from '../../game/says.js'
import { hashPassword, rememberUnlock } from '../../lib/passwords.js'

const MAX_PLAYERS = 20
const MAX_TASKS = 300
const ERROR = { color: '#ff8a7a', fontSize: 14, minHeight: '1.2em', margin: '8px 0 0' }
const END = { justifyContent: 'flex-end' }

/** "Edit players": up to 20 names, passwords and helm colours. */
export function PlayersDialog({ open, players, onClose, onSave }) {
  return (
    <Modal id="spDlg" open={open} onClose={onClose}>
      <PlayersForm players={players} onClose={onClose} onSave={onSave} />
    </Modal>
  )
}

function PlayersForm({ players, onClose, onSave }) {
  const list = useRef(null)
  const [error, setError] = useState('')
  const [warned, setWarned] = useState(false)
  const rows = [...players]
  while (rows.length < MAX_PLAYERS) rows.push({ name: '', color: TEAM_COLORS[rows.length], pw: '' })

  async function submit(e) {
    e.preventDefault()
    const next = []
    for (const [i, row] of [...list.current.querySelectorAll('.prow')].entries()) {
      const name = row.querySelector('input[type=text]').value.trim()
      if (!name) continue
      const typed = row.querySelector('input[type=password]').value
      const prev = players.find((p) => p.name === name) || players[i]
      next.push({
        name,
        color: row.querySelector('input[type=color]').value,
        pw: typed ? await hashPassword('says', typed) : prev && prev.name === name ? prev.pw : '',
      })
    }
    const missing = next.filter((p) => !p.pw).map((p) => p.name)
    if (missing.length && !warned) {
      setError(
        `Every player needs a password. Missing: ${missing.join(', ')}. Press Save again to save anyway (they can't play until they have one).`,
      )
      setWarned(true)
      return
    }
    onClose()
    onSave(next)
  }

  return (
    <form id="spForm" onSubmit={submit}>
      <h3>Edit players</h3>
      <p style={{ margin: '0 0 8px', color: 'var(--mute)', fontSize: 14 }}>
        Up to 20 players. Each player needs a password to pick their name. Leave a name blank to
        remove that player. Leave a password blank to keep the current one.
      </p>
      <div id="spList" ref={list}>
        {rows.map((p, i) => (
          <div className="prow" key={i}>
            <span>{i + 1}</span>
            <input
              type="text"
              maxLength={24}
              defaultValue={p.name}
              aria-label={`Player ${i + 1} name`}
              placeholder="Player name"
            />
            <input
              type="password"
              maxLength={40}
              autoComplete="new-password"
              data-haspw={p.pw ? 1 : 0}
              aria-label={`Player ${i + 1} password`}
              placeholder={p.pw ? 'Password set (type to change)' : 'Set a password'}
            />
            <input type="color" defaultValue={p.color} aria-label={`Player ${i + 1} helm colour`} />
          </div>
        ))}
      </div>
      <p id="spErr" style={ERROR}>
        {error}
      </p>
      <div className="rbtns" style={END}>
        <button className="btn" type="button" id="spCancel" onClick={onClose}>
          Cancel
        </button>
        <button className="btn gold" type="submit">
          Save players
        </button>
      </div>
    </form>
  )
}

/** "Edit tasks": the list Nella deals from, each worth 1 to 3 points. */
export function TasksDialog({ open, tasks, onClose, onSave }) {
  return (
    <Modal id="stDlg" className="wide" open={open} onClose={onClose}>
      <TasksForm tasks={tasks} onClose={onClose} onSave={onSave} />
    </Modal>
  )
}

let nextRowId = 0
const toRows = (tasks) => tasks.map((x) => ({ id: nextRowId++, t: x.t, p: x.p, isNew: false }))

function TasksForm({ tasks, onClose, onSave }) {
  const [rows, setRows] = useState(() => toRows(tasks))
  const [error, setError] = useState('')
  const list = useRef(null)
  const set = (id, patch) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)))

  function add() {
    if (rows.length >= MAX_TASKS) return setError("That's the most tasks (300).")
    setRows([{ id: nextRowId++, t: '', p: 1, isNew: true }, ...rows])
    requestAnimationFrame(() => {
      list.current.scrollTop = 0
      list.current.querySelector('input')?.focus()
    })
  }

  function submit(e) {
    e.preventDefault()
    const next = rows.map((r) => ({ t: r.t.trim(), p: +r.p })).filter((x) => x.t)
    if (!next.length) return setError('Keep at least one task.')
    onClose()
    onSave(next)
  }

  const n = rows.length
  return (
    <form id="stForm" onSubmit={submit}>
      <h3>Edit tasks</h3>
      <p style={{ margin: '0 0 8px', color: 'var(--mute)', fontSize: 14 }} id="stCount">
        {n} task{n === 1 ? '' : 's'}. 1 point is easy, 2 is medium, 3 is hard. Players holding a
        removed task keep it until they answer.
      </p>
      <div className="rbtns" style={{ margin: '0 0 10px' }}>
        <button className="btn gold" type="button" id="stAdd" onClick={add}>
          Add task
        </button>
        <button
          className="btn"
          type="button"
          id="stDefault"
          onClick={() => {
            setRows(toRows(defaultSaysTasks()))
            setError('')
          }}
        >
          Restore default tasks
        </button>
      </div>
      <div id="stList" ref={list}>
        {rows.map((r) => (
          <div className={'tkrow' + (r.isNew ? ' new' : '')} key={r.id}>
            <input
              type="text"
              maxLength={140}
              value={r.t}
              placeholder="e.g. Kill 5 Hill Giants"
              aria-label="Task"
              onChange={(e) => set(r.id, { t: e.target.value })}
            />
            <select
              aria-label="Points"
              value={r.p}
              onChange={(e) => set(r.id, { p: +e.target.value })}
            >
              {[1, 2, 3].map((p) => (
                <option key={p} value={p}>
                  {p} pt{p > 1 ? 's' : ''}
                </option>
              ))}
            </select>
            <button
              className="btn x"
              type="button"
              aria-label="Remove task"
              onClick={() => setRows(rows.filter((x) => x.id !== r.id))}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      <p id="stErr" style={ERROR}>
        {error}
      </p>
      <div className="rbtns" style={END}>
        <button className="btn" type="button" id="stCancel" onClick={onClose}>
          Cancel
        </button>
        <button className="btn gold" type="submit">
          Save tasks
        </button>
      </div>
    </form>
  )
}

/** Asks for a player's Nella Says password before they can play as them. */
export function PasswordDialog({ index, player, onClose, onUnlocked }) {
  return (
    <Modal id="spwDlg" open={index >= 0 && !!player} onClose={onClose}>
      {player && (
        <PasswordForm index={index} player={player} onClose={onClose} onUnlocked={onUnlocked} />
      )}
    </Modal>
  )
}

function PasswordForm({ index, player, onClose, onUnlocked }) {
  const [error, setError] = useState('')
  const input = useRef(null)

  async function submit(e) {
    e.preventDefault()
    const hash = await hashPassword('says', input.current.value)
    if (hash !== player.pw) return setError("That password isn't right.")
    rememberUnlock('says', index, hash)
    onUnlocked(index)
  }

  return (
    <form id="spwForm" onSubmit={submit}>
      <h3 id="spwT">{player.name}</h3>
      <label htmlFor="spwIn">Enter your Nella Says password to play as this player.</label>
      <input type="password" id="spwIn" ref={input} autoComplete="current-password" autoFocus />
      <p id="spwErr" role="alert" style={{ color: '#ff8a7a', minHeight: '1.2em' }}>
        {error}
      </p>
      <div className="rbtns" style={END}>
        <button className="btn" type="button" id="spwCancel" onClick={onClose}>
          Cancel
        </button>
        <button className="btn gold">Unlock</button>
      </div>
    </form>
  )
}
