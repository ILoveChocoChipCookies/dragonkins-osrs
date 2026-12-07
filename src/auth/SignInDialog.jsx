import { useEffect, useRef, useState } from 'react'
import { useAdmin } from './admin.js'

/** The admin sign-in dialog, also used to choose a password after an invite or reset email. */
export default function SignInDialog() {
  const { dialog, closeDialog, signIn, setPassword } = useAdmin()
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (dialog && !el.open) el.showModal()
    if (!dialog && el.open) el.close()
  }, [dialog])

  return (
    <dialog id="authDlg" ref={ref} onClose={closeDialog}>
      {dialog && (
        <SignInForm
          key={dialog}
          setPw={dialog === 'set'}
          onDone={closeDialog}
          signIn={signIn}
          setPassword={setPassword}
        />
      )}
    </dialog>
  )
}

function SignInForm({ setPw, onDone, signIn, setPassword }) {
  const [username, setUsername] = useState('')
  const [password, setPwValue] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    try {
      if (setPw) await setPassword(password)
      else await signIn(username, password)
      onDone()
    } catch {
      setMessage(
        setPw
          ? "That password couldn't be saved. Use at least 8 characters."
          : 'Wrong username or password.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <form id="authForm" onSubmit={submit}>
      <h3 id="authT">{setPw ? 'Choose your password' : 'Admin sign in'}</h3>
      <p id="authInfo" style={{ margin: '0 0 10px', color: 'var(--mute)', fontSize: 14 }}>
        {setPw
          ? "Pick a password of at least 8 characters. You'll use it with your email to sign in."
          : "For clan staff only. Visitors don't need an account."}
      </p>
      {!setPw && (
        <div id="authEmailBox">
          <label htmlFor="authEmail">Username</label>
          <input
            type="text"
            id="authEmail"
            autoComplete="username"
            maxLength={30}
            autoCapitalize="off"
            spellCheck="false"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
      )}
      <label htmlFor="authPw" id="authPwL">
        {setPw ? 'New password' : 'Password'}
      </label>
      <input
        type="password"
        id="authPw"
        autoComplete={setPw ? 'new-password' : 'current-password'}
        minLength={8}
        required
        value={password}
        onChange={(e) => setPwValue(e.target.value)}
      />
      <p
        id="authMsg"
        role="status"
        style={{ fontSize: 14, color: '#ffb3a7', margin: '8px 0 0', minHeight: '1em' }}
      >
        {message}
      </p>
      {!setPw && (
        <p id="authForgotNote" style={{ fontSize: 13, color: 'var(--mute)', margin: '6px 0 0' }}>
          Forgot your password? Ask the clan owner to reset it.
        </p>
      )}
      <div className="row">
        <button className="btn" type="button" id="authCancel" onClick={onDone}>
          Cancel
        </button>
        <button className="btn gold" id="authGo" disabled={busy}>
          {setPw ? 'Save password' : 'Sign in'}
        </button>
      </div>
    </form>
  )
}
