import { useState } from 'react'
import { useStore } from '../data/hooks.js'
import { CLAN_SYMBOLS } from '../game/clan.js'
import Modal from './Modal.jsx'
import TeamHelm from './TeamHelm.jsx'

const CHOICES = [['', 'Helm'], ...CLAN_SYMBOLS.map((s) => [s, s])]

/**
 * "Choose an icon": a team or player picks a clan symbol, saved in teamicons/{key} for everyone.
 * `target` is { key, name, color, current }, or null when closed.
 */
export default function SymbolPicker({ target, onClose }) {
  return (
    <Modal id="symDlg" style={{ width: 'min(640px,94vw)' }} open={!!target} onClose={onClose}>
      {target && <Picker key={target.key} target={target} onClose={onClose} />}
    </Modal>
  )
}

function Picker({ target, onClose }) {
  const store = useStore()
  const [picked, setPicked] = useState(target.current)
  const [error, setError] = useState('')

  async function pick(symbol) {
    setPicked(symbol)
    try {
      await store.set('teamicons/' + target.key, { sym: symbol })
      onClose()
    } catch {
      setPicked(target.current)
      setError('You can look but not change icons. Ask an admin for Contributor access.')
    }
  }

  return (
    <form method="dialog">
      <h3 id="symT">Choose an icon for {target.name}</h3>
      <p style={{ margin: 0, color: 'var(--mute)', fontSize: 14 }}>
        Pick a clan motif symbol or keep the helm. Everyone sees the change.
      </p>
      <div id="symGrid">
        {CHOICES.map(([symbol, label]) => (
          <button
            key={label}
            type="button"
            aria-pressed={symbol === picked ? 'true' : 'false'}
            onClick={() => pick(symbol)}
          >
            <TeamHelm color={target.color} symbol={symbol} />
            {label}
          </button>
        ))}
      </div>
      <p
        id="symErr"
        style={{ color: '#ff8a7a', fontSize: 14, minHeight: '1.2em', margin: '8px 0 0' }}
      >
        {error}
      </p>
      <div className="rbtns" style={{ justifyContent: 'flex-end' }}>
        <button className="btn" value="no">
          Close
        </button>
      </div>
    </form>
  )
}
