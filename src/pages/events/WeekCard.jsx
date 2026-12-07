import { useState } from 'react'
import { useAdmin } from '../../auth/admin.js'
import Modal from '../../components/Modal.jsx'
import { useStore } from '../../data/hooks.js'
import { saveDoc } from '../../data/save.js'
import { saveHistory } from '../../wom/hiscores.js'
import { BOSS_IDS, BOSS_NAMES } from '../../game/bosses.js'
import { SKILLS } from '../../game/clan.js'
import { parseDay } from '../../lib/dates.js'
import { siteAsset } from '../../lib/siteAssets.js'

const DAY_MS = 864e5
const DATE_INPUT = {
  width: '100%',
  minHeight: 44,
  borderRadius: 10,
  border: '2px solid #32455b',
  background: '#09111a',
  padding: '6px 10px',
}
const WOM_BUTTON = {
  textDecoration: 'none',
  color: 'var(--ink)',
  display: 'inline-flex',
  alignItems: 'center',
}

const shortDay = (d) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

/** The picture for a week: the boss icon, the skill icon, or the first two letters. */
export function WeekIcon({ isBoss, week }) {
  if (isBoss && week.icon) return <img src={siteAsset(`icons/${week.icon}.png`)} alt="" />
  if (!isBoss && SKILLS.includes(week.title)) {
    return <img className="sk" src={siteAsset(`skills/${week.title.toLowerCase()}.png`)} alt="" />
  }
  return <b>{(week.title || '?').slice(0, 2)}</b>
}

function When({ week }) {
  const start = parseDay(week.start)
  const end = parseDay(week.end)
  if (!start || !end) return 'Dates not set yet'
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const left = Math.round((end - today) / DAY_MS)
  const startsIn = Math.round((start - today) / DAY_MS)
  return (
    <>
      {`${shortDay(start)} – ${shortDay(end)} · `}
      <b>
        {today < start
          ? `starts in ${plural(startsIn, 'day')}`
          : left < 0
            ? 'finished'
            : left === 0
              ? 'last day'
              : `${plural(left, 'day')} left`}
      </b>
    </>
  )
}

/**
 * A Boss or Skill of the Week card (`kind` "botw" or "sotw"). Shows the Wise Old Man competition
 * when there is one, otherwise the week set by hand in board/botw or board/sotw, with live gains
 * from Wise Old Man when it's connected.
 */
export default function WeekCard({ kind, week, competition, liveGains, history, skip }) {
  const { isAdmin } = useAdmin()
  const [dialog, setDialog] = useState(null)
  const isBoss = kind === 'botw'
  const shown = competition || week
  const live = competition ? competition.entries : liveGains
  const rows = [...(live || week.entries)].sort((a, b) => b.score - a.score)
  const unit = isBoss ? 'kc' : 'xp'
  const empty =
    competition && competition.upcoming
      ? "The competition hasn't started yet."
      : live
        ? `No ${isBoss ? 'kills' : 'XP gains'} tracked on Wise Old Man for these dates yet.`
        : `No scores yet. ${isBoss ? 'Kill counts' : 'XP gains'} appear here once an admin adds them.`
  return (
    <article className="wkc" id={kind}>
      <div className="wkh">
        <div className="ic">
          <WeekIcon isBoss={isBoss} week={shown} />
        </div>
        <div>
          <div className="kind">{isBoss ? 'Boss of the week' : 'Skill of the week'}</div>
          <h3>{shown.title || 'Not chosen yet'}</h3>
          {competition && competition.name && competition.name !== shown.title && (
            <div className="when">{competition.name}</div>
          )}
          <div className="when">
            <When week={shown} />
          </div>
        </div>
      </div>
      <ol className="rk">
        {rows.length ? (
          rows.map((r, k) => (
            <li key={k} className={k < 3 ? 'm' + (k + 1) : undefined}>
              <span className="n">{k + 1}</span>
              <span className="p">{r.name}</span>
              <span className="s">
                {r.score.toLocaleString()}
                <small>{unit}</small>
              </span>
            </li>
          ))
        ) : (
          <li className="none">{empty}</li>
        )}
      </ol>
      <div className="wkf">
        <span>
          {plural(rows.length, 'player')}
          {live && (
            <span className="live" title="Scores update automatically from Wise Old Man">
              Live from Wise Old Man
            </span>
          )}
        </span>
        {competition ? (
          <a
            className="btn"
            href={`https://wiseoldman.net/competitions/${competition.id}`}
            target="_blank"
            rel="noopener"
            style={WOM_BUTTON}
          >
            View on Wise Old Man
          </a>
        ) : (
          isAdmin && (
            <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {rows.length > 0 && (
                <button className="btn gold" onClick={() => setDialog('finish')}>
                  Finish week
                </button>
              )}
              <button className="btn" onClick={() => setDialog('edit')}>
                Edit {isBoss ? 'boss' : 'skill'} of the week
              </button>
            </span>
          )
        )}
      </div>
      <FinishDialog
        open={dialog === 'finish' && isAdmin}
        onClose={() => setDialog(null)}
        kind={kind}
        week={week}
        entries={liveGains || week.entries}
        history={history}
        skip={skip}
      />
      <Modal id="lbDlg" open={dialog === 'edit' && isAdmin} onClose={() => setDialog(null)}>
        <WeekForm kind={kind} week={week} onDone={() => setDialog(null)} />
      </Modal>
    </article>
  )
}

