import { Fragment, useEffect, useRef } from 'react'
import TeamHelm from '../../components/TeamHelm.jsx'
import {
  BIL_LADDER,
  BIL_QUESTION_COUNT,
  BIL_SAFE_POINTS,
  bilPlayerColor,
} from '../../game/billionaire.js'
import { formatGp, formatGpLong } from '../../lib/format.js'

const BIG = (size) => ({ font: `700 ${size}px 'Chakra Petch',sans-serif`, color: '#fff' })
const SOFT = { color: '#d6d0ee' }
const GOLD = { color: '#ffcf5a' }
const LETTERS = ['A', 'B', 'C', 'D']
const RESULT = {
  won: 'YOU WON THE BILLION!',
  walked: 'You walked away',
  lost: 'Wrong answer!',
  timeout: "Time's up!",
  left: 'Run ended',
}

/** What the stage shows between runs. */
function Intro({ game, note, loaded, bil, me, run, isAdmin, onStart }) {
  if (game && game.over) {
    return (
      <div className="bres">
        <div style={BIG(22)}>{RESULT[game.status]}</div>
        <div className="big">{formatGp(game.gp)}</div>
        <div style={SOFT}>
          {formatGpLong(game.gp)} · {game.n}/{BIL_QUESTION_COUNT} correct
          {game.reveal && (
            <>
              <br />
              The answer was <b style={{ color: '#7be08f' }}>{game.reveal}</b>
            </>
          )}
          {game.note && (
            <>
              <br />
              {game.note}
            </>
          )}
        </div>
      </div>
    )
  }
  if (note) return <p className="bintro">{note}</p>
  if (!loaded) return <p className="bintro">Loading…</p>
  const P = bil.players
  if (!bil.live) {
    return (
      <div className="bintro">
        <p style={BIG(20)}>The game show isn&apos;t live right now.</p>
        <p>
          {isAdmin
            ? 'Press Go live in the admin panel to open it.'
            : 'Check back when an admin opens it.'}
        </p>
      </div>
    )
  }
  if (me < 0 || !P[me]) {
    return (
      <div className="bintro">
        <p style={BIG(20)}>Pick your name below to take the hot seat.</p>
        <ul>
          <li>{BIL_QUESTION_COUNT} questions, getting harder as the prize grows</li>
          <li>{bil.time} seconds per question</li>
          <li>
            Safe amounts at{' '}
            {BIL_SAFE_POINTS.map((k, n) => (
              <Fragment key={k}>
                {n > 0 && ', '}
                <b style={GOLD}>{formatGp(BIL_LADDER[k])}</b>
              </Fragment>
            ))}
          </li>
          <li>
            Lifelines: <b>50:50</b> and <b>+5 seconds</b>, once each
          </li>
          <li>One free life: your first wrong answer or timeout won&apos;t end your run</li>
          <li>No walking away: you play until you win or make a second mistake</li>
        </ul>
      </div>
    )
  }
  if (run && run.status !== 'playing') {
    return (
      <div className="bres">
        <div style={SOFT}>{P[me].name}, your run is finished.</div>
        <div className="big">{formatGp(run.gp)}</div>
        <div style={SOFT}>
          {run.q}/{BIL_QUESTION_COUNT} correct. Ask an admin to reset your run if you get another
          go.
        </div>
      </div>
    )
  }
  return (
    <div className="bintro">
      <p style={BIG(22)}>Ready, {P[me].name}?</p>
      <p>
        You&apos;ll have {bil.time} seconds for each question. Once you start, leaving the page ends
        your run.
      </p>
      <div className="bctl">
        <button
          className="btn gold"
          type="button"
          id="bStart"
          style={{ fontSize: 18, padding: '10px 26px' }}
          onClick={onStart}
        >
          Let&apos;s play!
        </button>
      </div>
    </div>
  )
}

