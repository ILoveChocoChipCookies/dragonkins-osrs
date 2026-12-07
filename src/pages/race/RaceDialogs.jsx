import { useEffect, useRef, useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { TEAM_COLORS } from '../../game/clan.js'
import { hashPassword } from '../../lib/passwords.js'

const ERROR = { color: '#f0a090', minHeight: '1.3em', fontSize: 14, margin: '8px 0 0' }

/** A yes/no question (randomise or reset the race). */
export function ConfirmDialog({ id, open, title, text, no, yes, danger, onClose, onYes }) {
  return (
    <Modal id={id} open={open} onClose={onClose}>
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault()
          onClose()
          onYes()
        }}
      >
        <h3>{title}</h3>
        <p>{text}</p>
        <div className="row">
          <button className="btn" type="button" value="no" onClick={onClose}>
            {no}
          </button>
          <button className={'btn ' + (danger ? 'danger' : 'gold')} value="yes">
            {yes}
          </button>
        </div>
      </form>
    </Modal>
  )
}

/**
 * "Mark tile done?", with the drop the team got. `done` is { title, text, drops } or null.
 * onDone(drop) is called with the chosen drop ("" when the tile has none).
 */
export function DoneDialog({ done, onClose, onDone }) {
  return (
    <Modal id="rDoneDlg" open={!!done} onClose={onClose}>
      {done && <DoneForm done={done} onClose={onClose} onDone={onDone} />}
    </Modal>
  )
}

function DoneForm({ done, onClose, onDone }) {
  const [drop, setDrop] = useState('')
  const [error, setError] = useState('')
  return (
    <form
      id="rDoneForm"
      onSubmit={(e) => {
        e.preventDefault()
        if (done.drops.length && drop === '') return setError('Choose a drop first.')
        onClose()
        onDone(done.drops.length ? done.drops[+drop] : '')
      }}
    >
      <h3 id="rDoneT">{done.title}</h3>
      <p id="rDoneP" style={{ margin: 0 }}>
        {done.text}
      </p>
      <div id="rDropBox" hidden={!done.drops.length}>
        <label htmlFor="rDropSel">Which drop did your team get?</label>
        <select id="rDropSel" value={drop} onChange={(e) => setDrop(e.target.value)}>
          <option value="">Choose a drop…</option>
          {done.drops.map((d, n) => (
            <option key={n} value={n}>
              {d}
            </option>
          ))}
        </select>
      </div>
      <p id="rDoneErr" style={ERROR}>
        {error}
      </p>
      <div className="row">
        <button className="btn" type="button" id="rDoneCancel" onClick={onClose}>
          Cancel
        </button>
        <button className="btn gold" id="rDoneGo">
          Mark done
        </button>
      </div>
    </form>
  )
}

const REDUCED_MOTION = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** The dice roll: the die spins for a second, then shows the roll and where the team ends up. */
export function RollDialog({ roll, onClose }) {
  return (
    <Modal id="rollDlg" open={!!roll} onClose={onClose}>
      {roll && <Roll key={roll.n} roll={roll} />}
    </Modal>
  )
}

function Roll({ roll }) {
  const [face, setFace] = useState(1)
  const [shown, setShown] = useState(false)
  const [reduce] = useState(REDUCED_MOTION)
  const ok = useRef(null)
  useEffect(() => {
    let k = 0
    const tick = setInterval(() => setFace(1 + (k++ % 4)), 90)
    const stop = setTimeout(
      () => {
        clearInterval(tick)
        setShown(true)
      },
      reduce ? 100 : 1100,
    )
    return () => {
      clearInterval(tick)
      clearTimeout(stop)
    }
  }, [reduce])
  useEffect(() => {
    if (shown) ok.current.focus()
  }, [shown])

  return (
    <form method="dialog" style={{ textAlign: 'center' }}>
      <h3>Roll the dice</h3>
      <div className={'die' + (shown || reduce ? '' : ' spin')} id="die" aria-hidden="true">
        <svg viewBox="0 0 100 92">
          <polygon
            points="50,4 96,86 4,86"
            fill="#f2cf74"
            stroke="#2a1606"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <polygon points="50,4 50,86 4,86" fill="#000" opacity=".12" />
        </svg>
        <span id="dieN">{shown ? roll.value : face}</span>
      </div>
      <p id="rollOut" role="status" style={{ minHeight: '3em', margin: '10px 0 0' }}>
        {shown ? (
          <>
            You rolled a <b>{roll.value}</b>! Tile {roll.from + 1} → tile {roll.to + 1}:{' '}
            <b>{roll.label}</b>.
            {roll.notes.length > 0 && (
              <>
                <br />
                <span>{roll.notes.join('; ')}</span>
              </>
            )}
          </>
        ) : (
          'Rolling…'
        )}
      </p>
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn gold" id="rollOk" value="ok" ref={ok} disabled={!shown}>
          Continue
        </button>
      </div>
    </form>
  )
}

/** Edits one tile. `edit` is { index, tile, count } or null. onSave(tile) gets the changed tile. */
export function TileDialog({ edit, onClose, onSave }) {
  return (
    <Modal id="rTileDlg" open={!!edit} onClose={onClose}>
      {edit && <TileForm key={edit.index} edit={edit} onClose={onClose} onSave={onSave} />}
    </Modal>
  )
}

