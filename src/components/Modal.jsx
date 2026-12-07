import { useEffect, useRef } from 'react'

/**
 * A <dialog> opened with showModal() while `open` is true. Escape or a <form method="dialog">
 * button closes it and calls onClose. Other props go to the <dialog> (id, className…).
 */
export default function Modal({ open, onClose, children, ...props }) {
  const ref = useRef(null)
  const wanted = useRef(open)
  useEffect(() => {
    const el = ref.current
    wanted.current = open
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])
  // The browser sends "close" a little later. Only pass it on while the dialog should be open and
  // has really closed, so a late one can't close a dialog that has opened again since.
  const closed = (e) => {
    if (wanted.current && !ref.current.open) onClose?.(e)
  }
  return (
    <dialog ref={ref} onClose={closed} {...props}>
      {open && children}
    </dialog>
  )
}
