import { forwardRef } from 'react'
import TeamHelm from '../../components/TeamHelm.jsx'
import { cleanColor } from '../../data/schema.js'
import { markKey, tilePoints } from '../../game/bingo.js'
import { formatPoints } from '../../lib/format.js'
import { siteAsset } from '../../lib/siteAssets.js'

/** The row heading in the left margin: the points for the tiles in that row. */
function RowHead({ points }) {
  return (
    <div className="rh" aria-hidden="true">
      {points}
      <small>pts</small>
    </div>
  )
}

/**
 * The bingo board: the 5×5 board, or all 64 pool tiles while an admin edits. `marks` is
 * cleanMarks() output, `score` the chosen team's scoreTeam(). onTile(i) gets the pool tile.
 */
const BingoBoard = forwardRef(function BingoBoard(
  { config, layout, marks, team, score, editing, lastStamp, symbolOf, onTile },
  ref,
) {
  const order = editing ? config.tiles.map((_, i) => i) : layout
  const has = (t, i) => marks.marks.has(markKey(t, i))
  return (
    <div className={'board ' + (editing ? 'editing' : 'b5')} id="board" ref={ref}>
      {order.map((i, pos) => {
        const t = config.tiles[i]
        const done = has(team, i)
        const pt = config.teams.map((tm, k) => (has(k, i) ? { tm, k } : null)).filter(Boolean)
        let head = ''
        if (editing) {
          if (i % 8 === 0) head = formatPoints(tilePoints(i))
        } else if (pos % 5 === 0) {
          const ps = layout.slice(pos, pos + 5).map(tilePoints)
          const lo = Math.min(...ps)
          const hi = Math.max(...ps)
          head = lo === hi ? formatPoints(lo) : formatPoints(lo) + '–' + formatPoints(hi)
        }
        const drop = done ? marks.info.get(markKey(team, i))?.drop : ''
        const cls = [
          'tile',
          done && 'done',
          score.inline.has(i) && 'inline',
          lastStamp === i && 'stamp',
        ]
          .filter(Boolean)
          .join(' ')
        return [
          head && <RowHead key={'h' + i} points={head} />,
          <button
            key={i}
            className={cls}
            data-i={i}
            aria-pressed={done ? 'true' : 'false'}
            title={t.label + (drop ? ' · ' + drop : '')}
            aria-label={t.label + (done ? ', done' : '')}
            onClick={() => onTile(i)}
          >
            <span className="pips">
              {pt.slice(0, 4).map(({ tm, k }) => (
                <TeamHelm
                  key={k}
                  color={cleanColor(tm.color)}
                  symbol={symbolOf(k)}
                  title={tm.name}
                />
              ))}
              {pt.length > 4 && <b>+{pt.length - 4}</b>}
            </span>
            {!editing && <span className="tpts">{formatPoints(tilePoints(i))}</span>}
            <span className={'art' + (t.icons.length > 1 ? ' two' : '')}>
              {t.icons.map((n) => (
                <img key={n} src={siteAsset(`icons/${n}.png`)} alt="" />
              ))}
            </span>
            <span className="lbl">{t.label}</span>
            {done && (
              <span className="tick">
                <svg viewBox="0 0 24 24">
                  <use href="#i-tick" />
                </svg>
              </span>
            )}
          </button>,
        ]
      })}
    </div>
  )
})

export default BingoBoard
