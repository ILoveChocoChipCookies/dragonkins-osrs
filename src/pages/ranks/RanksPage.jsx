import { useEffect, useRef, useState } from 'react'
import { useAdmin } from '../../auth/admin.js'
import RankBadge from '../../components/RankBadge.jsx'
import { useDoc, useStore, useStoreStatus } from '../../data/hooks.js'
import { saveDoc } from '../../data/save.js'
import { cleanRanks } from '../../data/schema.js'
import { mergeSheet, sheetCsv, sheetRows, syncFromWom } from '../../game/rankTracker.js'
import {
  RANKS,
  matchesRankFilter,
  memberFor,
  normaliseName,
  parseCsv,
  rankInfo,
  womMembersByName,
} from '../../game/ranks.js'
import { longDay } from '../../lib/dates.js'
import { downloadFile, loadXlsx, readXlsx, xlsxBlob } from '../../lib/spreadsheet.js'
import { useWom } from '../../wom/womContext.js'
import EventDialog from './EventDialog.jsx'
import MemberDialog from './MemberDialog.jsx'
import RankGuide from './RankGuide.jsx'

const PAGE_SIZE = 50
const STATS = [
  ['all', 'rkSAll', 'members'],
  ['elig', 'rkSElig', 'eligible for rank up'],
  ['near', 'rkSNear', '1 event away'],
  ['templar', 'rkSTemp', 'Templar'],
  ['special', 'rkSSpec', 'special, Smiter or staff'],
]
const FILTERS = [
  ['all', 'All'],
  ['elig', 'Eligible now'],
  ['near', '1 event away'],
  ['templar', 'Templar'],
  ['special', 'Special ranks'],
  ['staff', 'Staff'],
  ['left', 'Left clan'],
]
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

// Members are added from Wise Old Man by themselves once per visit.
let syncedThisVisit = false

/** The rank tracker, for admins only. */
export default function RanksPage() {
  const { isAdmin } = useAdmin()
  return (
    <div id="v-ranks">
      <div className="rkw">
        <div id="rkDeny" className="rkdeny" hidden={isAdmin}>
          The rank tracker is for clan admins only.
        </div>
        {isAdmin ? <Tracker /> : <section id="rkMain" hidden />}
      </div>
    </div>
  )
}

