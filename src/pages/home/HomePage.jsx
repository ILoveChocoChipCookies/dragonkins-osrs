import { Link } from 'react-router'
import { useDataSource, useCollection, useDoc, useStore } from '../../data/hooks.js'
import { useAdmin } from '../../auth/admin.js'
import {
  cleanBilBoard,
  cleanBilRun,
  cleanBoardConfig,
  cleanEvents,
  cleanMarks,
  cleanMemories,
  cleanNumberedDocs,
  cleanRaceBoard,
  cleanRaceTeam,
  cleanSaysBoard,
  cleanSaysPlayer,
  cleanTeamIcons,
} from '../../data/schema.js'
import { chatChannel } from '../../lib/discord.js'
import { siteAsset } from '../../lib/siteAssets.js'
import { useWom } from '../../wom/womContext.js'
import LiveEvents from './LiveEvents.jsx'
import Memories from './Memories.jsx'
import StaffTeam from './StaffTeam.jsx'

// Floating embers on the hero artwork: [left, delay, duration, size, drift].
const EMBERS = [
  ['8%', '0s', '7s', '4px', '20px'],
  ['17%', '2.5s', '9s', '3px', '-14px'],
  ['26%', '5s', '8s', '5px', '18px'],
  ['38%', '1s', '10s', '3px', '-20px'],
  ['47%', '3.5s', '7.5s', '4px', '12px'],
  ['58%', '6s', '9s', '3px', '-10px'],
  ['66%', '0.8s', '8.5s', '5px', '22px'],
  ['74%', '4.2s', '7s', '3px', '-16px'],
  ['83%', '2s', '9.5s', '4px', '14px'],
  ['91%', '5.5s', '8s', '3px', '-12px'],
  ['33%', '7s', '9s', '4px', '10px'],
  ['70%', '8s', '10s', '3px', '-18px'],
]

const raceTeams = (docs) => cleanNumberedDocs(docs, 't', cleanRaceTeam)
const saysPlayers = (docs) => cleanNumberedDocs(docs, 'p', cleanSaysPlayer)
const bilRuns = (docs) => cleanNumberedDocs(docs, 'p', cleanBilRun)

