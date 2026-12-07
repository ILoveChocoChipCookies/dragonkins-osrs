import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAdmin } from '../../auth/admin.js'
import Modal from '../../components/Modal.jsx'
import RankBadge from '../../components/RankBadge.jsx'
import { useDoc } from '../../data/hooks.js'
import { cleanBoardConfig, cleanHistory } from '../../data/schema.js'
import { hiscoreStandings } from '../../game/hiscores.js'
import { RANKS, STAFF_RANKS, memberFor, normaliseName } from '../../game/ranks.js'
import { longDay } from '../../lib/dates.js'
import { formatCount, formatShort } from '../../lib/format.js'
import { womGroupId } from '../../lib/wom.js'
import { useWomMembers } from '../../wom/useWomMembers.js'

const DAY_MS = 864e5
const COLUMNS = [
  ['n', 'Name'],
  ['role', 'Rank'],
  ['joined', 'Joined'],
  ['lvl', 'Total level'],
  ['xp', 'XP'],
  ['ehp', 'EHP'],
  ['ehb', 'EHB'],
  ['clog', 'Collection log'],
  ['pts', 'Clan points'],
]
const NUMBER_COLUMNS = ['lvl', 'xp', 'ehp', 'ehb', 'clog', 'pts']
const FILTERS = [
  ['all', 'All'],
  ['staff', 'Staff'],
  ['templar', 'Templar & special'],
  ['iron', 'Ironmen'],
]
/** Wise Old Man account types: [name, chat badge on the OSRS Wiki]. */
const ACCOUNTS = {
  ironman: ['Ironman', 'Ironman_chat_badge'],
  hardcore: ['Hardcore ironman', 'Hardcore_ironman_chat_badge'],
  ultimate: ['Ultimate ironman', 'Ultimate_ironman_chat_badge'],
}

/** Clicking a column: the same one flips the order; a new one starts in its natural order. */
const firstDirection = (k) => (k === 'n' || k === 'joined' ? 1 : -1)

/** A rank's place when sorting by rank: staff first, then the champion, special ranks, the ladder. */
function rankOrder(role) {
  const r = RANKS[role]
  if (!r) return 0
  if (r.kind === 'staff') return 100 + (4 - STAFF_RANKS.findIndex((x) => x[0] === role))
  return r.kind === 'champ' ? 60 : r.kind === 'special' ? 50 : r.i || 0
}

const roleLabel = (role) =>
  RANKS[role]
    ? RANKS[role].l
    : role
      ? role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      : 'Member'

function Role({ role }) {
  return RANKS[role] ? <RankBadge rank={role} /> : roleLabel(role)
}

/** An ironman badge; a coloured dot if the Wiki picture doesn't load. */
function AccountIcon({ type }) {
  const [failed, setFailed] = useState(false)
  const account = ACCOUNTS[type]
  if (!account) return null
  if (failed) return <span className={'acct ' + type} title={account[0]} />
  return (
    <img
      className="acct"
      src={`https://oldschool.runescape.wiki/images/${account[1]}.png`}
      alt={account[0]}
      title={account[0]}
      onError={() => setFailed(true)}
    />
  )
}

function matchesFilter(filter, r) {
  if (filter === 'staff') return RANKS[r.role]?.kind === 'staff'
  if (filter === 'templar')
    return r.role === 'templar' || RANKS[r.role]?.kind === 'special' || r.role === 'smiter'
  if (filter === 'iron') return r.type !== 'regular' && r.type !== 'unknown'
  return true
}

function Activity({ rows, now }) {
  const n = rows.length
  const active = rows.filter((r) => r.changed && now - new Date(r.changed) < 7 * DAY_MS).length
  const inactive = rows.filter((r) => !r.changed || now - new Date(r.changed) > 30 * DAY_MS).length
  const percent = n ? Math.round((active / n) * 100) : 0
  const [width, setWidth] = useState(0)
  // Set the width one frame later, so the bar grows into place.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setWidth(percent))
    return () => cancelAnimationFrame(frame)
  }, [percent])
  return (
    <section className="mact" id="mAct" hidden={!n}>
      <div className="mah">
        <span>Activity</span>
      </div>
      <div className="mrow">
        <b>Active members in the last 7 days</b>
        <span>
          <em id="mAP">{percent}%</em> ·{' '}
          <span id="mAN">
            {active.toLocaleString()} of {n.toLocaleString()} members
          </span>
        </span>
      </div>
      <div
        className="mtrack"
        role="progressbar"
        aria-label="Active members in the last 7 days"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow={n ? percent : undefined}
        id="mABar"
      >
        <div className="mfill" id="mAF" style={width ? { width: width + '%' } : undefined} />
      </div>
      <p className="mina">
        <b id="mAI">{inactive.toLocaleString()}</b> members inactive for 30+ days
      </p>
    </section>
  )
}

