import { useLayoutEffect, useRef, useState } from 'react'
import TeamHelm from '../../components/TeamHelm.jsx'
import { emptyRaceTeam, tilePosition } from '../../game/race.js'
import { siteAsset } from '../../lib/siteAssets.js'
import { flyPiece, jumpsSvg } from './drawing.js'

const REDUCED_MOTION = (() => {
  try {
    return matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
})()

const Svg = ({ children }) => (
  <svg viewBox="0 0 16 16" shapeRendering="crispEdges">
    {children}
  </svg>
)
const SKULL = (
  <Svg>
    <path fill="#ddd" d="M4 1h8v1h1v1h1v6h-1v2h-1v2H4v-2H3V9H2V3h1V2h1z" />
    <path fill="#111" d="M4 5h3v3H4zM9 5h3v3H9zM7 9h2v1H7zM5 12h1v1H5zM7 12h1v1H7zM9 12h1v1H9z" />
    <path fill="#e22" d="M5 6h1v1H5zM10 6h1v1h-1z" />
  </Svg>
)
const ARROW_FORWARD = (
  <Svg>
    <path fill="#fff" stroke="#000" d="M1 6h8V2l6 6-6 6v-4H1z" />
  </Svg>
)
const ARROW_BACK = (
  <Svg>
    <path fill="#fff" stroke="#000" d="M15 6H7V2L1 8l6 6v-4h8z" />
  </Svg>
)
const REPEAT = (
  <Svg>
    <path
      fill="#fff"
      stroke="#000"
      d="M3 7a5 5 0 0 1 9-3l1-2 1 6-6-1 2-1a3 3 0 0 0-5 1zM13 9a5 5 0 0 1-9 3l-1 2-1-6 6 1-2 1a3 3 0 0 0 5-1z"
    />
  </Svg>
)

function TileIcon({ tile }) {
  if (tile.kind === 'skip') return ARROW_FORWARD
  if (tile.kind === 'back') return ARROW_BACK
  if (tile.kind === 'repeat') return REPEAT
  if (tile.kind === 'restart' || (tile.color === 'red' && !tile.icon)) return SKULL
  return tile.icon ? <img src={siteAsset(`icons/${tile.icon}.png`)} alt="" /> : null
}

/**
 * Pieces fly to their new tile whenever a team moves.
 * Returns the set of teams whose piece is in the air (their helm on the board is hidden).
 */
function useFlights(board, players, teams, lastIndex, symbolOf, onFinish) {
  const [flying, setFlying] = useState(() => new Set())
  const busy = useRef(new Set())
  const queued = useRef(new Map())
  const before = useRef(null)
  const latest = useRef({ players, symbolOf, onFinish, lastIndex })
  useLayoutEffect(() => {
    latest.current = { players, symbolOf, onFinish, lastIndex }
  })

  useLayoutEffect(() => {
    const now = players.map((_, k) => {
      const t = teams[k] || emptyRaceTeam()
      return { pos: t.pos, fin: t.finished }
    })
    const prev = before.current
    before.current = now
    if (!prev || prev.length !== now.length) return
    const el = board.current
    if (!el || el.offsetParent === null || REDUCED_MOTION) return

    const show = () => setFlying(new Set(busy.current))
    const start = (k, from, to, roll, fin) => {
      const { players: list, symbolOf: sym, onFinish: finish, lastIndex: last } = latest.current
      const player = list[k]
      if (!player) return false
      const ok = flyPiece({
        board: el,
        from,
        to,
        roll,
        lastIndex: last,
        piece: { name: player.name, color: player.color, symbol: sym(k) },
        onDone() {
          if (fin) finish(player.name)
          const next = queued.current.get(k)
          queued.current.delete(k)
          if (!next || !start(...next)) {
            busy.current.delete(k)
            show()
          }
        },
      })
      if (ok) busy.current.add(k)
      return ok
    }

    let changed = false
    now.forEach((n, k) => {
      const p = prev[k]
      if (p.pos === n.pos && p.fin === n.fin) return
      const lastMove = (teams[k] || emptyRaceTeam()).log.at(-1)
      const roll = lastMove && lastMove.from === p.pos && !lastMove.admin ? lastMove.roll : 0
      const args = [k, p.pos, n.fin ? lastIndex : n.pos, roll, n.fin]
      if (busy.current.has(k)) queued.current.set(k, args)
      else if (start(...args)) changed = true
    })
    if (changed) show()
  }, [players, teams, lastIndex, board])

  return flying
}

/** The snakes and ladders board. */
export default function RaceBoard({
  tiles,
  players,
  teams,
  mine,
  editing,
  symbolOf,
  onTile,
  onFinish,
}) {
  const board = useRef(null)
  const [jumps, setJumps] = useState(null)
  const last = tiles.length - 1
  const flying = useFlights(board, players, teams, last, symbolOf, onFinish)

  // Snakes and ladders are drawn over the tiles, so they're redrawn whenever the board changes size.
  useLayoutEffect(() => {
    const el = board.current
    const draw = () => {
      if (el.offsetParent !== null) setJumps(jumpsSvg(el, tiles))
    }
    draw()
    const watch = new ResizeObserver(draw)
    watch.observe(el)
    return () => watch.disconnect()
  }, [tiles])

  const stateOf = (k) => teams[k] || emptyRaceTeam()
  return (
    <div className="rboard" id="rBoard" ref={board}>
      {tiles.map((t, i) => {
        const p = tilePosition(i, tiles.length)
        const here = players
          .map((tm, k) => (stateOf(k).pos === i && !stateOf(k).finished ? { tm, k } : null))
          .filter(Boolean)
        const dir = i % 8 === 7 ? '↑' : Math.floor(i / 8) % 2 ? '←' : '→'
        const tag =
          t.kind === 'skip'
            ? `+${t.n || 2}`
            : t.kind === 'back'
              ? `-${t.n || 2}`
              : t.jump
                ? t.jump - 1 > i
                  ? `▲${t.jump}`
                  : `▼${t.jump}`
                : ''
        let cls = `rt c-${t.color}`
        if (mine && mine.pos === i && !mine.finished) cls += ' mine'
        if (mine && (mine.finished || i < mine.pos)) cls += ' done'
        return (
          <div
            key={i}
            className={cls}
            style={{ gridRow: p.row, gridColumn: p.col }}
            data-ri={i}
            title={`${i + 1}. ${t.label}`}
            onClick={editing ? () => onTile(i) : undefined}
          >
            <span className={'no' + (t.tier >= 0 ? ' d' + (t.tier >> 1) : '')}>{i + 1}</span>
            {tag && (
              <span className={'tag' + (t.jump ? (t.jump - 1 > i ? ' up' : ' dn') : '')}>
                {tag}
              </span>
            )}
            <span className="lb">{t.label}</span>
            <span className="ic">
              <TileIcon tile={t} />
            </span>
            <span className="pc">
              {here.slice(0, 5).map(({ tm, k }) => (
                <TeamHelm
                  key={k}
                  color={tm.color}
                  symbol={symbolOf(k)}
                  className={flying.has(k) ? 'rhid' : ''}
                  data-tk={k}
                  title={tm.name}
                />
              ))}
            </span>
            {i < last && <span className="dir">{dir}</span>}
          </div>
        )
      })}
      {jumps && (
        <svg
          className="rjump"
          aria-hidden="true"
          viewBox={jumps.viewBox}
          dangerouslySetInnerHTML={{ __html: jumps.html }}
        />
      )}
    </div>
  )
}