export default function HomePage() {
  const store = useStore()
  const config = useDoc('board/config', cleanBoardConfig)
  const events = useDoc('board/events', cleanEvents)
  const memories = useDoc('board/memories', cleanMemories)
  const race = useDoc('board/race', cleanRaceBoard)
  const says = useDoc('board/says', cleanSaysBoard)
  const bil = useDoc('board/bil', cleanBilBoard)
  const marks = useCollection('marks', cleanMarks)
  const icons = useCollection('teamicons', cleanTeamIcons)
  const raceState = useCollection('race', raceTeams)
  const saysState = useCollection('says', saysPlayers)
  const bilState = useCollection('bil', bilRuns)
  const wom = useWom()
  const members = wom.ok === true ? +wom.group?.memberCount || 0 : 0
  const bingoOn = config.live !== false

  /** Saves board/config with some fields changed. Returns false if the database refused. */
  async function saveConfig(changes) {
    try {
      await store.set('board/config', { ...config, ...changes })
      return true
    } catch {
      return false
    }
  }

  return (
    <div id="v-home">
      <section className="hhero">
        <div className="hframe">
          <div
            className="hart"
            role="img"
            aria-label="Dragonkins clan artwork: an armoured warrior leaping in front of the Dragonkins name"
          >
            <span className="hfx hp1" />
            <span className="hfx hp2" />
            <span className="hfx hgd" />
            <span className="hfx hey" />
            <span className="hemb" aria-hidden="true">
              {EMBERS.map(([x, d, t, s, dx], i) => (
                <i key={i} style={{ '--x': x, '--d': d, '--t': t, '--s': s, '--dx': dx }} />
              ))}
            </span>
          </div>
        </div>
        <div className="in">
          <h1 className="sr">Dragonkins</h1>
          <p className="est">
            <span>Est. 2024</span>
          </p>
          <p className="tag">An Old School RuneScape clan</p>
          <Link className="hmem" id="hMembers" to="/leaderboards" hidden={!members}>
            <img src={siteAsset('skills/overall.png')} alt="" />
            <b id="hMemN">{members.toLocaleString()}</b>
            <span>clan members</span>
            <small>live from Wise Old Man</small>
          </Link>
          <p className="lede">
            Bossing, skilling and clan events with friends.{' '}
            <span id="ledeLive" hidden={!bingoOn}>
              Our bingo event is live now: grab your team and start stamping.
            </span>
            <span id="ledeOff" hidden={bingoOn}>
              See the Events tab for what is coming up next.
            </span>
          </p>
          <div className="ctas">
            <button
              className="cta1"
              type="button"
              id="toJoin"
              onClick={() => document.getElementById('join').scrollIntoView({ behavior: 'smooth' })}
            >
              How to join
            </button>
          </div>
        </div>
      </section>

      <LiveEvents
        config={config}
        events={events}
        marks={marks}
        icons={icons}
        race={race}
        raceTeams={raceState}
        says={says}
        saysPlayers={saysState}
        bil={bil}
        bilRuns={bilState}
      />

      <ClanChat channel={chatChannel(config.chat)} />

      <div className="wrap sec" style={{ paddingTop: 0 }}>
        <h2>What we do</h2>
        <p className="sub">A clan for players who like to play together.</p>
        <div className="cards">
          <div className="card">
            <img src={siteAsset('icons/b56.png')} alt="" />
            <div>
              <h3>Bossing and Raids</h3>
              <p>
                Join clanmates for group bosses like the Royal Titans and Yama, or take on Chambers
                of Xeric, Theatre of Blood and Tombs of Amascut. New to raids? We run learner trips
                too.
              </p>
            </div>
          </div>
          <div className="card">
            <img src={siteAsset('icons/b01.png')} alt="" />
            <div>
              <h3>Skilling and Events</h3>
              <p>
                Wintertodt mass trips, Skill of the Week, clan bingo, tile races and more, with
                prizes along the way.
              </p>
            </div>
          </div>
          <div className="card">
            <svg
              viewBox="0 0 16 16"
              aria-hidden="true"
              shapeRendering="crispEdges"
              style={{
                width: 64,
                height: 64,
                filter:
                  'drop-shadow(1.5px 0 0 #fff) drop-shadow(-1.5px 0 0 #fff) drop-shadow(0 1.5px 0 #fff) drop-shadow(0 -1.5px 0 #fff)',
              }}
            >
              <path fill="#1e1208" d="M2 2h12v1h1v7h-1v1H8l-3 3v-3H2v-1H1V3h1z" />
              <path fill="#e8be5a" d="M2 3h12v7H7l-1 1v-1H2z" />
              <path fill="#1e1208" d="M4 6h2v2H4zM7 6h2v2H7zM10 6h2v2h-2z" />
            </svg>
            <div>
              <h3>Socializing</h3>
              <p>
                Hang out in the clan chat and on Discord, share drops, help each other out and make
                friends along the way.
              </p>
            </div>
          </div>
        </div>
      </div>

      <StaffTeam config={config} saveConfig={saveConfig} />

      <div className="wrap sec" style={{ paddingTop: 0 }} id="join">
        <div className="joinlay">
          <div>
            <h2>How to join</h2>
            <p className="sub">New members are welcome. There are two ways to join:</p>
            <ol className="steps">
              <li>
                <span>
                  Join our clan in game as a <b>Guest</b> and request an invite from one of our
                  members.
                </span>
              </li>
              <li>
                <span>
                  Join our{' '}
                  <Link to="/discord" style={{ color: 'var(--gold2)' }}>
                    Discord
                  </Link>{' '}
                  and request an invite in game.
                </span>
              </li>
            </ol>
          </div>
          <Memories uploaded={memories} />
        </div>
      </div>
      <footer>Site designed and created by Nella Love</footer>
    </div>
  )
}

/**
 * The Discord chat (WidgetBot), shown when a channel is set. While `blocked` is set, the site
 * only shows admins a note instead of the chat (see docs/REFACTOR-PLAN.md, known issue 13).
 */
function ClanChat({ channel }) {
  const { kind } = useDataSource()
  const { isAdmin } = useAdmin()
  const blocked = kind === 'live'
  const [server, room] = channel.split('/')
  return (
    <div
      className="wrap sec"
      id="homeChat"
      style={{ paddingTop: 0 }}
      hidden={!channel || (blocked && !isAdmin)}
    >
      <h2>Clan chat</h2>
      <p className="sub" id="chatSub">
        Live from our Discord. Sign in with Discord to join the conversation.
      </p>
      <div className="chatbox" id="chatBox">
        {channel &&
          (blocked ? (
            <p className="chatnote">
              The live Discord chat shows on the GitHub site. This copy of the page can&apos;t show
              other websites inside it.
            </p>
          ) : (
            <iframe
              src={`https://e.widgetbot.io/channels/${server}/${room}`}
              title="Dragonkins Discord chat"
              loading="lazy"
              allow="clipboard-write; fullscreen"
            />
          ))}
      </div>
    </div>
  )
}