function Message({ msg }) {
  if (!msg) return null
  if (typeof msg === 'string') return msg
  if (msg.correct) {
    return (
      <>
        Correct! You have <b style={GOLD}>{formatGp(msg.correct)}</b>.
      </>
    )
  }
  return (
    <>
      {msg.saved ? "Time's up!" : 'Wrong!'}{' '}
      <b style={{ color: '#ff8a95' }}>Your free life saves you.</b> The next mistake ends the game.
    </>
  )
}

const HEART = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 21s-7.5-4.6-10-9.3C.4 8.4 2.3 4.5 6 4.5c2.3 0 3.6 1.3 6 3.6 2.4-2.3 3.7-3.6 6-3.6 3.7 0 5.6 3.9 4 7.2C19.5 16.4 12 21 12 21z" />
  </svg>
)

/** A question on the board, with the timer and lifelines. */
function Question({ game, name, me, time, onPick, onFiftyFifty, onMoreTime }) {
  const first = useRef(null)
  useEffect(() => {
    first.current?.focus({ preventScroll: true })
  }, [])
  const { q, answer } = game
  const had = game.livesAtStart > 0
  return (
    <>
      <div className="bstat">
        <span className="who">
          <TeamHelm color={bilPlayerColor(me)} />
          {name}
        </span>
        <span className="bank">Playing for {formatGp(BIL_LADDER[game.shownN])}</span>
      </div>
      <div className="btimer" id="bTm">
        <svg viewBox="0 0 100 100">
          <circle className="bg" cx="50" cy="50" r="44" />
          <circle
            className="fg"
            id="bTmC"
            cx="50"
            cy="50"
            r="44"
            strokeDasharray="276.5"
            strokeDashoffset="0"
          />
        </svg>
        <b id="bTmN">{time}</b>
      </div>
      <div className="bq">
        <div>
          <small>
            Question {game.shownN + 1} of {BIL_QUESTION_COUNT}
            {q.topic ? ' · ' + q.topic : ''}
          </small>
          {q.q}
        </div>
      </div>
      <div className="bans" id="bAns">
        {q.opts.map((o, k) => {
          const cls = []
          if (answer) {
            if (answer.k === k && (!answer.reveal || answer.ok)) cls.push('pick')
            if (answer.reveal && k === q.a) cls.push('right')
            if (answer.reveal && !answer.ok && answer.k === k) cls.push('wrong')
          }
          if (game.removed.has(k)) cls.push('gone')
          return (
            <button
              key={k}
              type="button"
              data-ba={k}
              ref={k === 0 ? first : undefined}
              className={cls.join(' ') || undefined}
              disabled={!!answer || game.removed.has(k)}
              onClick={() => onPick(k)}
            >
              <b>{LETTERS[k]}:</b> {o}
            </button>
          )
        })}
      </div>
      <div className="blife">
        <span
          className={
            'bheart' + (had && !game.heartBreak ? '' : ' used') + (game.heartBreak ? ' break' : '')
          }
          id="bHeart"
          title={had ? "Free life: your first mistake won't end the game" : 'Free life used'}
        >
          {HEART}
          {had && !game.heartBreak ? 'Free life' : 'Life used'}
        </span>
        <button type="button" id="bFF" disabled={!game.life.ff || !!answer} onClick={onFiftyFifty}>
          50:50
        </button>
        <button type="button" id="bTT" disabled={!game.life.tt || !!answer} onClick={onMoreTime}>
          +5 seconds
        </button>
      </div>
      <p className="bmsg" id="bMsg">
        <Message msg={game.msg} />
      </p>
    </>
  )
}

/** The question board (#bStage): the intro between runs, or the question being played. */
export function StageContent(props) {
  const { game, bil, me, onPick, onFiftyFifty, onMoreTime } = props
  if (game && !game.over && game.q) {
    return (
      <Question
        key={game.qn}
        game={game}
        name={bil.players[me]?.name}
        me={me}
        time={bil.time}
        onPick={onPick}
        onFiftyFifty={onFiftyFifty}
        onMoreTime={onMoreTime}
      />
    )
  }
  return <Intro {...props} />
}
