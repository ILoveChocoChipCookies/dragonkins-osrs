// Nella "types" a new task one letter at a time.
import { useEffect, useState } from 'react'

const DONE = { ei: Infinity, ci: 0, talking: false, done: true }
const START = { ei: 0, ci: 0, talking: false, done: false }

/** Milliseconds before the next letter, after typing `ch`. */
function pause(ch) {
  if (ch === '…' || ch === '.') return 260
  if (ch === ',') return 140
  return 22 + Math.random() * 30
}

/**
 * Types `parts` (an array of strings) one after another when `key` changes. Waits until
 * hold.current (a time) or at least 250 ms first. Returns { talking, done, text(k) }, where text(k)
 * is part k as typed so far, with the blinking caret while it's being typed.
 */
export function useTyping(key, parts, reduced, hold) {
  const [state, setState] = useState({ key: '', ...DONE })
  const skip = !key || reduced
  let pos = state
  if (state.key !== key) {
    pos = { key, ...(skip ? DONE : START) }
    setState(pos)
  }

  const text = parts.join('\u0000')
  useEffect(() => {
    if (skip) return undefined
    const list = text.split('\u0000')
    let ei = 0
    let ci = 0
    let timer
    const step = () => {
      if (ei >= list.length) {
        setState({ key, ...DONE })
        return
      }
      ci++
      setState({ key, ei, ci, talking: true, done: false })
      if (ci >= list[ei].length) {
        ei++
        ci = 0
        timer = setTimeout(step, ei < list.length ? 380 : 150)
        return
      }
      timer = setTimeout(step, pause(list[ei][ci - 1]))
    }
    timer = setTimeout(step, Math.max(250, hold.current - Date.now()))
    return () => clearTimeout(timer)
  }, [key, text, skip, hold])

  return {
    talking: pos.talking,
    done: pos.done,
    text(k) {
      if (pos.done || k < pos.ei) return parts[k]
      if (k > pos.ei || !pos.ci) return ''
      return (
        <>
          {parts[k].slice(0, pos.ci)}
          <i className="caret" />
        </>
      )
    },
  }
}
