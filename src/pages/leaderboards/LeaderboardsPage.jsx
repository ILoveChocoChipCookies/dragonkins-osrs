import { useRef, useState } from 'react'
import { useAdmin } from '../../auth/admin.js'
import { useDoc, useStore } from '../../data/hooks.js'
import { cleanHistory, cleanHistorySkip } from '../../data/schema.js'
import { SKILLS } from '../../game/clan.js'
import { hiscoreStandings, pointsForPlace } from '../../game/hiscores.js'
import { parseDay } from '../../lib/dates.js'
import { siteAsset } from '../../lib/siteAssets.js'
import { saveHistory } from '../../wom/hiscores.js'
import WomSection from './WomSection.jsx'

const FILTERS = [
  ['all', 'Overall'],
  ['botw', 'Boss of the week'],
  ['sotw', 'Skill of the week'],
]
const PLACES = ['1st', '2nd', '3rd']
const shortDay = (d) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

function Trophy({ rank }) {
  return (
    <svg
      className="troph"
      viewBox="0 0 16 16"
      role="img"
      aria-label={`${PLACES[rank - 1]} place trophy`}
    >
      <path d="M4 1h8v2h3v3l-1 2h-2.3A4 4 0 0 1 9 10.5V12h2v1h1v2H4v-2h1v-1h2v-1.5A4 4 0 0 1 4.3 8H2L1 6V3h3V1Zm-1 4v1l.4.6H4V5H3Zm9 0v1.6h.6L13 6V5h-1Z" />
      <path className="sh" d="M6 2h1.4v5.4H6z" />
    </svg>
  )
}

/** Standings with shared ranks for equal points: 10, 7, 7, 5 → ranks 1, 2, 2, 4. */
function ranked(rows) {
  let rank = 0
  let previous = null
  return rows.map((r, i) => {
    if (!previous || r.pts !== previous.pts) rank = i + 1
    previous = r
    return { ...r, rank }
  })
}

function WeekPicture({ week }) {
  if (week.type === 'botw' && week.icon)
    return <img src={siteAsset(`icons/${week.icon}.png`)} alt="" />
  if (week.type === 'sotw' && SKILLS.includes(week.title)) {
    return <img className="sk" src={siteAsset(`skills/${week.title.toLowerCase()}.png`)} alt="" />
  }
  return (week.title || '?').slice(0, 2)
}

function FinishedWeek({ week, isAdmin, onRemove }) {
  const sorted = [...week.entries].sort((a, b) => b.score - a.score)
  const top = sorted[0]
  const start = parseDay(week.start)
  const end = parseDay(week.end)
  const unit = week.type === 'botw' ? 'kc' : 'xp'
  const womId = /^wom-\d+$/.test(week.id) ? week.id.slice(4) : ''
  return (
    <li>
      <span className="ai">
        <WeekPicture week={week} />
      </span>
      <div>
        <b>{week.title}</b>{' '}
        <span>
          · {week.type === 'botw' ? 'Boss' : 'Skill'} of the week
          {start && end ? ` · ${shortDay(start)} – ${shortDay(end)}` : ''}
        </span>
        <br />
        <span>
          Winner: {top ? `${top.name} (${top.score.toLocaleString()} ${unit})` : 'none'} ·{' '}
          {plural(week.entries.length, 'player')}
          {womId && (
            <>
              {' · '}
              <a
                href={`https://wiseoldman.net/competitions/${womId}`}
                target="_blank"
                rel="noopener"
              >
                Wise Old Man
              </a>
            </>
          )}
        </span>
        {week.entries.length > 0 && (
          <details className="ad">
            <summary>Full results</summary>
            <ol>
              {sorted.map((r, k) => (
                <li key={k}>
                  <span>{k + 1}</span>
                  <b>{r.name}</b>
                  <em>
                    {r.score.toLocaleString()} {unit}
                  </em>
                  <i>+{pointsForPlace(k)} pts</i>
                </li>
              ))}
            </ol>
          </details>
        )}
      </div>
      {isAdmin && (
        <button className="btn" onClick={onRemove}>
          Remove
        </button>
      )}
    </li>
  )
}