const ordinal = (i) => (i === 0 ? '🥇 1st' : i === 1 ? '🥈 2nd' : i === 2 ? '🥉 3rd' : `${i + 1}th`)

/** A member's card: rank, stats, Boss and Skill of the Week places, and links. */
function Profile({ member, history, isAdmin, now }) {
  const key = normaliseName(member.n)
  const weeks = history
    .map((w) => {
      const sorted = [...w.entries].sort((a, b) => b.score - a.score)
      const i = sorted.findIndex((e) => normaliseName(e.name) === key)
      return i < 0 ? null : { w, i, score: sorted[i].score }
    })
    .filter(Boolean)
    .sort((a, b) => (b.w.end || '').localeCompare(a.w.end || ''))
  const account = ACCOUNTS[member.type]
  return (
    <form method="dialog">
      <h3 id="mDT">{member.n}</h3>
      <div id="mDB">
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <Role role={member.role} />
          <span style={{ color: 'var(--mute)', fontSize: 14 }}>
            {member.joined
              ? `Joined ${longDay(member.joined)} (${memberFor(member.joined, now)})`
              : ''}
            {account && (
              <>
                {' · '}
                <AccountIcon type={member.type} /> {account[0]}
              </>
            )}
          </span>
        </div>
        <div className="mp">
          <div>
            <b>{formatCount(member.lvl)}</b>
            <span>total level</span>
          </div>
          <div>
            <b>{member.xp ? formatShort(member.xp) : '–'}</b>
            <span>total XP</span>
          </div>
          <div>
            <b>{formatCount(member.clog)}</b>
            <span>collection log</span>
          </div>
          <div>
            <b>{formatCount(member.ehp)}</b>
            <span>EHP</span>
          </div>
          <div>
            <b>{formatCount(member.ehb)}</b>
            <span>EHB</span>
          </div>
          <div>
            <b>{member.pts || 0}</b>
            <span>clan points</span>
          </div>
        </div>
        <h4 style={{ margin: '10px 0 0', color: 'var(--gold2)' }}>Boss and Skill of the week</h4>
        {weeks.length ? (
          <ul className="mph">
            {weeks.slice(0, 30).map((x) => (
              <li key={x.w.id}>
                <span>
                  {x.w.title}{' '}
                  <small style={{ color: 'var(--mute)' }}>
                    {x.w.type === 'botw' ? 'BOTW' : 'SOTW'}
                    {x.w.end ? ' · ' + longDay(x.w.end) : ''}
                  </small>
                </span>
                <span>
                  {ordinal(x.i)} · {x.score.toLocaleString()} {x.w.type === 'botw' ? 'kc' : 'xp'}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p style={{ color: 'var(--mute)', margin: '6px 0 0' }}>No finished weeks yet.</p>
        )}
        <div className="mlinks">
          <a
            className="btn"
            href={`https://wiseoldman.net/players/${encodeURIComponent(member.user)}`}
            target="_blank"
            rel="noopener"
          >
            Wise Old Man profile
          </a>
          <a
            className="btn"
            href={`https://secure.runescape.com/m=hiscore_oldschool/hiscorepersonal?user1=${encodeURIComponent(member.n)}`}
            target="_blank"
            rel="noopener"
          >
            OSRS hiscores
          </a>
          {isAdmin && (
            <Link className="btn" to="/ranks">
              Rank tracker
            </Link>
          )}
        </div>
      </div>
      <div className="rbtns" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
        <button className="btn">Close</button>
      </div>
    </form>
  )
}

export default function MembersPage() {
  const { isAdmin } = useAdmin()
  const config = useDoc('board/config', cleanBoardConfig)
  const history = useDoc('board/history', cleanHistory)
  const groupId = womGroupId(config.wom)
  const members = useWomMembers(groupId)
  const [sort, setSort] = useState({ k: 'lvl', d: -1 })
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [open, setOpen] = useState(null)

  const points = new Map(hiscoreStandings(history).map((r) => [normaliseName(r.name), r.pts]))
  const rows = members.rows.map((r) => ({ ...r, pts: points.get(normaliseName(r.n)) || 0 }))
  const ready = members.ok === true
  const n = rows.length
  const withLevel = rows.filter((r) => r.lvl)
  const q = normaliseName(search)
  const list = rows.filter((r) => (q ? normaliseName(r.n).includes(q) : matchesFilter(filter, r)))
  list.sort((a, b) => {
    let x = a[sort.k]
    let y = b[sort.k]
    if (sort.k === 'role') {
      x = rankOrder(a.role)
      y = rankOrder(b.role)
    }
    if (typeof x === 'string') return sort.d * x.localeCompare(y)
    return sort.d * (x - y) || a.n.localeCompare(b.n)
  })
  const limit = showAll || q ? 2000 : 50
  const stat = (value) => (ready ? value : '–')
  const profile = open && rows.find((r) => r.n === open)

  return (
    <div id="v-members">
      <div className="mw">
        <h2>Members</h2>
        <p className="sub" id="mSub">
          {ready
            ? 'Every Dragonkins member, live from Wise Old Man. Click a name for their profile.'
            : 'Every Dragonkins member, live from Wise Old Man.'}
        </p>
        <div className="mstats">
          <div>
            <b id="mSN">{stat(n.toLocaleString())}</b>
            <span>Members</span>
          </div>
          <div>
            <b id="mSB">{stat(Math.round(rows.reduce((a, r) => a + r.ehb, 0)).toLocaleString())}</b>
            <span>Clan EHB</span>
          </div>
          <div>
            <b id="mSX">{stat(formatShort(rows.reduce((a, r) => a + r.xp, 0)))}</b>
            <span>Clan XP</span>
          </div>
          <div>
            <b id="mSR">
              {stat(
                members.raid == null
                  ? '…'
                  : members.raid >= 1e4
                    ? formatShort(members.raid)
                    : members.raid.toLocaleString(),
              )}
            </b>
            <span>Raid KC · 30 days</span>
          </div>
          <div>
            <b id="mSG">{stat(members.gain == null ? '…' : formatShort(members.gain))}</b>
            <span>XP · 30 days</span>
          </div>
          <div>
            <b id="mSL">
              {stat(
                withLevel.length
                  ? Math.round(
                      withLevel.reduce((a, r) => a + r.lvl, 0) / withLevel.length,
                    ).toLocaleString()
                  : '–',
              )}
            </b>
            <span>Avg total level</span>
          </div>
          <div>
            <b id="mSC">{stat(rows.reduce((a, r) => a + r.clog, 0).toLocaleString())}</b>
            <span>Collection log</span>
          </div>
        </div>
        {ready ? (
          <Activity rows={rows} now={members.loadedAt} />
        ) : (
          <section className="mact" id="mAct" hidden />
        )}
        <div className="mbar">
          <div className="seg" id="mSeg">
            {FILTERS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-mf={id}
                aria-pressed={filter === id ? 'true' : 'false'}
                onClick={() => {
                  setFilter(id)
                  setShowAll(false)
                  setSearch('')
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            type="search"
            id="mFind"
            placeholder="Find a member"
            aria-label="Find a member"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="hsbox mbox">
          <table className="hs mt">
            <thead>
              <tr id="mHead">
                {COLUMNS.map(([k, label]) => (
                  <th
                    key={k}
                    className={NUMBER_COLUMNS.includes(k) ? 'r' : ''}
                    aria-sort={sort.k === k ? (sort.d > 0 ? 'ascending' : 'descending') : undefined}
                  >
                    <button
                      type="button"
                      data-ms={k}
                      onClick={() =>
                        setSort(sort.k === k ? { k, d: -sort.d } : { k, d: firstDirection(k) })
                      }
                    >
                      {label}
                      {sort.k === k && <span className="ar">{sort.d > 0 ? '▲' : '▼'}</span>}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody id="mBody">
              {!ready ? (
                <tr>
                  <td className="mload" colSpan={9}>
                    {members.ok === false || !groupId
                      ? "Wise Old Man can't be reached from this copy of the site. The members list shows on the GitHub site."
                      : 'Loading members…'}
                  </td>
                </tr>
              ) : list.length ? (
                list.slice(0, limit).map((r) => (
                  <tr key={r.n}>
                    <td className="nm">
                      <button type="button" data-mp={r.n} onClick={() => setOpen(r.n)}>
                        {r.n}
                        <AccountIcon type={r.type} />
                      </button>
                    </td>
                    <td>
                      <Role role={r.role} />
                    </td>
                    <td>{r.joined ? longDay(r.joined) : '–'}</td>
                    <td className="r">{formatCount(r.lvl)}</td>
                    <td className="r">{r.xp ? formatShort(r.xp) : '–'}</td>
                    <td className="r">{formatCount(r.ehp)}</td>
                    <td className="r">{formatCount(r.ehb)}</td>
                    <td className="r">{formatCount(r.clog)}</td>
                    <td className="r">
                      <b style={{ color: 'var(--gold2)' }}>{r.pts || '–'}</b>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="mload" colSpan={9}>
                    No members match.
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
            id="mMore"
            hidden={!ready || list.length <= 50 || !!q}
            onClick={() => setShowAll(!showAll)}
          >
            {showAll ? 'Show fewer' : `See more (${list.length - 50} more)`}
          </button>
        </div>
      </div>
      <Modal id="mDlg" open={!!profile} onClose={() => setOpen(null)}>
        {profile && (
          <Profile member={profile} history={history} isAdmin={isAdmin} now={members.loadedAt} />
        )}
      </Modal>
    </div>
  )
}
