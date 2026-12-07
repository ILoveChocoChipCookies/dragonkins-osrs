import { useRef, useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { cleanColor } from '../../data/schema.js'
import { BOSS_IDS, BOSS_NAMES, bossIconList } from '../../game/bosses.js'
import { TEAM_COLORS } from '../../game/clan.js'
import { hashPassword } from '../../lib/passwords.js'
import { siteAsset } from '../../lib/siteAssets.js'

/** "Which drop?": the team picks the drop that earned the tile. `drop` is { title, drops } or null. */
export function DropDialog({ drop, onClose, onPick }) {
  return (
    <Modal id="dropDlg" open={!!drop} onClose={onClose}>
      {drop && <DropForm drop={drop} onClose={onClose} onPick={onPick} />}
    </Modal>
  )
}

function DropForm({ drop, onClose, onPick }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  return (
    <form
      id="dropForm"
      onSubmit={(e) => {
        e.preventDefault()
        if (value === '') return setError('Choose a drop first.')
        onClose()
        onPick(drop.drops[+value])
      }}
    >
      <h3 id="dropTitle">{drop.title}</h3>
      <label htmlFor="dropSel">Pick the drop your team got to earn this tile.</label>
      <select
        id="dropSel"
        required
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
      >
        <option value="">Choose a drop…</option>
        {drop.drops.map((d, n) => (
          <option key={n} value={n}>
            {d}
          </option>
        ))}
      </select>
      <p id="dropErr" role="alert">
        {error}
      </p>
      <div className="row">
        <button className="btn" type="button" id="dropCancel" onClick={onClose}>
          Cancel
        </button>
        <button className="btn gold">Stamp tile</button>
      </div>
    </form>
  )
}

/** "Edit tile": name, drops and one or two boss icons. `edit` is { index, tile } or null. */
export function TileDialog({ edit, onClose, onSave }) {
  return (
    <Modal id="tileDlg" open={!!edit} onClose={onClose}>
      {edit && <TileForm key={edit.index} tile={edit.tile} onClose={onClose} onSave={onSave} />}
    </Modal>
  )
}

function TileForm({ tile, onClose, onSave }) {
  const [label, setLabel] = useState(tile.label || '')
  const [drops, setDrops] = useState((tile.drops || []).join('\n'))
  const [pick, setPick] = useState(() => bossIconList(tile.icons))
  const toggle = (n) =>
    setPick(pick.includes(n) ? pick.filter((x) => x !== n) : [...pick, n].slice(-2))
  return (
    <form
      method="dialog"
      id="tileForm"
      onSubmit={(e) => {
        e.preventDefault()
        onClose()
        onSave({
          icons: pick.length ? pick : ['b00'],
          label: label.trim() || 'New tile',
          drops: drops
            .split('\n')
            .map((x) => x.trim().slice(0, 80))
            .filter(Boolean)
            .slice(0, 40),
        })
      }}
    >
      <h3>Edit tile</h3>
      <label htmlFor="tLabel">Name</label>
      <input
        type="text"
        id="tLabel"
        maxLength={60}
        autoFocus
        value={label}
        onChange={(e) => setLabel(e.target.value)}
      />
      <label htmlFor="tDrops">
        Drops, one per line. Teams must pick one to stamp this tile. Leave empty to stamp without a
        drop.
      </label>
      <textarea
        id="tDrops"
        rows={5}
        maxLength={1500}
        value={drops}
        onChange={(e) => setDrops(e.target.value)}
      />
      <label>Icon (pick one or two)</label>
      <div className="icons" id="iconPick">
        {BOSS_IDS.map((n) => (
          <button
            key={n}
            type="button"
            data-n={n}
            aria-pressed={pick.includes(n) ? 'true' : 'false'}
            title={BOSS_NAMES[n]}
            aria-label={BOSS_NAMES[n]}
            onClick={() => toggle(n)}
          >
            <img src={siteAsset(`icons/${n}.png`)} alt="" />
          </button>
        ))}
      </div>
      <div className="row">
        <button className="btn" value="cancel" type="button" id="tCancel" onClick={onClose}>
          Cancel
        </button>
        <button className="btn gold" value="ok">
          Save tile
        </button>
      </div>
    </form>
  )
}

/** "Teams and event": the event name and up to 20 teams with colour, name and password. */
export function TeamsDialog({ open, config, onClose, onSave, onError }) {
  return (
    <Modal id="teamDlg" open={open} onClose={onClose}>
      <TeamsForm config={config} onClose={onClose} onSave={onSave} onError={onError} />
    </Modal>
  )
}

function TeamsForm({ config, onClose, onSave, onError }) {
  const list = useRef(null)
  const event = useRef(null)
  const rows = [...config.teams]
  while (rows.length < 20) rows.push({ name: '', color: TEAM_COLORS[rows.length] })

  async function submit(e) {
    e.preventDefault()
    // Read everything before closing: closing removes the form.
    const eventName = event.current.value.trim()
    const typed = [...list.current.querySelectorAll('.trow')].map((r) => ({
      color: r.children[0].value,
      name: r.children[1].value.trim(),
      password: r.querySelector('input[type=password]').value,
      remove: !!r.querySelector('.pwc input')?.checked,
    }))
    onClose()
    const teams = []
    for (const [i, r] of typed.entries()) {
      let pw = config.teams[i]?.pw || ''
      if (r.remove) pw = ''
      else if (r.password) {
        try {
          pw = await hashPassword('bingo', r.password)
        } catch {
          return onError("This browser can't set passwords.")
        }
      }
      teams.push({ color: r.color, name: r.name, pw })
    }
    // Teams keep their positions so their marks stay with them; only empty teams at the end go.
    while (teams.length > 2 && !teams[teams.length - 1].name) teams.pop()
    teams.forEach((t, i) => {
      if (!t.name) t.name = 'Team ' + (i + 1)
    })
    onSave({ teams, event: eventName })
  }

  return (
    <form method="dialog" id="teamForm" onSubmit={submit}>
      <h3>Teams and event</h3>
      <label htmlFor="evName">Event name</label>
      <input type="text" id="evName" maxLength={60} ref={event} defaultValue={config.event || ''} />
      <label>
        Teams (colour, name and password). Up to 20 teams: blank names at the end are left out. A
        blank password keeps the current one.
      </label>
      <div id="teamRows" ref={list}>
        {rows.map((t, i) => (
          <div className="trow" key={i}>
            <input
              type="color"
              defaultValue={cleanColor(t.color)}
              aria-label={`Team ${i + 1} colour`}
            />
            <input
              type="text"
              maxLength={24}
              defaultValue={t.name}
              placeholder={`Team ${i + 1} (leave blank to skip)`}
              aria-label={`Team ${i + 1} name`}
            />
            <input
              type="password"
              autoComplete="new-password"
              maxLength={40}
              placeholder={t.pw ? 'Change password' : 'Set password'}
              aria-label={`Team ${i + 1} password`}
            />
            {t.pw && (
              <label className="pwc">
                <input type="checkbox" />
                Remove this team&apos;s password
              </label>
            )}
          </div>
        ))}
      </div>
      <div className="row">
        <button className="btn" type="button" id="tmCancel" onClick={onClose}>
          Cancel
        </button>
        <button className="btn gold" value="ok">
          Save
        </button>
      </div>
    </form>
  )
}

/** A yes/no question with method="dialog" buttons, like #shufDlg and #confirmDlg. */
export function AskDialog({ id, open, onClose, onYes, children, row, no, yes, yesClass }) {
  return (
    <Modal id={id} open={open} onClose={onClose}>
      <form
        method="dialog"
        onSubmit={(e) => {
          e.preventDefault()
          onClose()
          if (e.nativeEvent.submitter?.value === 'yes') onYes()
        }}
      >
        {children}
        <div className={row ? 'rbtns' : 'row'} style={row}>
          <button className="btn" value="no">
            {no}
          </button>
          <button className={'btn ' + yesClass} value="yes">
            {yes}
          </button>
        </div>
      </form>
    </Modal>
  )
}
