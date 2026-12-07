import { useEffect, useRef, useState } from 'react'
import { useAdmin } from '../../auth/admin.js'
import Modal from '../../components/Modal.jsx'
import { useDataSource, useStore } from '../../data/hooks.js'
import { uploadPicture, uploadUrl } from '../../data/supabaseStore.js'
import { BUILT_IN_MEMORIES } from '../../game/clan.js'
import { MAX_PICTURE_BYTES, pictureDataUrl, shrinkForUpload } from '../../lib/pictures.js'
import { siteAsset } from '../../lib/siteAssets.js'

const PHOTO_ICON = (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M1 3h14v11H1zM3 5v7h10V5z" />
    <path d="M4 11l3-4 2 2 1-1 2 3zM10 6h2v2h-2z" />
  </svg>
)
const ADD_HINT = 'PNG, JPG, WebP or GIF. Big photos are shrunk automatically.'
const BUILT_IN = BUILT_IN_MEMORIES.map((m, i) => ({ id: 's' + i, img: '', ...m }))

/** Where a photo is: an upload, a data: address, or a file in the site's folders. */
const photoUrl = (m) =>
  m.img ? uploadUrl(m.img) : m.src.startsWith('data:') ? m.src : siteAsset(m.src)

/** The "Clan memories" slideshow on the Home page, with its photo manager for admins. */
export default function Memories({ uploaded }) {
  const { isAdmin } = useAdmin()
  const photos = [...BUILT_IN, ...uploaded]
  const count = photos.length
  const [shown, setShown] = useState(0)
  const [big, setBig] = useState(null)
  const [managing, setManaging] = useState(false)
  const hover = useRef(false)
  const touchX = useRef(null)
  const index = shown < count ? shown : 0
  const show = (i) => setShown((i + count) % count)

  // Next photo every 6 seconds, unless the pointer is over it, the tab is hidden, or the visitor
  // asked for less motion.
  useEffect(() => {
    if (count < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    let timer
    const wait = () => {
      timer = setTimeout(() => {
        if (!hover.current && !document.hidden) setShown((index + 1) % count)
        else wait()
      }, 6000)
    }
    wait()
    return () => clearTimeout(timer)
  }, [index, count])

  const current = photos[index]
  return (
    <section className="mem" aria-labelledby="memH">
      <div className="memh">
        <h3 id="memH">{PHOTO_ICON}Clan memories</h3>
        <button
          className="btn"
          type="button"
          id="memEdit"
          hidden={!isAdmin}
          onClick={() => setManaging(true)}
        >
          Manage photos
        </button>
      </div>
      <div
        className="memv"
        id="memV"
        tabIndex={0}
        aria-roledescription="carousel"
        aria-label="Clan memories photos. Use the arrow keys to switch."
        aria-live="polite"
        onMouseEnter={() => (hover.current = true)}
        onMouseLeave={() => (hover.current = false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') show(index - 1)
          if (e.key === 'ArrowRight') show(index + 1)
        }}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current == null) return
          const dx = e.changedTouches[0].clientX - touchX.current
          touchX.current = null
          if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1))
        }}
      >
        {count ? (
          <>
            <div
              className="membg"
              id="memBg"
              style={{ backgroundImage: `url("${photoUrl(current).replace(/"/g, '%22')}")` }}
            />
            {photos.map((m, i) => (
              <img
                key={m.id}
                src={photoUrl(m)}
                alt={m.cap || 'Clan memory'}
                data-mi={i}
                loading={i ? 'lazy' : 'eager'}
                className={i === index ? 'on' : undefined}
                onClick={() => setBig(current)}
              />
            ))}
            <div className="memcap" id="memCapT" hidden={!current.cap}>
              {current.cap && (
                <>
                  {current.cap}
                  <small>
                    {index + 1} of {count}
                  </small>
                </>
              )}
            </div>
            {count > 1 && (
              <>
                <button
                  className="memnav p"
                  type="button"
                  id="memPrev"
                  aria-label="Previous photo"
                  onClick={() => show(index - 1)}
                >
                  ‹
                </button>
                <button
                  className="memnav n"
                  type="button"
                  id="memNext"
                  aria-label="Next photo"
                  onClick={() => show(index + 1)}
                >
                  ›
                </button>
              </>
            )}
          </>
        ) : (
          <div className="memempty">
            <div>
              {PHOTO_ICON}
              {isAdmin ? (
                <>
                  No photos yet. Use <b>Manage photos</b> to add your first clan memory.
                </>
              ) : (
                'Clan photos coming soon.'
              )}
            </div>
          </div>
        )}
      </div>
      <div className="memdots" id="memDots">
        {count > 1 &&
          photos.map((m, i) => (
            <button
              key={m.id}
              type="button"
              aria-label={`Photo ${i + 1} of ${count}`}
              aria-current={i === index ? 'true' : 'false'}
              onClick={() => show(i)}
            />
          ))}
      </div>
      <Modal id="memBig" open={!!big} onClose={() => setBig(null)}>
        {big && (
          <form method="dialog">
            <img id="memBigImg" src={photoUrl(big)} alt={big.cap || 'Clan memory'} />
            <p id="memBigCap" hidden={!big.cap}>
              {big.cap}
            </p>
            <div className="row">
              <button className="btn">Close</button>
            </div>
          </form>
        )}
      </Modal>
      <Modal id="memDlg" open={managing && isAdmin} onClose={() => setManaging(false)}>
        <PhotoManager
          uploaded={uploaded}
          onAdded={() => setShown(count)}
          onDone={() => setManaging(false)}
        />
      </Modal>
    </section>
  )
}

