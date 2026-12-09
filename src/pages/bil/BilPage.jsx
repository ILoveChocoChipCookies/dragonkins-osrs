import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAdmin } from '../../auth/admin.js'
import TeamHelm from '../../components/TeamHelm.jsx'
import UnlockDialog from '../../components/UnlockDialog.jsx'
import { UNLOCK_LOOKS } from '../../components/unlockLooks.js'
import { useCollection, useDoc, useStore, useStoreStatus } from '../../data/hooks.js'
import { saveDoc } from '../../data/save.js'
import { cleanBilBoard, cleanBilRun, cleanNumberedDocs } from '../../data/schema.js'
import {
  BIL_LADDER,
  BIL_QUESTION_COUNT,
  BIL_SAFE_POINTS,
  BIL_TIMES,
  bilPlayerColor,
} from '../../game/billionaire.js'
import { formatGp } from '../../lib/format.js'
import { isUnlocked, unlockedHash } from '../../lib/passwords.js'
import BilPlayersDialog from './BilPlayersDialog.jsx'
import { StageContent } from './BilStage.jsx'
import { SCENE_HTML } from './scene.js'
import { useBilGame } from './useBilGame.js'

const bilRuns = (docs) => cleanNumberedDocs(docs, 'p', cleanBilRun)
const MUTED = { color: '#a9a0d0' }
const STATUS_TEXT = {
  playing: 'Playing now',
  won: 'Won the billion!',
  lost: 'Wrong answer',
  timeout: 'Ran out of time',
  walked: 'Walked away',
  left: 'Left mid-question',
}

function readMe() {
  try {
    return +(localStorage.getItem('bilMe') ?? -1)
  } catch {
    return -1
  }
}
function rememberMe(i) {
  try {
    localStorage.setItem('bilMe', String(i))
  } catch {
    // Private browsing: the player is asked for again next time.
  }
}

