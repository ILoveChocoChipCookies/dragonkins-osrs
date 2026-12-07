import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { blankMember } from '../../game/rankTracker.js'
import {
  RANKS,
  RANK_LADDER,
  SPECIAL_RANKS,
  STAFF_RANKS,
  normaliseName,
  rankInfo,
} from '../../game/ranks.js'

const GROUPS = [
  ['Event ranks', RANK_LADDER.map((x) => x[0])],
  ['Special ranks (Templar+)', SPECIAL_RANKS.map((x) => x[0])],
  ['Champion', ['smiter']],
  ['Staff', STAFF_RANKS.map((x) => x[0])],
]

function optionLabel(k) {
  const r = RANKS[k]
  if (r.req != null) return `${r.l} (${r.req} events)`
  if (r.d && r.kind === 'staff') return `${r.l} (${r.d})`
  return r.l
}

function RankSelect({ id, value, blank, onChange }) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{blank}</option>
      {GROUPS.map(([label, keys]) => (
        <optgroup key={label} label={label}>
          {keys.map((k) => (
            <option key={k} value={k}>
              {optionLabel(k)}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}

/** The add / edit member dialog. `editing` is { i } (-1 to add someone), or null when closed. */
export default function MemberDialog({ editing, members, womMembers, onClose, onSave, onMessage }) {
  return (
    <Modal id="rkDlg" open={!!editing} onClose={onClose}>
      {editing && (
        <MemberForm
          key={editing.i}
          index={editing.i}
          members={members}
          womMembers={womMembers}
          onClose={onClose}
          onSave={onSave}
          onMessage={onMessage}
        />
      )}
    </Modal>
  )
}

function MemberForm({ index, members, womMembers, onClose, onSave, onMessage }) {
  const old = index >= 0 ? members[index] : null
  const [m, setM] = useState(() =>
    old ? { ...old, e: String(old.e) } : blankMember('', new Date().toISOString().slice(0, 10)),
  )
  const info = old ? rankInfo(old, womMembers) : null
  const set = (patch) => setM((x) => ({ ...x, ...patch }))

  function submit(e) {
    e.preventDefault()
    // Ticked achievements, saved in the order of the list.
    const t = SPECIAL_RANKS.map((x) => x[0]).filter((k) => m.t.includes(k))
    const next = { ...m, n: m.n.trim(), e: +m.e || 0, t, x: m.x.trim() }
    if (!next.n) return
    const dup = members.findIndex(
      (x, k) => k !== index && normaliseName(x.n) === normaliseName(next.n),
    )
    if (dup >= 0) return onMessage(`${next.n} is already on the tracker.`)
    if (old && next.c === 'smiter' && old.c !== 'smiter' && !next.p) {
      next.p = old.c || rankInfo(old, womMembers).cur
    }
    onClose()
    const list = members.slice()
    if (index >= 0) list[index] = next
    else list.push(next)
    onSave(list, `Saved ${next.n}.`)
  }

  function remove() {
    onClose()
    onSave(
      members.filter((_, k) => k !== index),
      `Removed ${old.n} from the tracker.`,
    )
  }

  return (
    <form id="rkForm" onSubmit={submit}>
      <h3 id="rkDlgT">{old ? `Edit ${old.n}` : 'Add member'}</h3>
      <label className="l" htmlFor="rkN">
        OSRS name
      </label>
      <input
        type="text"
        id="rkN"
        maxLength={24}
        required
        autoFocus
        value={m.n}
        onChange={(e) => set({ n: e.target.value })}
      />
      <div className="two">
        <div>
          <label className="l" htmlFor="rkJ">
            Joined
          </label>
          <input type="date" id="rkJ" value={m.j} onChange={(e) => set({ j: e.target.value })} />
        </div>
        <div>
          <label className="l" htmlFor="rkE">
            Events attended
          </label>
          <input
            type="number"
            id="rkE"
            min={0}
            max={999}
            step={1}
            value={m.e}
            onChange={(e) => set({ e: e.target.value })}
          />
        </div>
      </div>
      <p id="rkEAuto" style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--mute)' }}>
        {info && info.auto
          ? `Plus ${info.auto} from Boss/Skill of the week on the clan hiscores = ${info.ev} total.`
          : ''}
      </p>
      <div className="two">
        <div>
          <label className="l" htmlFor="rkC">
            Current rank
          </label>
          <RankSelect
            id="rkC"
            value={m.c}
            blank={
              info && info.role
                ? `In-game rank from Wise Old Man (${RANKS[info.role].l})`
                : 'Not set (Guest)'
            }
            onChange={(c) => set({ c })}
          />
        </div>
        <div>
          <label className="l" htmlFor="rkP">
            Previous rank
          </label>
          <RankSelect id="rkP" value={m.p} blank="None" onChange={(p) => set({ p })} />
        </div>
      </div>
      <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--mute)' }}>
        Previous rank is restored when a temporary rank like Smiter ends.
      </p>
      <label className="l">Verified achievements (special ranks need Templar)</label>
      <div className="tg" id="rkT">
        {SPECIAL_RANKS.map(([k, label, d]) => (
          <label key={k} title={d}>
            <input
              type="checkbox"
              value={k}
              checked={m.t.includes(k)}
              onChange={(e) =>
                set({
                  t: e.target.checked ? [...m.t, k] : m.t.filter((x) => x !== k),
                })
              }
            />
            {label}
          </label>
        ))}
      </div>
      <label className="l" htmlFor="rkX">
        Note
      </label>
      <input
        type="text"
        id="rkX"
        maxLength={140}
        value={m.x}
        onChange={(e) => set({ x: e.target.value })}
      />
      <div className="rbtns" style={{ justifyContent: 'space-between', marginTop: 14 }}>
        <button className="btn danger" type="button" id="rkDel" hidden={!old} onClick={remove}>
          Delete
        </button>
        <span style={{ display: 'flex', gap: 8 }}>
          <button className="btn" type="button" id="rkCancel" onClick={onClose}>
            Cancel
          </button>
          <button className="btn gold" type="submit">
            Save
          </button>
        </span>
      </div>
    </form>
  )
}
