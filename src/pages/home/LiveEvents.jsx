import { Link } from 'react-router'
import EventCard from '../../components/EventCard.jsx'
import TeamHelm from '../../components/TeamHelm.jsx'
import { boardLayout, scoreTeam } from '../../game/bingo.js'
import { BIL_QUESTION_COUNT, bilPlayerColor } from '../../game/billionaire.js'
import { racePlayers, raceStandings } from '../../game/race.js'
import { emptySaysPlayer, saysStandings } from '../../game/says.js'
import { cleanColor } from '../../data/schema.js'
import { formatGp, formatPoints } from '../../lib/format.js'
import { symbolFor } from '../../lib/clanSymbols.js'

const INFO = { margin: 0, color: '#b1c4d9' }
const CTAS = { justifyContent: 'flex-start', marginTop: 0 }
const NONE = { display: 'block', color: 'var(--mute)' }

/** The "Live event(s)" section: bingo, Tile Race, Nella Says, Billionaire, then other live events. */
export default function LiveEvents({
  config,
  events,
  marks,
  icons,
  race,
  raceTeams,
  says,
  saysPlayers,
  bil,
  bilRuns,
}) {
  const bingoOn = config.live !== false
  const liveEvents = [...events]
    .sort((a, b) => a.date.localeCompare(b.date))
    .filter((e) => e.status === 'live')
  const others = liveEvents.length + (race.live ? 1 : 0) + (says.live ? 1 : 0) + (bil.live ? 1 : 0)
  return (
    <div className="wrap sec" id="homeLive" hidden={!bingoOn && !others}>
      <h2 id="homeLiveH">{(bingoOn ? 1 : 0) + others > 1 ? 'Live events' : 'Live event'}</h2>
      <p className="sub" id="homeLiveSub">
        {bingoOn ? 'Standings update as teams stamp tiles.' : 'Happening now in Dragonkins.'}
      </p>
      <BingoCard config={config} marks={marks} icons={icons} hidden={!bingoOn} />
      {race.live ? (
        <RaceCard race={race} teams={raceTeams} bingoTeams={config.teams} icons={icons} />
      ) : (
        <div className="live hrace2" id="homeRace" hidden />
      )}
      {says.live ? (
        <SaysCard says={says} states={saysPlayers} icons={icons} />
      ) : (
        <div className="live hsays" id="homeSays" hidden />
      )}
      {bil.live ? (
        <BilCard bil={bil} runs={bilRuns} />
      ) : (
        <div className="live hbil" id="homeBil" hidden />
      )}
      <ol className="evlist hlive" id="homeOthers">
        {liveEvents.map((e) => (
          <EventCard key={e.id} event={e} kind="live" />
        ))}
      </ol>
    </div>
  )
}

function Stat({ id, value, label }) {
  return (
    <div>
      <b id={id}>{value}</b>
      <span>{label}</span>
    </div>
  )
}