export default function BilPage() {
  const store = useStore()
  const status = useStoreStatus()
  const { isAdmin } = useAdmin()
  const bil = useDoc('board/bil', cleanBilBoard)
  const runs = useCollection('bil', bilRuns)
  const P = bil.players
  const loaded = status !== 'loading'

  const [chosen, setChosen] = useState(readMe)
  const [pickNote, setPickNote] = useState('')
  const [dialog, setDialog] = useState(null)
  const rootRef = useRef(null)
  const stage = useRef(null)
  const ladderRef = useRef(null)
  const me = chosen < P.length ? chosen : -1
  const unlocked = (i) => isUnlocked('bil', i, P[i]?.pw)
  /** Runs a game function in the database as the chosen player. */
  const call = (name, args = {}) => store.rpc(name, { p: me, pw: unlockedHash('bil', me), ...args })
  const ending = useRef(-1)

  const game = useBilGame({
    root: rootRef,
    stage,
    bil,
    me,
    unlocked,
    runs,
    call,
  })
  const g = game.game
  const inGame = !!g && !g.over
  // Keeps the current rung of the money ladder in view, and the ladder on screen while playing.
  useLayoutEffect(() => {
    const fit = () => {
      const LD = ladderRef.current
      if (!LD) return
      if (rootRef.current?.classList.contains('bplay') && innerWidth > 900) {
        const t = LD.getBoundingClientRect().top
        LD.style.maxHeight = Math.max(240, innerHeight - Math.max(t, 70) - 16) + 'px'
      } else LD.style.maxHeight = ''
      const cur = LD.querySelector('.now')
      if (cur && LD.scrollHeight > LD.clientHeight) {
        LD.scrollTop +=
          cur.getBoundingClientRect().top -
          LD.getBoundingClientRect().top -
          LD.clientHeight / 2 +
          cur.offsetHeight / 2
      }
    }
    fit()
    const frame = requestAnimationFrame(fit)
    const later = setTimeout(fit, 400)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(later)
    }
  })

  // A run still "playing" when its page closed (and not being played here) ends as "left".
  useEffect(() => {
    const r = runs[me]
    if (me >= 0 && r?.status === 'playing' && !game.inProgress() && P[me] && unlocked(me)) {
      if (ending.current === me) return
      ending.current = me
      call('bil_leave')
        .catch(() => {})
        .finally(() => {
          ending.current = -1
        })
    }
  })

  function select(i) {
    setChosen(i)
    rememberMe(i)
    game.reset()
  }

  function choosePlayer(i) {
    if (inGame) return
    if (!unlocked(i)) {
      if (!P[i]?.pw) {
        setPickNote(
          `${P[i]?.name} doesn't have a password yet. Ask an admin to set one in Edit players.`,
        )
        return
      }
      setDialog({ unlock: i })
      return
    }
    select(i)
    setPickNote('')
    stage.current.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  function saveBil(next) {
    saveDoc(store, 'board/bil', cleanBilBoard(next))
  }

  const rows = P.map((p, i) => ({ i, p, r: runs[i] })).filter((x) => x.r)
  rows.sort((a, b) => b.r.gp - a.r.gp || b.r.q - a.r.q || (a.r.end || 9e15) - (b.r.end || 9e15))
  const current = inGame ? g.n : -1

  return (
    <div id="v-bil" className={game.playing ? 'bplay' : undefined} ref={rootRef}>
      <nav className="crumb" aria-label="Breadcrumb">
        <Link to="/events">Events</Link> › Who Wants to Be a Billionaire
      </nav>
      <div className="bwrap">
        <div className="bhero">
          <div className="bscene" dangerouslySetInnerHTML={{ __html: SCENE_HTML }} />
          <div className="bhead">
            <div className="blogo">
              <small>Who wants to be a</small>
              <h2>BILLIONAIRE</h2>
            </div>
            <p>
              50 OSRS Wiki questions between you and{' '}
              <b style={{ color: '#ffcf5a' }}>1,000,000,000 gp</b>. You get{' '}
              <b id="bTimeTxt">{bil.time}</b> seconds per question. You have one free life. After
              that, a wrong answer or running out of time sends you home with your last safe amount.
            </p>
            <p style={{ color: '#c9b8ff', fontSize: 14 }}>
              Your host tonight: <b style={{ color: '#fff' }}>the Wise Old Man</b>.
            </p>
          </div>
        </div>
        <div className="bgrid">
          <div>
            <div className="bstwrap">
              <section className="bstage" id="bStage" aria-live="polite" ref={stage}>
                <StageContent
                  game={g}
                  note={game.note}
                  loaded={loaded}
                  bil={bil}
                  me={me}
                  run={runs[me]}
                  isAdmin={isAdmin}
                  onStart={game.start}
                  onPick={game.pick}
                  onFiftyFifty={game.fiftyFifty}
                  onMoreTime={game.moreTime}
                />
              </section>
              <div className="bcurt" id="bCurt" aria-hidden="true">
                <i className="cl" />
                <i className="cr" />
                <div className="bgo" id="bGo" />
              </div>
            </div>
            <section className="bpanel">
              <h3>Players</h3>
              <div className="bplayers" id="bPlayers">
                {P.length ? (
                  P.map((p, i) => {
                    const r = runs[i]
                    return (
                      <button
                        key={i}
                        className="chip"
                        style={{ '--c': bilPlayerColor(i) }}
                        data-bp={i}
                        aria-pressed={i === me ? 'true' : 'false'}
                        onClick={() => choosePlayer(i)}
                      >
                        <TeamHelm color={bilPlayerColor(i)} />
                        {p.name}
                        {r && r.status !== 'playing' && (
                          <>
                            {' '}
                            <small style={{ opacity: 0.7 }}>· {formatGp(r.gp)}</small>
                          </>
                        )}
                        {p.pw && !unlocked(i) && (
                          <svg aria-label="locked" style={{ width: 14, height: 14 }}>
                            <use href="#i-lock" />
                          </svg>
                        )}
                      </button>
                    )
                  })
                ) : (
                  <span style={MUTED}>
                    {isAdmin
                      ? 'Add players with Edit players below.'
                      : 'No players yet. An admin will add them.'}
                  </span>
                )}
              </div>
              <p
                className="bmsg"
                id="bPick"
                style={{ textAlign: 'left', fontWeight: 400, color: '#a9a0d0' }}
              >
                {pickNote}
              </p>
            </section>
            <section className="bpanel">
              <h3>Leaderboard</h3>
              <ol className="blb" id="bLb">
                {rows.length ? (
                  rows.map((x, k) => (
                    <li key={x.i}>
                      <span className="k">{k + 1}</span>
                      <span className="nm">
                        {x.p.name}
                        <small>
                          {STATUS_TEXT[x.r.status]} · {x.r.q}/{BIL_QUESTION_COUNT} correct
                        </small>
                      </span>
                      <span className="gp">{formatGp(x.r.gp)}</span>
                      {isAdmin ? (
                        <button
                          className="btn"
                          type="button"
                          data-breset={x.i}
                          onClick={() => store.remove('bil/p' + x.i).catch(() => {})}
                        >
                          Reset
                        </button>
                      ) : (
                        <span />
                      )}
                    </li>
                  ))
                ) : (
                  <li style={{ gridTemplateColumns: '1fr', ...MUTED }}>
                    No runs yet. Pick your name and start!
                  </li>
                )}
              </ol>
            </section>
            <section className="bpanel" id="bAdmin" hidden={!isAdmin}>
              <h3>Admin</h3>
              <div className="rbtns">
                <button
                  className="btn"
                  id="bLiveBtn"
                  onClick={() => saveBil({ ...bil, live: !bil.live })}
                >
                  {bil.live ? 'End the event' : 'Go live'}
                </button>
                <button className="btn" id="bEditBtn" onClick={() => setDialog('players')}>
                  Edit players
                </button>
                <label
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#e6e0ff' }}
                >
                  Seconds per question{' '}
                  <select
                    id="bTimeSel"
                    style={{
                      minHeight: 40,
                      borderRadius: 10,
                      border: '2px solid #4a3a9a',
                      background: '#0f0c38',
                      color: '#fff',
                      padding: '4px 8px',
                    }}
                    value={String(bil.time)}
                    onChange={(e) => saveBil({ ...bil, time: +e.target.value })}
                  >
                    {BIL_TIMES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
              </div>
              <p style={{ color: '#a9a0d0', fontSize: 14, margin: '10px 0 0' }}>
                Each player gets one run. Use Reset on the leaderboard to let a player try again.
              </p>
            </section>
          </div>
          <ol className="bladder" id="bLadder" aria-label="Money ladder" ref={ladderRef}>
            {BIL_LADDER.map((gp, i) => (
              <li
                key={i}
                className={`${BIL_SAFE_POINTS.includes(i) ? 'safe' : ''}${g && i < g.n ? ' done' : ''}${i === current ? ' now' : ''}`}
              >
                <span>{i + 1}</span>
                <span>{formatGp(gp)}</span>
              </li>
            ))}
          </ol>
        </div>
        <p className="bsrc">
          Questions are built from facts on the{' '}
          <a
            href="https://oldschool.runescape.wiki"
            target="_blank"
            rel="noopener"
            style={{ color: '#c9b8ff' }}
          >
            Old School RuneScape Wiki
          </a>
          . Background map art by{' '}
          <a href="https://www.instagram.com/jesse_martin_/" target="_blank" rel="noopener">
            @jesse_martin_
          </a>
          .
        </p>
      </div>
      <UnlockDialog
        ids="bpw"
        game="bil"
        look={UNLOCK_LOOKS.bil}
        target={
          dialog?.unlock != null
            ? { index: dialog.unlock, name: P[dialog.unlock]?.name, hash: P[dialog.unlock]?.pw }
            : null
        }
        onClose={() => setDialog(null)}
        onUnlocked={(i) => {
          setDialog(null)
          select(i)
        }}
      />
      <BilPlayersDialog
        open={dialog === 'players' && isAdmin}
        players={P}
        onClose={() => setDialog(null)}
        onSave={(players) => saveBil({ ...bil, players })}
      />
    </div>
  )
}
