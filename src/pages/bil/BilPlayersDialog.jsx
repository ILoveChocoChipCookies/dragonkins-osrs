import { useRef, useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { hashPassword } from '../../lib/passwords.js'

const LIMIT = 50

/** "Who Wants to Be a Billionaire: players" (#bpDlg): up to 50 players, each with a password. */
export default function BilPlayersDialog({ open, players, onClose, onSave }) {
  return (
    <Modal id="bpDlg" open={open} onClose={onClose}>
      <PlayersForm players={players} onClose={onClose} onSave={onSave} />
    </Modal>
  )
}

function PlayersForm({ players, onClose, onSave }) {
  const list = useRef(null)
  const [rows, setRows] = useState(() => Math.min(LIMIT, players.length + 5))
  const [error, setError] = useState('')

  function more() {
    if (rows >= LIMIT) return setError('50 players is the limit.')
    setRows(Math.min(LIMIT, rows + 5))
  }

  async function submit(e) {
    e.preventDefault()
    // Read everything before closing: closing removes the form.
    const typed = [...list.current.querySelectorAll('.prow')].map((r) => {
      const [name, pw] = r.querySelectorAll('input')
      return { name: name.value.trim(), pw: pw.value }
    })
    const next = []
    for (const [k, row] of typed.entries()) {
      if (!row.name) continue
      let hash = players[k] && players[k].name ? players[k].pw : ''
      if (row.pw) hash = await hashPassword('bil', row.pw)
      next.push({ name: row.name, pw: hash })
    }
    if (next.length > LIMIT) return setError('50 players is the limit.')
    onClose()
    onSave(next)
  }

  return (
    <form id="bpForm" onSubmit={submit}>
      <h3>Who Wants to Be a Billionaire: players</h3>
      <p style={{ margin: '0 0 8px', color: 'var(--mute)', fontSize: 14 }}>
        Up to 50 players. Each player needs a password to take the hot seat. Leave a name blank to
        remove that player. Leave a password blank to keep the current one.
      </p>
      <div id="bpList" ref={list} style={{ maxHeight: '55vh', overflow: 'auto', paddingRight: 4 }}>
        {Array.from({ length: rows }, (_, i) => {
          const p = players[i] || { name: '', pw: '' }
          return (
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
            </div>
          )
        })}
      </div>
      <p
        id="bpErr"
        style={{ color: '#ff8a7a', fontSize: 14, minHeight: '1.2em', margin: '8px 0 0' }}
      >
        {error}
      </p>
      <div className="rbtns" style={{ justifyContent: 'space-between' }}>
        <button className="btn" type="button" id="bpMore" onClick={more}>
          Add 5 more
        </button>
        <span style={{ display: 'flex', gap: 8 }}>
          <button className="btn" type="button" id="bpCancel" onClick={onClose}>
            Cancel
          </button>
          <button className="btn gold" type="submit">
            Save players
          </button>
        </span>
      </div>
    </form>
  )
}
