import { useState } from 'react'
import { useAdmin } from '../../auth/admin.js'
import { useDoc, useStore } from '../../data/hooks.js'
import { saveDoc } from '../../data/save.js'
import { cleanBoardConfig } from '../../data/schema.js'
import { timeAgo } from '../../lib/dates.js'
import { siteAsset } from '../../lib/siteAssets.js'
import { missingCompetitions, womGroupId } from '../../lib/wom.js'
import { findGroups } from '../../wom/client.js'
import { useWom } from '../../wom/womContext.js'

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

/** The line under "Live from Wise Old Man". */
function summary(wom, id) {
  if (!id) {
    return "Not connected yet. Connect your clan's Wise Old Man group below and Boss and Skill of the week will fill in automatically."
  }
  if (wom.ok === null) return 'Loading from Wise Old Man…'
  if (wom.ok === false) {
    return "Wise Old Man can't be reached from this copy of the site. Live data shows on the GitHub site."
  }
  const c = wom.counts
  const found = !c
    ? 'checking competitions…'
    : c.botw + c.sotw
      ? `${c.botw} boss and ${c.sotw} skill competition${c.botw + c.sotw === 1 ? '' : 's'} found for Boss and Skill of the week`
      : c.all
        ? `${plural(c.all, 'competition')} found, but none are for a boss or a skill`
        : 'no competitions found in this group on Wise Old Man yet'
  return `${wom.group?.name || 'Group'} · ${wom.group?.memberCount ?? 0} members · ${found}`
}

/** "Live from Wise Old Man" on the Leaderboards page, with the group settings for admins. */
export default function WomSection({ history }) {
  const store = useStore()
  const { isAdmin } = useAdmin()
  const wom = useWom()
  const config = useDoc('board/config', cleanBoardConfig)
  const skipDoc = useDoc('board/history')
  const [updating, setUpdating] = useState(false)
  const [message, setMessage] = useState('')
  const [results, setResults] = useState([])
  const id = womGroupId(config.wom)
  const ready = !!id && wom.ok === true
  const skipped = new Set(Array.isArray(skipDoc?.skip) ? skipDoc.skip.map(String) : [])
  const missing = ready ? missingCompetitions(wom.past, history, skipped).length : 0

  async function update() {
    if (updating) return
    setUpdating(true)
    const next = await wom.reload(true)
    if (next.ok && isAdmin && missingCompetitions(next.past, history, skipped).length) {
      await wom.importAll(setMessage)
    }
    setUpdating(false)
  }

  async function search(e) {
    e.preventDefault()
    const q = e.currentTarget.elements.womQ.value.trim()
    if (!q) return
    setResults([])
    setMessage('Searching…')
    try {
      const list = await findGroups(q)
      setMessage(
        list.length
          ? "Pick your clan's group:"
          : 'No groups found with that name. Check the spelling on wiseoldman.net.',
      )
      setResults(list)
    } catch (x) {
      setMessage(
        x && x.message === '404'
          ? 'No group with that ID.'
          : "Wise Old Man can't be reached from this copy of the site. Do this on the GitHub site.",
      )
    }
  }

  function pickGroup(groupId) {
    setResults([])
    setMessage('Connected.')
    saveDoc(store, 'board/config', { ...config, wom: groupId })
  }

  const gains = wom.gain
    .filter((x) => (+x?.data?.gained || 0) > 0)
    .sort((a, b) => b.data.gained - a.data.gained)
    .slice(0, 10)

  return (
    <section className="wom" id="womSec" hidden={!id && !isAdmin}>
      <div className="womh">
        <img src={siteAsset('skills/overall.png')} alt="" />
        <div>
          <h3 className="arch" style={{ margin: 0 }}>
            Live from Wise Old Man
          </h3>
          <p className="wsub" id="womSub">
            {summary(wom, id)}
          </p>
        </div>
        <div className="wbtns">
          <button
            className="btn gold"
            type="button"
            id="womUpd"
            hidden={!id || wom.ok === false}
            disabled={updating}
            onClick={update}
          >
            {updating ? 'Updating…' : 'Update'}
          </button>
          <a
            className="btn"
            id="womLink"
            target="_blank"
            rel="noopener"
            hidden={!id}
            href={id ? `https://wiseoldman.net/groups/${id}` : undefined}
          >
            Open on Wise Old Man
          </a>
        </div>
      </div>
      <p className="wupd" id="womUpdTxt">
        {updating
          ? 'Getting the latest from Wise Old Man…'
          : wom.ok === true && wom.loadedAt
            ? `Last updated ${new Date(wom.loadedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}. It also updates by itself every 10 minutes.`
            : ''}
      </p>
      <div className="womg" id="womLists" hidden={!ready}>
        <div className="wbox">
          <h4>Top XP gained this week</h4>
          <ol className="wl" id="womGain">
            {gains.length ? (
              gains.map((x, k) => (
                <li key={k}>
                  <span className="k">{k + 1}</span>
                  <span className="n">{x.player.displayName}</span>
                  <span className="v">+{Math.floor(x.data.gained).toLocaleString()} xp</span>
                </li>
              ))
            ) : (
              <li className="none">No XP gained this week yet.</li>
            )}
          </ol>
        </div>
        <div className="wbox">
          <h4>Recent achievements</h4>
          <ol className="wl" id="womAch">
            {wom.ach.length ? (
              wom.ach.slice(0, 10).map((x, k) => (
                <li key={k}>
                  <span className="k">🏆</span>
                  <span className="n">{x?.player?.displayName || ''}</span>
                  <span className="d">{timeAgo(x.createdAt)}</span>
                  <span className="a">{x.name || ''}</span>
                </li>
              ))
            ) : (
              <li className="none">No achievements yet.</li>
            )}
          </ol>
        </div>
      </div>
      <form className="womadm" id="womAdm" hidden={!isAdmin} onSubmit={search}>
        <details id="womChg">
          <summary>Change Wise Old Man group</summary>
          <div className="wrow">
            <input
              type="text"
              id="womQ"
              name="womQ"
              placeholder="Search by group name, or type the group ID"
              aria-label="Wise Old Man group"
            />
            <button className="btn gold" type="submit">
              Search
            </button>
            <button
              className="btn"
              type="button"
              id="womOff"
              hidden={!config.wom}
              onClick={() => {
                setMessage('Disconnected.')
                saveDoc(store, 'board/config', { ...config, wom: 0 })
              }}
            >
              Disconnect
            </button>
          </div>
        </details>
        <div className="wrow" id="womImpRow" hidden={!ready}>
          <button
            className="btn gold"
            type="button"
            id="womImp"
            disabled={wom.importing}
            onClick={() => wom.importAll(setMessage)}
          >
            Import all past weeks
          </button>
          <span className="wsub" id="womImpTxt">
            {ready &&
              (missing
                ? `${missing} finished Boss/Skill of the week competition${missing === 1 ? '' : 's'} on Wise Old Man not on the clan hiscores yet.`
                : `All ${wom.past.length} finished competitions are on the clan hiscores.`)}
          </span>
        </div>
        <p className="wmsg" id="womMsg">
          {message}
        </p>
        <ol className="wres" id="womRes">
          {results.map((x) => (
            <li key={x.id}>
              <span>
                <b>{x.name}</b>{' '}
                <small>
                  · ID {+x.id} · {+x.memberCount || 0} members{x.verified ? ' · verified' : ''}
                </small>
              </span>
              <button className="btn gold" type="button" onClick={() => pickGroup(+x.id)}>
                Use this group
              </button>
            </li>
          ))}
        </ol>
      </form>
    </section>
  )
}
