import { useEffect, useState } from 'react'
import { useDataSource, useStore } from '../data/hooks.js'
import { saveDoc } from '../data/save.js'
import { uploadPicture, uploadUrl } from '../data/supabaseStore.js'
import { AUTO_CATEGORIES, CALENDAR_CATEGORIES } from '../game/calendar.js'
import { MAX_PICTURE_BYTES, shrinkForUpload } from '../lib/pictures.js'
import Modal from './Modal.jsx'

const DATE_INPUT = {
  width: '100%',
  minHeight: 44,
  borderRadius: 10,
  border: '2px solid #32455b',
  background: '#09111a',
  padding: '6px 10px',
}
const TWO_COLUMNS = { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 10 }
const PICTURE_HINT = 'PNG, JPG, WebP or GIF. Big photos are shrunk automatically.'
const CATEGORY_OPTIONS = Object.entries(CALENDAR_CATEGORIES).filter(
  ([k]) => !AUTO_CATEGORIES.has(k),
)

/**
 * The "Add event" / "Edit event" dialog. `editing` is { event, date } while open: event is the
 * event to change (null to add one), date fills in the date of a new event.
 */
export default function EventEditor({ editing, events, onClose }) {
  return (
    <Modal id="evDlg" open={!!editing} onClose={onClose}>
      {editing && (
        <EventForm event={editing.event} date={editing.date} events={events} onDone={onClose} />
      )}
    </Modal>
  )
}

function EventForm({ event, date, events, onDone }) {
  const store = useStore()
  const { client } = useDataSource()
  const [picture, setPicture] = useState(event?.img || '')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(event?.img ? uploadUrl(event.img) : '')
  const [message, setMessage] = useState(PICTURE_HINT)
  const [busy, setBusy] = useState(false)
  const [fileKey, setFileKey] = useState(0)

  // Free the preview made from a chosen file.
  useEffect(() => () => preview.startsWith('blob:') && URL.revokeObjectURL(preview), [preview])

  function choose(e) {
    const f = e.target.files[0] || null
    setFile(f)
    if (!f) return
    if (f.size > MAX_PICTURE_BYTES) {
      setMessage('That picture is over 20 MB. Choose a smaller one.')
      setFile(null)
      setFileKey((k) => k + 1)
      return
    }
    setPreview(URL.createObjectURL(f))
  }

  function removePicture() {
    setFile(null)
    setPicture('')
    setFileKey((k) => k + 1)
    setPreview('')
  }

  async function submit(e) {
    e.preventDefault()
    const form = e.currentTarget.elements
    const start = form.evDate.value
    const item = {
      id: event?.id || Date.now().toString(36),
      title: form.evTitle.value.trim(),
      date: start,
      time: form.evTime.value.trim(),
      end: form.evEnd.value > start ? form.evEnd.value : '',
      cat: form.evCat.value || 'event',
      desc: form.evDesc.value.trim(),
      img: picture,
      status: events.find((x) => x.id === event?.id)?.status || 'scheduled',
    }
    if (!item.title || !item.date) return
    if (file) {
      if (!client) return setMessage("Picture uploads aren't available here.")
      setBusy(true)
      try {
        item.img = await uploadPicture(client, await shrinkForUpload(file))
      } catch {
        setBusy(false)
        return setMessage("The picture didn't upload. Try a smaller image, or save without it.")
      }
      setBusy(false)
    }
    onDone()
    saveDoc(store, 'board/events', { list: [...events.filter((x) => x.id !== item.id), item] })
  }

  function remove() {
    onDone()
    saveDoc(store, 'board/events', { list: events.filter((x) => x.id !== event.id) })
  }

  return (
    <form id="evForm" onSubmit={submit}>
      <h3 id="evDlgT">{event ? 'Edit event' : 'Add event'}</h3>
      <label htmlFor="evTitle">Event name</label>
      <input
        type="text"
        id="evTitle"
        name="evTitle"
        maxLength={60}
        required
        defaultValue={event?.title || ''}
      />
      <div style={TWO_COLUMNS}>
        <div>
          <label htmlFor="evDate">Date</label>
          <input
            type="date"
            id="evDate"
            name="evDate"
            required
            style={DATE_INPUT}
            defaultValue={event?.date || date || ''}
          />
        </div>
        <div>
          <label htmlFor="evTime">Time (optional)</label>
          <input
            type="text"
            id="evTime"
            name="evTime"
            maxLength={30}
            placeholder="8pm UTC"
            defaultValue={event?.time || ''}
          />
        </div>
        <div>
          <label htmlFor="evEnd">End date (optional)</label>
          <input
            type="date"
            id="evEnd"
            name="evEnd"
            style={DATE_INPUT}
            defaultValue={event?.end || ''}
          />
        </div>
        <div>
          <label htmlFor="evCat">Type</label>
          <select id="evCat" name="evCat" style={DATE_INPUT} defaultValue={event?.cat || 'event'}>
            {CATEGORY_OPTIONS.map(([k, [name]]) => (
              <option key={k} value={k}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <label htmlFor="evDesc">Details (optional)</label>
      <textarea
        id="evDesc"
        name="evDesc"
        rows={4}
        maxLength={600}
        defaultValue={event?.desc || ''}
      />
      <div id="evImgBox" hidden={!client && !event?.img}>
        <label htmlFor="evImg">Picture (optional)</label>
        <div className="evimgrow">
          <img id="evPrev" alt="" hidden={!preview} src={preview || undefined} />
          <div style={{ display: 'grid', gap: 8, flex: '1 1 200px' }}>
            <input
              key={fileKey}
              type="file"
              id="evImg"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={choose}
            />
            <button
              className="btn"
              type="button"
              id="evImgRm"
              hidden={!preview}
              onClick={removePicture}
            >
              Remove picture
            </button>
          </div>
        </div>
        <p id="evImgMsg" style={{ fontSize: 13, color: 'var(--mute)', margin: '6px 0 0' }}>
          {message}
        </p>
      </div>
      <div className="row">
        <button className="btn danger" type="button" id="evDel" hidden={!event} onClick={remove}>
          Delete
        </button>
        <button className="btn" type="button" id="evCancel" onClick={onDone}>
          Cancel
        </button>
        <button className="btn gold" disabled={busy}>
          {busy ? 'Uploading…' : 'Save event'}
        </button>
      </div>
    </form>
  )
}