function Tracker() {
  const store = useStore()
  const status = useStoreStatus()
  const data = useDoc('board/ranks', cleanRanks)
  const wom = useWom()
  const womMembers = wom.ok === true ? womMembersByName(wom.group) : null
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [all, setAll] = useState(false)
  const [message, setMessage] = useState('')
  const [editing, setEditing] = useState(null)
  const [logging, setLogging] = useState(false)
  const [now] = useState(() => Date.now())
  const fileRef = useRef(null)
  const members = data.members

  async function save(list, note) {
    if (note) setMessage(note)
    const ok = await saveDoc(store, 'board/ranks', cleanRanks({ ...data, members: list }))
    if (!ok) setMessage('Only admins can change the rank tracker.')
    return ok
  }
  const setMember = (i, patch, note) =>
    save(
      members.map((m, k) => (k === i ? { ...m, ...patch } : m)),
      note,
    )

  function sync(quiet) {
    if (!womMembers) {
      if (!quiet) setMessage("Wise Old Man isn't reachable here. Use the GitHub site to sync.")
      return
    }
    const result = syncFromWom(members, womMembers)
    if (result.changed) {
      save(
        result.members,
        result.added
          ? `Added ${plural(result.added, 'new member')} from Wise Old Man.`
          : 'Filled in join dates from Wise Old Man.',
      )
    } else if (!quiet) {
      setMessage('Everyone in the Wise Old Man group is already on the tracker.')
    }
  }
  // The automatic sync waits until the saved tracker has loaded, so it can't save over it.
  const syncRef = useRef(sync)
  useEffect(() => {
    syncRef.current = sync
  })
  const canSync = !!womMembers && status === 'ready'
  useEffect(() => {
    if (!canSync || syncedThisVisit) return
    syncedThisVisit = true
    syncRef.current(true)
  }, [canSync])

  const rows = members.map((m, i) => ({ m, i, info: rankInfo(m, womMembers) }))
  const count = (f) => rows.filter((r) => matchesRankFilter(f, r.info)).length
  const q = normaliseName(query)
  const order = (r) => (r.info.elig ? 0 : r.info.need === 1 ? 1 : 2)
  const list = rows
    .filter((r) => (q ? normaliseName(r.m.n).includes(q) : matchesRankFilter(filter, r.info)))
    .sort((a, b) => order(a) - order(b) || b.info.ev - a.info.ev || a.m.n.localeCompare(b.m.n))
  const shown = all || q ? list.slice(0, 1000) : list.slice(0, PAGE_SIZE)

  function pickFilter(f) {
    setFilter(f)
    setAll(false)
    setQuery('')
  }

  async function exportSheet() {
    const sheet = sheetRows(members, womMembers)
    const name = `Dragonkins ranks ${new Date().toISOString().slice(0, 10)}`
    let blob, filename, note
    try {
      blob = xlsxBlob(await loadXlsx(), sheet, 'Members')
      filename = name + '.xlsx'
      note = 'Exported the tracker as an Excel file.'
    } catch {
      blob = new Blob([sheetCsv(sheet)], { type: 'text/csv' })
      filename = name + '.csv'
      note = "Excel isn't available here, so it was exported as a CSV file (opens in Excel)."
    }
    downloadFile(filename, blob)
    setMessage(note)
  }

  async function importSheet(file) {
    let sheet
    try {
      sheet = /\.csv$/i.test(file.name)
        ? parseCsv(await file.text())
        : await readXlsx(await loadXlsx(), file)
    } catch {
      setMessage(
        "Couldn't read that file. Excel import needs the GitHub site; you can also save it as CSV and import that.",
      )
      return
    }
    const result = mergeSheet(members, sheet)
    if (!result.added && !result.updated) {
      setMessage('No members found in that file. It needs a Name column.')
      return
    }
    save(
      result.members,
      `Imported ${result.added} new and updated ${plural(result.updated, 'member')}.`,
    )
  }

  const statusText =
    plural(members.length, 'member') +
    ' tracked' +
    (womMembers
      ? ` · in-game ranks from Wise Old Man (${womMembers.size} in the group)`
      : wom.groupId
        ? " · Wise Old Man not reachable here, so in-game ranks aren't shown"
        : '')

  return (
    <section id="rkMain">
      <div className="rkh">
        <div>
          <h2>Rank tracker</h2>
          <p className="sub" id="rkStatus">
            {statusText}
          </p>
        </div>
        <div className="rbtns">
          <button className="btn gold" type="button" id="rkEvent" onClick={() => setLogging(true)}>
            Log an event
          </button>
          <button className="btn" type="button" id="rkAdd" onClick={() => setEditing({ i: -1 })}>
            + Add member
          </button>
          <button className="btn" type="button" id="rkSync" onClick={() => sync(false)}>
            Sync from Wise Old Man
          </button>
          <button className="btn" type="button" id="rkExport" onClick={exportSheet}>
            Export (.xlsx)
          </button>
          <button
            className="btn"
            type="button"
            id="rkImport"
            onClick={() => fileRef.current.click()}
          >
            Import
          </button>
          <input
            type="file"
            id="rkFile"
            ref={fileRef}
            accept=".xlsx,.xls,.csv"
            hidden
            onChange={(e) => {
              const file = e.target.files[0]
              e.target.value = ''
              if (file) importSheet(file)
            }}
          />
        </div>
      </div>
      <div className="rkstats">
        {STATS.map(([f, id, label]) => (
          <button
            key={f}
            type="button"
            data-rkf={f}
            aria-pressed={filter === f ? 'true' : 'false'}
            onClick={() => pickFilter(f)}
          >
            <b id={id}>{count(f)}</b>
            <span>{label}</span>
          </button>
        ))}
      </div>
      <div className="rkbar">
        <div className="seg" id="rkSeg">
          {FILTERS.map(([f, label]) => (
            <button
              key={f}
              type="button"
              data-rkf={f}
              aria-pressed={filter === f ? 'true' : 'false'}
              onClick={() => pickFilter(f)}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          type="search"
          id="rkFind"
          placeholder="Find a member"
          aria-label="Find a member"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="hsbox rkbox">
        <table className="hs rkt">
          <thead>
            <tr>
              <th>Name</th>
              <th>Joined</th>
              <th className="r">Events</th>
              <th>Current rank</th>
              <th>Next rank</th>
              <th>Tags</th>
              <th />
            </tr>
          </thead>
          <tbody id="rkBody">
            {shown.length ? (
              shown.map(({ m, i, info }) => (
                <MemberRow
                  key={m.n}
                  m={m}
                  info={info}
                  now={now}
                  onPlus={() => setMember(i, { e: m.e + 1 }, `${m.n}: +1 event.`)}
                  onRankUp={() =>
                    setMember(
                      i,
                      { p: info.cur, c: info.elig },
                      `${m.n} ranked up to ${RANKS[info.elig].l}. Remember to change it in game too.`,
                    )
                  }
                  onEndSmiter={() =>
                    setMember(i, { c: m.p || '', p: '' }, `Smiter ended for ${m.n}.`)
                  }
                  onEdit={() => setEditing({ i })}
                />
              ))
            ) : (
              <tr className="none">
                <td colSpan={7}>
                  {members.length
                    ? 'No members match this filter.'
                    : 'No members yet. Press Sync from Wise Old Man, Import your backup, or + Add member.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="hsmore">
        <button
          className="btn"
          type="button"
          id="rkMore"
          hidden={list.length <= PAGE_SIZE || !!q}
          onClick={() => setAll(!all)}
        >
          {all ? 'Show fewer' : `See more (${list.length - PAGE_SIZE} more)`}
        </button>
      </div>
      <p className="wmsg" id="rkMsg">
        {message}
      </p>
      <RankGuide />
      <MemberDialog
        editing={editing}
        members={members}
        womMembers={womMembers}
        onClose={() => setEditing(null)}
        onSave={save}
        onMessage={setMessage}
      />
      <EventDialog
        open={logging}
        members={members}
        onClose={() => setLogging(false)}
        onSave={(picked) =>
          save(
            members.map((m) => (picked.has(normaliseName(m.n)) ? { ...m, e: m.e + 1 } : m)),
            `Added 1 event to ${plural(picked.size, 'member')}.`,
          )
        }
      />
    </section>
  )
}

function NextRank({ m, info, onRankUp, onEndSmiter }) {
  const kind = RANKS[info.cur].kind
  if (kind === 'champ') {
    return (
      <div className="rkn">
        <span className="far">
          Champion. Returns to {m.p ? RANKS[m.p].l : 'their old rank'} after the next event
        </span>
        <button className="go" type="button" onClick={onEndSmiter}>
          End Smiter
        </button>
      </div>
    )
  }
  if (kind === 'staff') return <span className="far">Staff</span>
  if (info.elig) {
    const label = RANKS[info.elig].l
    return (
      <div className="rkn">
        <button className="go" type="button" title={`Rank up to ${label}`} onClick={onRankUp}>
          Rank up → {label}
        </button>
      </div>
    )
  }
  if (info.next) {
    return (
      <div className="rkn">
        <span className={info.need === 1 ? 'near' : 'far'}>
          {RANKS[info.next].l} · {plural(info.need, 'more event')}
        </span>
      </div>
    )
  }
  return (
    <div className="rkn">
      <span className="far">
        {info.claim.length
          ? 'Can claim: ' + info.claim.map((k) => RANKS[k].l).join(', ')
          : 'Max rank. Special ranks unlock with verified achievements'}
      </span>
    </div>
  )
}

function MemberRow({ m, info, now, onPlus, onRankUp, onEndSmiter, onEdit }) {
  const champ = RANKS[info.cur].kind === 'champ'
  return (
    <tr>
      <td className="nm">
        {m.n}
        {m.x && <small>{m.x}</small>}
        {info.inGame && <small>In game: {RANKS[info.inGame].l}</small>}
      </td>
      <td>
        {m.j ? longDay(m.j) : <small>not set</small>}
        {m.j && <small>{memberFor(m.j, now)}</small>}
      </td>
      <td className="r">
        <b>{info.ev}</b>
        {info.auto > 0 && (
          <small>
            {m.e} logged + {info.auto} BOTW/SOTW
          </small>
        )}
      </td>
      <td>
        <RankBadge rank={info.cur} />
        {m.p && !champ && <small>was {RANKS[m.p].l}</small>}
      </td>
      <td>
        <NextRank m={m} info={info} onRankUp={onRankUp} onEndSmiter={onEndSmiter} />
      </td>
      <td>
        <div className="rktags">
          {m.t.map((k) => (
            <span key={k} className="rktag" title={RANKS[k].d}>
              {RANKS[k].l}
            </span>
          ))}
          {info.bloodHint && (
            <span className="rktag hint" title="Joined on or before 1 May 2025">
              Blood eligible
            </span>
          )}
          {info.left && <span className="rktag left">Not in WOM group</span>}
        </div>
      </td>
      <td>
        <div className="rkact">
          <button className="btn" type="button" title="Add 1 event" onClick={onPlus}>
            +1
          </button>
          <button className="btn" type="button" onClick={onEdit}>
            Edit
          </button>
        </div>
      </td>
    </tr>
  )
}