function TileForm({ edit, onClose, onSave }) {
  const { index, tile: old, count } = edit
  const [label, setLabel] = useState(old.label)
  const [kind, setKind] = useState(old.kind)
  const [jump, setJump] = useState(old.jump ? String(old.jump) : '')
  const [n, setN] = useState(old.n ? String(old.n) : '')
  const [drops, setDrops] = useState(old.drops.join('\n'))
  const [error, setError] = useState('')
  const number = index + 1

  function submit(e) {
    e.preventDefault()
    const jv = parseInt(jump) || 0
    if (jv && jv < number && number - jv > 6) {
      return setError(
        `Snakes can drop at most 6 tiles. From tile ${number} the lowest is tile ${number - 6}.`,
      )
    }
    if (jv && jv > number && jv - number > 6) {
      return setError(
        `Ladders can climb at most 6 tiles. From tile ${number} the highest is tile ${Math.min(count, number + 6)}.`,
      )
    }
    onClose()
    onSave({
      ...old,
      jump: jv >= 1 && jv <= count && jv !== number ? jv : 0,
      label: label.trim().slice(0, 40) || old.label,
      kind,
      n: kind === 'skip' || kind === 'back' ? Math.min(9, Math.max(1, parseInt(n) || 2)) : 0,
      drops: drops
        .split('\n')
        .map((x) => x.trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 30),
      color:
        kind === 'task'
          ? old.color === 'purple'
            ? 'blue'
            : old.color
          : kind === 'restart'
            ? 'red'
            : 'purple',
    })
  }

  return (
    <form id="rTileForm" onSubmit={submit}>
      <h3 id="rTileT">Edit tile {number}</h3>
      <label htmlFor="rtLabel">Tile name</label>
      <input
        type="text"
        id="rtLabel"
        maxLength={40}
        value={label}
        onChange={(e) => setLabel(e.target.value)}
      />
      <label htmlFor="rtKind">Tile type</label>
      <select id="rtKind" value={kind} onChange={(e) => setKind(e.target.value)}>
        <option value="task">Task: get a drop</option>
        <option value="repeat">Repeat last tile</option>
        <option value="skip">Skip ahead</option>
        <option value="back">Go back</option>
        <option value="restart">Start over</option>
      </select>
      <label htmlFor="rtJump">
        Ladder or snake: go to tile number (leave blank for none). Ladders and snakes move at most 6
        tiles.
      </label>
      <input
        type="text"
        id="rtJump"
        inputMode="numeric"
        maxLength={2}
        placeholder="e.g. 22 for a ladder, 4 for a snake"
        value={jump}
        onChange={(e) => setJump(e.target.value)}
      />
      <p
        id="rtErr"
        style={{ color: '#f0a090', minHeight: '1.2em', fontSize: 14, margin: '4px 0 0' }}
      >
        {error}
      </p>
      <label htmlFor="rtN">Tiles to skip or go back</label>
      <input
        type="text"
        id="rtN"
        inputMode="numeric"
        maxLength={2}
        value={n}
        onChange={(e) => setN(e.target.value)}
      />
      <label htmlFor="rtDrops">Drops, one per line (leave empty for a single item)</label>
      <textarea
        id="rtDrops"
        rows={4}
        maxLength={1200}
        value={drops}
        onChange={(e) => setDrops(e.target.value)}
      />
      <div className="row">
        <button className="btn" type="button" id="rtCancel" onClick={onClose}>
          Cancel
        </button>
        <button className="btn gold">Save tile</button>
      </div>
    </form>
  )
}

/** "Tile race players": up to 20 players or teams, separate from the bingo teams. */
export function RacePlayersDialog({ open, players, onClose, onSave }) {
  return (
    <Modal id="rpDlg" style={{ width: 'min(680px,94vw)' }} open={open} onClose={onClose}>
      <RacePlayersForm players={players} onClose={onClose} onSave={onSave} />
    </Modal>
  )
}

function RacePlayersForm({ players, onClose, onSave }) {
  const list = useRef(null)
  const rows = [...players]
  while (rows.length < 20) rows.push({ name: '', color: TEAM_COLORS[rows.length], pw: '' })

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
        pw: typed ? await hashPassword('race', typed) : prev && prev.name === name ? prev.pw : '',
      })
    }
    onClose()
    onSave(next)
  }

  return (
    <form id="rpForm" onSubmit={submit}>
      <h3>Tile race players</h3>
      <p style={{ margin: '0 0 8px', color: 'var(--mute)', fontSize: 14 }}>
        Up to 20 players or teams for the race, separate from the bingo teams. Set a password to
        stop others moving for them. Leave a password blank to keep the current one (or none). Leave
        a name blank to remove that player. With no players here, the race uses the bingo teams.
      </p>
      <div id="rpList" ref={list} style={{ maxHeight: '55vh', overflow: 'auto', paddingRight: 4 }}>
        {rows.map((p, i) => (
          <div className="prow" key={i}>
            <span>{i + 1}</span>
            <input
              type="text"
              maxLength={24}
              defaultValue={p.name}
              aria-label={`Player ${i + 1} name`}
              placeholder="Player or team name"
            />
            <input
              type="password"
              maxLength={40}
              autoComplete="new-password"
              aria-label={`Player ${i + 1} password`}
              placeholder={p.pw ? 'Password set (type to change)' : 'Password (optional)'}
            />
            <input type="color" defaultValue={p.color} aria-label={`Player ${i + 1} colour`} />
          </div>
        ))}
      </div>
      <div className="rbtns" style={{ justifyContent: 'flex-end' }}>
        <button className="btn" type="button" id="rpCancel" onClick={onClose}>
          Cancel
        </button>
        <button className="btn gold" type="submit">
          Save players
        </button>
      </div>
    </form>
  )
}
