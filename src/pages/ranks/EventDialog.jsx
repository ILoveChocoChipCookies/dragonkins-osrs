import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { normaliseName } from '../../game/ranks.js'

/** "Log an event": tick everyone who took part, and each gets 1 event added. */
export default function EventDialog({ open, members, onClose, onSave }) {
  return (
    <Modal id="rkEvDlg" open={open} onClose={onClose}>
      <EventForm members={members} onClose={onClose} onSave={onSave} />
    </Modal>
  )
}

function EventForm({ members, onClose, onSave }) {
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState(() => new Set())
  const q = normaliseName(query)
  const list = members
    .filter((m) => !q || normaliseName(m.n).includes(q) || picked.has(normaliseName(m.n)))
    .sort((a, b) => a.n.localeCompare(b.n))

  function toggle(key, on) {
    const next = new Set(picked)
    if (on) next.add(key)
    else next.delete(key)
    setPicked(next)
  }

  function submit(e) {
    e.preventDefault()
    if (!picked.size) return
    onClose()
    onSave(picked)
  }

  return (
    <form id="rkEvForm" onSubmit={submit}>
      <h3>Log an event</h3>
      <p style={{ margin: 0, color: 'var(--mute)', fontSize: 14 }}>
        Tick everyone who took part. Each gets 1 event added.
      </p>
      <label className="l" htmlFor="rkEvQ">
        Find members
      </label>
      <input
        type="text"
        id="rkEvQ"
        placeholder="Type to filter"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div id="rkEvList">
        {list.length ? (
          list.map((m) => {
            const key = normaliseName(m.n)
            return (
              <label key={key}>
                <input
                  type="checkbox"
                  value={key}
                  checked={picked.has(key)}
                  onChange={(e) => toggle(key, e.target.checked)}
                />
                {m.n}
              </label>
            )
          })
        ) : (
          <p style={{ color: 'var(--mute)' }}>No members found.</p>
        )}
      </div>
      <div className="rbtns" style={{ justifyContent: 'space-between', marginTop: 12 }}>
        <span id="rkEvN" style={{ color: 'var(--mute)', alignSelf: 'center' }}>
          {picked.size} selected
        </span>
        <span style={{ display: 'flex', gap: 8 }}>
          <button className="btn" type="button" id="rkEvCancel" onClick={onClose}>
            Cancel
          </button>
          <button className="btn gold" type="submit">
            Add 1 event
          </button>
        </span>
      </div>
    </form>
  )
}
