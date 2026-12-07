import { useRef, useState } from 'react'
import { hashPassword, rememberUnlock } from '../lib/passwords.js'
import Modal from './Modal.jsx'

/**
 * Asks for a team or player password, then remembers on this device that the visitor knows it.
 * `target` is { index, name, hash }, or null when closed. `ids` is the prefix the stylesheets
 * use for this dialog ("rpw" gives #rpwDlg, #rpwForm, #rpwT, #rpwIn, #rpwErr, #rpwCancel).
 * `look` holds the wording and layout that differ between games.
 */
export default function UnlockDialog({ ids, game, target, look, onClose, onUnlocked }) {
  return (
    <Modal id={ids + 'Dlg'} open={!!target} onClose={onClose}>
      {target && (
        <UnlockForm
          ids={ids}
          game={game}
          target={target}
          look={look}
          onClose={onClose}
          onUnlocked={onUnlocked}
        />
      )}
    </Modal>
  )
}

function UnlockForm({ ids, game, target, look, onClose, onUnlocked }) {
  const [error, setError] = useState('')
  const input = useRef(null)

  async function submit(e) {
    e.preventDefault()
    const hash = await hashPassword(game, input.current.value)
    if (hash !== target.hash) {
      setError(look.wrong)
      if (look.selectOnWrong) input.current.select()
      return
    }
    rememberUnlock(game, target.index, hash)
    onUnlocked(target.index)
  }

  return (
    <form id={ids + 'Form'} onSubmit={submit}>
      <h3 id={look.titleId || ids + 'T'}>{target.name}</h3>
      <label htmlFor={ids + 'In'}>{look.label}</label>
      <input
        type="password"
        id={ids + 'In'}
        ref={input}
        autoComplete={look.autoComplete || 'current-password'}
        autoFocus
      />
      <p id={ids + 'Err'} role="alert" style={look.errorStyle}>
        {error}
      </p>
      <div className={look.row || 'rbtns'} style={look.rowStyle}>
        <button className="btn" type="button" id={ids + 'Cancel'} onClick={onClose}>
          Cancel
        </button>
        <button className="btn gold">{look.button}</button>
      </div>
    </form>
  )
}
