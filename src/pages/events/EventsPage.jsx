import { useState } from 'react'
import { Link } from 'react-router'
import { useAdmin } from '../../auth/admin.js'
import EventCard from '../../components/EventCard.jsx'
import EventEditor from '../../components/EventEditor.jsx'
import BingoLiveDialog from '../../components/BingoLiveDialog.jsx'
import { useDoc, useStore } from '../../data/hooks.js'
import { saveDoc } from '../../data/save.js'
import {
  cleanBilBoard,
  cleanBoardConfig,
  cleanEvents,
  cleanHistory,
  cleanHistorySkip,
  cleanRaceBoard,
  cleanSaysBoard,
  cleanWeek,
} from '../../data/schema.js'
import { parseDay } from '../../lib/dates.js'
import { useWom } from '../../wom/womContext.js'
import WeekCard from './WeekCard.jsx'

const cleanBotw = (d) => cleanWeek(d, true)
const cleanSotw = (d) => cleanWeek(d, false)
const HISCORES_LINK = {
  textDecoration: 'none',
  display: 'inline-flex',
  alignItems: 'center',
  color: 'var(--ink)',
}

/** Events in their three lists: happening now, upcoming, and past (newest first, at most 10). */
function sortEvents(events) {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date))
  const isOver = (e) => parseDay(e.end || e.date) < today
  return {
    live: sorted.filter((e) => e.status === 'live'),
    upcoming: sorted.filter((e) => e.status === 'scheduled' && !isOver(e)),
    past: sorted
      .filter((e) => e.status === 'ended' || (e.status === 'scheduled' && isOver(e)))
      .reverse(),
  }
}

/** A feature card's admin line: "Admin: the tile race is live." and a Start/Stop button. */
function LiveAdmin({ id, textId, buttonId, text, button, onClick }) {
  const { isAdmin } = useAdmin()
  return (
    <div className="liveadm" id={id} hidden={!isAdmin}>
      <span id={textId}>{text}</span>
      <button className="btn" type="button" id={buttonId} onClick={onClick}>
        {button}
      </button>
    </div>
  )
}

function Badge({ id, on, off = 'Ended' }) {
  return (
    <span className={'badge' + (on ? '' : ' off')} id={id}>
      {on ? 'Live now' : off}
    </span>
  )
}