/** "Finish this week?": adds the week to the clan hiscores (board/history), then clears it. */
function FinishDialog({ open, onClose, kind, week, entries, history, skip }) {
  const store = useStore()
  const isBoss = kind === 'botw'
  async function finish(e) {
    e.preventDefault()
    onClose()
    const record = {
      id: Date.now().toString(36),
      type: kind,
      title: week.title,
      icon: isBoss ? week.icon : '',
      start: week.start,
      end: week.end,
      entries: entries.slice(0, 100),
    }
    if (!(await saveHistory(store, [...history, record], skip))) return
    await saveDoc(store, 'board/' + kind, { title: '', icon: '', start: '', end: '', entries: [] })
  }
  return (
    <Modal id="finDlg" open={open} onClose={onClose}>
      <form method="dialog" onSubmit={finish}>
        <h3 id="finT">Finish {isBoss ? 'Boss' : 'Skill'} of the week?</h3>
        <p id="finP">
          {`${week.title || 'This week'}: ${plural(entries.length, 'player')} will get points on the clan hiscores (1st 10, 2nd 7, 3rd 5, everyone else 1). The board then clears, ready for next week.`}
        </p>
        <div className="row">
          <button className="btn" type="button" value="no" onClick={onClose}>
            Cancel
          </button>
          <button className="btn gold" value="yes">
            Finish week
          </button>
        </div>
      </form>
    </Modal>
  )
}

/** One line of scores: "Zezima, 152" or "Zezima 1,250,000". */
const SCORE_LINE = /^(.*?)[\s,;:\t-]+([\d][\d,. ]*)$/

/** The editor for a Boss or Skill of the Week set by hand. */
function WeekForm({ kind, week, onDone }) {
  const store = useStore()
  const [error, setError] = useState('')
  const isBoss = kind === 'botw'
  function submit(e) {
    e.preventDefault()
    const form = e.currentTarget.elements
    const choice = form.lbPick.value
    if (!choice) return setError('Choose a ' + (isBoss ? 'boss' : 'skill') + ' first.')
    const entries = []
    const bad = []
    for (const line of form.lbRows.value
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean)) {
      const m = SCORE_LINE.exec(line)
      if (!m || !m[1].trim()) {
        bad.push(line)
        continue
      }
      entries.push({ name: m[1].trim().slice(0, 24), score: +m[2].replace(/[^\d]/g, '') })
    }
    if (bad.length)
      return setError("Couldn't read: " + bad.slice(0, 2).join(' / ') + '. Use name, number.')
    const data = {
      title: isBoss ? BOSS_NAMES[choice] : choice,
      icon: isBoss ? choice : '',
      start: form.lbStart.value,
      end: form.lbEnd.value,
      entries,
    }
    onDone()
    saveDoc(store, 'board/' + kind, data)
  }
  return (
    <form id="lbForm" onSubmit={submit}>
      <h3 id="lbTitle">{isBoss ? 'Boss of the week' : 'Skill of the week'}</h3>
      <label htmlFor="lbPick" id="lbPickL">
        {isBoss ? 'Boss' : 'Skill'}
      </label>
      <select
        id="lbPick"
        name="lbPick"
        defaultValue={isBoss ? week.icon : SKILLS.includes(week.title) ? week.title : ''}
      >
        <option value="">Choose…</option>
        {isBoss
          ? BOSS_IDS.map((id) => (
              <option key={id} value={id}>
                {BOSS_NAMES[id]}
              </option>
            ))
          : SKILLS.map((skill) => <option key={skill}>{skill}</option>)}
      </select>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 10 }}>
        <div>
          <label htmlFor="lbStart">Starts</label>
          <input
            type="date"
            id="lbStart"
            name="lbStart"
            style={DATE_INPUT}
            defaultValue={week.start}
          />
        </div>
        <div>
          <label htmlFor="lbEnd">Ends</label>
          <input type="date" id="lbEnd" name="lbEnd" style={DATE_INPUT} defaultValue={week.end} />
        </div>
      </div>
      <label htmlFor="lbRows" id="lbRowsL">
        {isBoss
          ? 'Players and kill counts, one per line, like: Zezima, 152'
          : 'Players and XP gained, one per line, like: Zezima, 1,250,000'}
      </label>
      <textarea
        id="lbRows"
        name="lbRows"
        rows={8}
        maxLength={6000}
        defaultValue={week.entries.map((r) => `${r.name}, ${r.score}`).join('\n')}
      />
      <p
        id="lbErr"
        style={{ color: '#f0a090', minHeight: '1.3em', fontSize: 14, margin: '8px 0 0' }}
      >
        {error}
      </p>
      <div className="row">
        <button className="btn" type="button" id="lbCancel" onClick={onDone}>
          Cancel
        </button>
        <button className="btn gold">Save leaderboard</button>
      </div>
    </form>
  )
}