function BingoCard({ config, marks, icons, hidden }) {
  const layout = boardLayout(config.layout)
  const onBoard = new Set(layout)
  const rows = config.teams
    .map((team, i) => ({ team, i, ...scoreTeam(layout, marks.marks, i) }))
    .sort((a, b) => b.pts - a.pts || b.tiles - a.tiles)
  const tiles = [...marks.marks].filter((k) => onBoard.has(+k.split('-')[1])).length
  const drops = [...marks.info.entries()].filter(([k, v]) => v.drop && marks.marks.has(k)).length
  return (
    <div className="live" id="homeBingo" hidden={hidden}>
      <div>
        <span className="badge">Live now</span>
        <h3 id="hEvent">{config.event || 'Bingo event'}</h3>
        <p style={INFO}>
          25 boss tiles on a 5×5 board, drawn from 64 bosses. Rows further down are harder and worth
          more, and full lines earn a bonus.
        </p>
        <div className="stats">
          <Stat id="sTeams" value={config.teams.length} label="teams" />
          <Stat id="sTiles" value={tiles} label="tiles stamped" />
          <Stat id="sDrops" value={drops} label="drops logged" />
        </div>
        <div className="ctas" style={CTAS}>
          <Link className="cta1" to="/bingo">
            Go to the board
          </Link>
        </div>
      </div>
      <ol className="top3" id="top3">
        {rows.slice(0, 3).map((r, k) => (
          <li key={r.i}>
            <span className="rk">{k + 1}</span>
            <TeamHelm color={cleanColor(r.team.color)} symbol={symbolFor(icons, 't' + r.i)} />
            <span className="nm">{r.team.name}</span>
            <span className="pt">{formatPoints(r.pts)}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

const LADDER = /climbed a ladder|completed the ladder tile/g
const SNAKE = /slid down a snake/g

function RaceCard({ race, teams, bingoTeams, icons }) {
  const players = racePlayers(race, bingoTeams)
  const ownPlayers = race.players.length > 0
  const tileCount = race.tiles.length
  const standings = raceStandings(players, teams)
  const all = standings.flatMap((r) => r.log.map((l) => ({ ...l, player: r.player })))
  const count = (re) => all.reduce((n, l) => n + (l.note.match(re) || []).length, 0)
  const last = all.filter((l) => !l.admin).sort((a, b) => b.at - a.at)[0]
  return (
    <div className="live hrace2" id="homeRace">
      <div>
        <span className="badge">Live now</span>
        <h3>Dragonkins Tile Race</h3>
        <p style={INFO} id="hrInfo">
          {`Snakes and ladders, OSRS style. ${tileCount} boss tiles that get harder as you climb: get the drop, roll the dice, climb the ladders and dodge the snakes.`}
        </p>
        <div className="stats">
          <Stat id="hrTeams" value={players.length} label="teams" />
          <Stat id="hrRolls" value={all.filter((l) => l.roll).length} label="dice rolled" />
          <Stat id="hrLad" value={count(LADDER)} label="ladders climbed" />
          <Stat id="hrSnk" value={count(SNAKE)} label="snakes hit" />
        </div>
        <p className="hrlast" id="hrLast" hidden={!last}>
          {last &&
            (last.fin ? (
              <>
                <b>{last.player.name}</b> finished the race!
              </>
            ) : (
              <>
                <b>{last.player.name}</b>
                {last.drop && ` got ${last.drop},`} rolled {last.roll || 1} and moved to tile{' '}
                {last.to + 1}
                {last.note && ` (${last.note})`}.
              </>
            ))}
        </p>
        <div className="ctas" style={CTAS}>
          <Link className="cta1" to="/race">
            Go to the race
          </Link>
        </div>
      </div>
      <ol className="top3 rtop" id="hrTop">
        {standings.slice(0, 3).map((r, k) => (
          <li key={r.index}>
            <span className="rk">{k + 1}</span>
            <TeamHelm
              color={cleanColor(r.player.color)}
              symbol={symbolFor(icons, (ownPlayers ? 'r' : 't') + r.index)}
            />
            <span className="nm">{r.player.name}</span>
            <span className="pt">
              {r.finished ? (
                '🏁'
              ) : (
                <>
                  {r.pos + 1}
                  <small> / {tileCount}</small>
                </>
              )}
            </span>
            <span className="bar">
              <span
                style={{
                  width: `${r.finished ? 100 : Math.round(((r.pos + 1) / tileCount) * 100)}%`,
                }}
              />
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** One line of the Nella Says log: who did what, and the points. */
export function SaysLine({ entry, name, color }) {
  const task = entry.task
  const what = entry.trap
    ? entry.act === 'no'
      ? `spotted Nella's trick: "${task}"`
      : `was tricked into "${task}"`
    : entry.act === 'do'
      ? `did "${task}"`
      : `ignored a real order: "${task}"`
  return (
    <>
      <b style={{ '--c': color }}>{name}</b> {what}{' '}
      {entry.pts > 0 ? (
        <span className="plus">+{entry.pts}</span>
      ) : (
        <span className="minus">{entry.pts}</span>
      )}
    </>
  )
}

function SaysCard({ says, states, icons }) {
  const players = says.players
  const standings = saysStandings(players, states)
  const all = players
    .flatMap((p, i) => (states[i] || emptySaysPlayer()).log.map((l) => ({ ...l, player: p })))
    .sort((a, b) => b.at - a.at)
  return (
    <div className="live hsays" id="homeSays">
      <div>
        <span className="badge">Live now</span>
        <h3>Nella Says</h3>
        <p style={INFO}>
          Every player gets their own random task from Nella. Only do it if Nella says so, or you
          lose points.
        </p>
        <div className="stats">
          <Stat id="hsPlayers" value={players.length} label="players" />
          <Stat
            id="hsDone"
            value={all.filter((l) => !l.trap && l.act === 'do').length}
            label="tasks done"
          />
          <Stat
            id="hsSpot"
            value={all.filter((l) => l.trap && l.act === 'no').length}
            label="tricks spotted"
          />
          <Stat
            id="hsFool"
            value={all.filter((l) => l.trap && l.act === 'do').length}
            label="players tricked"
          />
        </div>
        <p className="hrlast" id="hsLast" hidden={!all.length}>
          {all.length > 0 && (
            <SaysLine entry={all[0]} name={all[0].player.name} color={all[0].player.color} />
          )}
        </p>
        <div className="ctas" style={CTAS}>
          <Link className="cta1" to="/says">
            Get your task
          </Link>
        </div>
      </div>
      <ol className="top3 stop" id="hsTop">
        {standings.length ? (
          standings.slice(0, 3).map((r, k) => (
            <li key={r.index}>
              <span className="rk">{k + 1}</span>
              <TeamHelm color={r.player.color} symbol={symbolFor(icons, 'p' + r.index)} />
              <span className="nm">{r.player.name}</span>
              <span className="pt">{r.score}</span>
            </li>
          ))
        ) : (
          <li style={NONE}>Players appear here once an admin adds them.</li>
        )}
      </ol>
    </div>
  )
}

const BIL_ENDINGS = {
  won: 'won the billion!',
  lost: 'got one wrong',
  timeout: 'ran out of time',
  left: 'left the game',
  walked: 'walked away',
}

function BilCard({ bil, runs }) {
  const players = bil.players
  const rows = players.map((p, i) => ({ p, i, r: runs[i] })).filter((x) => x.r)
  const done = rows.filter((x) => x.r.status !== 'playing')
  const playing = rows.filter((x) => x.r.status === 'playing')
  const best = done.reduce((m, x) => Math.max(m, x.r.gp || 0), 0)
  const last = done.slice().sort((a, b) => (b.r.end || 0) - (a.r.end || 0))[0]
  const top = rows
    .slice()
    .sort((a, b) => (b.r.gp || 0) - (a.r.gp || 0) || (b.r.q || 0) - (a.r.q || 0))
    .slice(0, 3)
  return (
    <div className="live hbil" id="homeBil">
      <div>
        <span className="badge">Live now</span>
        <h3>Who Wants to Be a Billionaire</h3>
        <p style={{ margin: 0, color: '#c9c0ee' }}>
          The Wise Old Man asks, you answer. 50 OSRS questions, 15 seconds each, one free life and
          no walking away. Get them all right to win 1,000,000,000 gp.
        </p>
        <div className="stats">
          <Stat id="hbPlayers" value={players.length} label="players" />
          <Stat id="hbNow" value={playing.length} label="playing now" />
          <Stat id="hbDone" value={done.length} label="runs finished" />
          <Stat id="hbBest" value={formatGp(best) + ' gp'} label="best prize" />
        </div>
        <p className="hrlast" id="hbLast" hidden={!last}>
          {last && (
            <>
              <b style={{ color: bilPlayerColor(last.i) }}>{last.p.name}</b>{' '}
              {last.r.status === 'won'
                ? `answered all ${BIL_QUESTION_COUNT} questions and`
                : `${BIL_ENDINGS[last.r.status] || 'finished'} on question ${Math.min((last.r.q || 0) + 1, BIL_QUESTION_COUNT)} and`}{' '}
              leaves with <b style={{ color: '#ffcf5a' }}>{formatGp(last.r.gp || 0)} gp</b>.
            </>
          )}
        </p>
        <div className="ctas" style={CTAS}>
          <Link className="cta1" to="/bil">
            Play now
          </Link>
        </div>
      </div>
      <div className="hbside">
        <div className="hbart" aria-hidden="true">
          <div className="bart">
            <small>Who wants to be a</small>
            <b>BILLIONAIRE</b>
          </div>
        </div>
        <ol className="top3 btop" id="hbTop">
          {top.length ? (
            top.map((x, k) => (
              <li key={x.i}>
                <span className="rk">{k + 1}</span>
                <TeamHelm color={bilPlayerColor(x.i)} />
                <span className="nm">{x.p.name}</span>
                <span className="pt">{formatGp(x.r.gp || 0)}</span>
              </li>
            ))
          ) : (
            <li style={NONE}>
              {players.length
                ? 'No runs yet. Be the first to play.'
                : 'Players appear here once an admin adds them.'}
            </li>
          )}
        </ol>
      </div>
    </div>
  )
}