export default function EventsPage() {
  const store = useStore()
  const { isAdmin } = useAdmin()
  const config = useDoc('board/config', cleanBoardConfig)
  const events = useDoc('board/events', cleanEvents)
  const race = useDoc('board/race', cleanRaceBoard)
  const says = useDoc('board/says', cleanSaysBoard)
  const bil = useDoc('board/bil', cleanBilBoard)
  const botw = useDoc('board/botw', cleanBotw)
  const sotw = useDoc('board/sotw', cleanSotw)
  const historyDoc = useDoc('board/history')
  const history = cleanHistory(historyDoc)
  const skip = cleanHistorySkip(historyDoc)
  const wom = useWom()
  const [editing, setEditing] = useState(null)
  const [askBingo, setAskBingo] = useState(false)
  const bingoOn = config.live !== false
  const lists = sortEvents(events)

  const setStatus = (id, status) =>
    saveDoc(store, 'board/events', {
      list: events.map((x) => (x.id === id ? { ...x, status } : x)),
    })

  const adminButtons = (e) =>
    isAdmin && (
      <div className="acts">
        {e.status === 'scheduled' ? (
          <button className="btn go" onClick={() => setStatus(e.id, 'live')}>
            Go live
          </button>
        ) : e.status === 'live' ? (
          <button className="btn" onClick={() => setStatus(e.id, 'ended')}>
            End event
          </button>
        ) : (
          <button className="btn" onClick={() => setStatus(e.id, 'scheduled')}>
            Reopen
          </button>
        )}
        <button className="btn" onClick={() => setEditing({ event: e })}>
          Edit
        </button>
      </div>
    )

  const card = (kind) => (e) => (
    <EventCard key={e.id} event={e} kind={kind} actions={adminButtons(e)} />
  )

  return (
    <div id="v-events">
      <section className="evs">
        <h2>Events</h2>
        <p className="sub">Clan competitions, mass trips and get-togethers.</p>
        <Link className="feat" to="/bingo">
          <div className="art" aria-hidden="true" />
          <div className="tx">
            <Badge id="fBadge" on={bingoOn} />
            <h3 id="fEvent">{config.event || 'Bingo event'}</h3>
            <p id="fInfo">
              A 5×5 board drawn from 64 bosses. Pick your team, log your drops and climb the board.
            </p>
            <span className="go" id="fGo">
              {bingoOn ? 'Open the bingo board' : 'View final results'}
            </span>
          </div>
        </Link>
        <LiveAdmin
          id="liveAdm"
          textId="liveTxt"
          buttonId="liveBtn2"
          text={bingoOn ? 'Admin: the bingo event is live.' : 'Admin: the bingo event is stopped.'}
          button={bingoOn ? 'Stop event' : 'Start event'}
          onClick={() => setAskBingo(true)}
        />
        <Link className="feat race" to="/race">
          <div className="art" aria-hidden="true" />
          <div className="tx">
            <Badge id="rfBadge" on={race.live} />
            <h3>Dragonkins Tile Race</h3>
            <p id="rfInfo">
              Snakes and ladders, OSRS style. 48 tiles of bosses that get harder as you climb: get
              the drop, roll the dice, climb the ladders and dodge the snakes.
            </p>
            <span className="go" id="rfGo">
              {race.live ? 'Open the tile race' : 'View final standings'}
            </span>
          </div>
        </Link>
        <LiveAdmin
          id="rLiveAdm"
          textId="rLiveTxt"
          buttonId="rLiveBtn2"
          text={race.live ? 'Admin: the tile race is live.' : 'Admin: the tile race is stopped.'}
          button={race.live ? 'Stop race' : 'Start race'}
          onClick={() => saveDoc(store, 'board/race', { ...race, live: !race.live })}
        />
        <Link className="feat says" to="/says">
          <div className="art" aria-hidden="true" />
          <div className="tx">
            <Badge id="sfBadge" on={says.live} />
            <h3>Nella Says</h3>
            <p>
              Up to 20 players, each with their own random task. Do it only when Nella says so. If
              she didn&apos;t say it, call her out.
            </p>
            <span className="go" id="sfGo">
              {says.live ? 'Get your task' : 'View final scores'}
            </span>
          </div>
        </Link>
        <LiveAdmin
          id="sLiveAdm"
          textId="sLiveTxt"
          buttonId="sLiveBtn2"
          text={says.live ? 'Admin: Nella Says is live.' : 'Admin: Nella Says is stopped.'}
          button={says.live ? 'Stop event' : 'Start event'}
          onClick={() => saveDoc(store, 'board/says', { ...says, live: !says.live })}
        />
        <Link className="feat bilf" to="/bil">
          <div className="art" aria-hidden="true">
            <div className="bart">
              <small>Who wants to be a</small>
              <b>BILLIONAIRE</b>
            </div>
          </div>
          <div className="tx">
            <Badge id="bfBadge" on={bil.live} off="Not running" />
            <h3>Who Wants to Be a Billionaire</h3>
            <p>
              Up to 50 players take the hot seat: 50 OSRS Wiki questions against the clock, with
              1,000,000,000 gp at the top of the ladder.
            </p>
            <span className="go">Take the hot seat</span>
          </div>
        </Link>
        <div className="evhead">
          <h3>Weekly competitions</h3>
          <Link className="btn" to="/leaderboards" style={HISCORES_LINK}>
            See clan hiscores
          </Link>
        </div>
        <div className="wk">
          {['botw', 'sotw'].map((kind) => (
            <WeekCard
              key={kind}
              kind={kind}
              week={kind === 'botw' ? botw : sotw}
              competition={wom.comps[kind]}
              liveGains={wom.weeks[kind]}
              history={history}
              skip={skip}
            />
          ))}
        </div>
        <div id="evNowWrap" hidden={!lists.live.length}>
          <div className="evhead">
            <h3>Happening now</h3>
          </div>
          <ol className="evlist" id="evNow">
            {lists.live.map(card('live'))}
          </ol>
        </div>
        <div className="evhead">
          <h3>Upcoming events</h3>
          <button
            className="btn gold"
            id="evAdd"
            hidden={!isAdmin}
            onClick={() => setEditing({ event: null })}
          >
            Add event
          </button>
        </div>
        <ol className="evlist" id="evUp">
          {lists.upcoming.length ? (
            lists.upcoming.map(card('up'))
          ) : (
            <li className="evnone">
              No other events scheduled yet. Check back soon or ask in the Discord.
            </li>
          )}
        </ol>
        <div id="evPastWrap" hidden={!lists.past.length}>
          <div className="evhead">
            <h3>Past events</h3>
          </div>
          <ol className="evlist" id="evPast">
            {lists.past.slice(0, 10).map(card('past'))}
          </ol>
        </div>
      </section>
      <EventEditor
        editing={isAdmin ? editing : null}
        events={events}
        onClose={() => setEditing(null)}
      />
      <BingoLiveDialog
        open={askBingo && isAdmin}
        on={bingoOn}
        onClose={() => setAskBingo(false)}
        onYes={() => saveDoc(store, 'board/config', { ...config, live: !bingoOn })}
      />
    </div>
  )
}