function PhotoManager({ uploaded, onAdded, onDone }) {
  const store = useStore()
  const { client } = useDataSource()
  const [message, setMessage] = useState(ADD_HINT)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef(null)
  const capRef = useRef(null)

  async function save(list) {
    try {
      await store.set('board/memories', { list })
    } catch {
      setMessage(
        "That didn't save. Photos may be too big for this copy of the site; try fewer or smaller photos.",
      )
    }
  }

  async function add() {
    const file = fileRef.current.files[0]
    if (!file) return setMessage('Choose a photo first.')
    if (file.size > MAX_PICTURE_BYTES)
      return setMessage('That photo is over 20 MB. Choose a smaller one.')
    setBusy(true)
    const item = { id: Date.now().toString(36), img: '', src: '', cap: capRef.current.value.trim() }
    try {
      if (client) item.img = await uploadPicture(client, await shrinkForUpload(file))
      else item.src = await pictureDataUrl(file)
    } catch {
      setBusy(false)
      return setMessage("The photo didn't upload. Try a smaller image.")
    }
    setBusy(false)
    fileRef.current.value = ''
    capRef.current.value = ''
    setMessage('Photo added.')
    onAdded()
    await save([...uploaded, item])
  }

  function moveUp(i) {
    const list = [...uploaded]
    ;[list[i - 1], list[i]] = [list[i], list[i - 1]]
    save(list)
  }

  return (
    <form id="memForm" onSubmit={(e) => e.preventDefault()}>
      <h3>Clan memories</h3>
      <label htmlFor="memFile">Add a photo</label>
      <input
        type="file"
        id="memFile"
        ref={fileRef}
        accept="image/png,image/jpeg,image/webp,image/gif"
      />
      <label htmlFor="memCap">Caption (optional)</label>
      <input
        type="text"
        id="memCap"
        ref={capRef}
        maxLength={80}
        placeholder="Our first Nex kill, March 2026"
      />
      <div className="row" style={{ justifyContent: 'flex-start' }}>
        <button className="btn gold" type="button" id="memAdd" disabled={busy} onClick={add}>
          {busy ? 'Uploading…' : 'Add photo'}
        </button>
      </div>
      <p id="memMsg" style={{ fontSize: 13, color: 'var(--mute)', margin: '6px 0 0' }}>
        {message}
      </p>
      <ul className="memlist" id="memList">
        {uploaded.length ? (
          uploaded.map((m, i) => (
            <li key={m.id}>
              <img src={photoUrl(m)} alt="" />
              <input
                type="text"
                maxLength={80}
                defaultValue={m.cap}
                aria-label="Caption"
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                onBlur={(e) => {
                  const cap = e.target.value.trim().slice(0, 80)
                  if (cap !== m.cap) save(uploaded.map((x) => (x.id === m.id ? { ...x, cap } : x)))
                }}
              />
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  className="btn"
                  type="button"
                  aria-label="Move earlier"
                  onClick={() => i > 0 && moveUp(i)}
                >
                  ↑
                </button>
                <button
                  className="btn danger"
                  type="button"
                  onClick={() => save(uploaded.filter((x) => x.id !== m.id))}
                >
                  Remove
                </button>
              </div>
            </li>
          ))
        ) : (
          <li style={{ gridTemplateColumns: '1fr', color: 'var(--mute)' }}>No photos added yet.</li>
        )}
      </ul>
      <div className="row">
        <button className="btn" type="button" id="memClose" onClick={onDone}>
          Done
        </button>
      </div>
    </form>
  )
}