export default function LeaderboardsPage() {
  const store = useStore()
  const { isAdmin } = useAdmin()
  const historyDoc = useDoc('board/history')
  const history = cleanHistory(historyDoc)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [allPlayers, setAllPlayers] = useState(false)
  const [allWeeks, setAllWeeks] = useState(false)
  const tableBox = useRef(null)
  const weekList = useRef(null)

  const q = search.trim().toLowerCase()
  const standings = ranked(hiscoreStandings(history, filter))
  const rows = q ? standings.filter((r) => r.name.toLowerCase().includes(q)) : standings
  const limit = q || allPlayers ? 200 : 10
  const weeks = history
    .map((w, i) => ({ w, i }))
    .sort((a, b) => (b.w.end || '').localeCompare(a.w.end || '') || b.i - a.i)
    .map((x) => x.w)

  function remove(week) {
    const skip = cleanHistorySkip(historyDoc)
    if (/^wom-\d+$/.test(week.id)) skip.push(week.id)
    saveHistory(
      store,
      history.filter((x) => x.id !== week.id),
      skip,
    )
  }

  return (
    <div id="v-leaderboards">
      <section className="lbs">
        <h2>Clan hiscores</h2>
        <p className="sub">
          All-time points from Boss of the Week and Skill of the Week. Each finished week: 1st 10
          points, 2nd 7, 3rd 5, and 1 point for everyone else who took part.
        </p>
        <div className="hsbar">
          <div className="seg" role="tablist" aria-label="Filter">
            {FILTERS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-hs={id}
                aria-pressed={filter === id ? 'true' : 'false'}
                onClick={() => {
                  setFilter(id)
                  setAllPlayers(false)
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            type="search"
            id="hsFind"
            placeholder="Find a player"
            aria-label="Find a player"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="hsbox" ref={tableBox}>
          <table className="hs">
            <thead>
              <tr>
                <th className="r">Rank</th>
                <th>Player</th>
                <th className="r">Points</th>
                <th className="r" title="1st places">
                  1st
                </th>
                <th className="r" title="2nd places">
                  2nd
                </th>
                <th className="r" title="3rd places">
                  3rd
                </th>
                <th className="r">Weeks</th>
              </tr>
            </thead>
            <tbody id="hsBody">
              {rows.length ? (
                rows.slice(0, limit).map((r) => (
                  <tr key={r.name.toLowerCase()} className={r.rank <= 3 ? 't' + r.rank : ''}>
                    <td className="r rk">
                      <span className="rkb">{r.rank}</span>
                    </td>
                    <td className="nm">
                      {r.name}
                      {r.rank <= 3 && <Trophy rank={r.rank} />}
                    </td>
                    <td className="r pts">{r.pts}</td>
                    <td className="r">{r.g}</td>
                    <td className="r">{r.s}</td>
                    <td className="r">{r.b}</td>
                    <td className="r">{r.wk}</td>
                  </tr>
                ))
              ) : (
                <tr className="none">
                  <td colSpan={7}>
                    {q
                      ? 'No player matches that name.'
                      : 'No finished weeks yet. Points appear here once an admin finishes a Boss or Skill of the Week.'}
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
            id="hsMore"
            hidden={!!q || rows.length <= 10}
            onClick={() => {
              setAllPlayers(!allPlayers)
              // After the list shrinks, keep the table in view.
              if (allPlayers)
                requestAnimationFrame(() => tableBox.current?.scrollIntoView({ block: 'nearest' }))
            }}
          >
            {allPlayers ? 'Show top 10 only' : `See more (${Math.min(rows.length, 200) - 10} more)`}
          </button>
        </div>
        <WomSection history={history} />
        <h3 className="arch">Finished weeks</h3>
        <ol className="archl" id="archList" ref={weekList}>
          {weeks.length ? (
            weeks
              .slice(0, allWeeks ? 300 : 10)
              .map((w) => (
                <FinishedWeek key={w.id} week={w} isAdmin={isAdmin} onRemove={() => remove(w)} />
              ))
          ) : (
            <li className="empty">No finished weeks yet.</li>
          )}
        </ol>
        <div className="hsmore">
          <button
            className="btn"
            type="button"
            id="archMore"
            hidden={weeks.length <= 10}
            onClick={() => {
              setAllWeeks(!allWeeks)
              if (allWeeks)
                requestAnimationFrame(() => weekList.current?.scrollIntoView({ block: 'nearest' }))
            }}
          >
            {allWeeks ? 'Show fewer' : `See more (${weeks.length - 10} more)`}
          </button>
        </div>
      </section>
    </div>
  )
}
