// Bingo celebrations, drawn without React:
// ink bursts on a stamped tile and glowing lines, then the big "BINGO" / "BLACKOUT" overlay.
import { BOARD_LINES, LINE_POINTS } from '../../game/bingo.js'
import { bigCelebration as fxBig } from '../../lib/bigCelebration.js'

const reducedMotion = () => {
  try {
    return matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

function tileRect(board, fx, i) {
  const b = board.querySelector(`.tile[data-i="${i}"]`)
  if (!b) return null
  const host = fx.getBoundingClientRect()
  const r = b.getBoundingClientRect()
  return {
    x: r.left - host.left + r.width / 2,
    y: r.top - host.top + r.height / 2,
    w: r.width,
    h: r.height,
  }
}

function fxAdd(fx, html, ms) {
  const d = document.createElement('div')
  d.innerHTML = html
  const nodes = [...d.children]
  nodes.forEach((n) => fx.appendChild(n))
  setTimeout(() => nodes.forEach((n) => n.remove()), ms)
}

function fxStamp(board, fx, i, color) {
  if (reducedMotion()) return
  const r = tileRect(board, fx, i)
  if (!r) return
  let h = `<span class="ring" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.w}px"></span><span class="seal" style="left:${r.x}px;top:${r.y}px;width:${r.w * 0.82}px;height:${r.w * 0.82}px"><b>DK</b></span>`
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 + Math.random() * 0.4
    const dist = r.w * (0.55 + Math.random() * 0.5)
    h += `<span class="ink" style="left:${r.x}px;top:${r.y}px;--s:${4 + Math.random() * 6}px;--c:${k % 3 ? color : '#ffcf5a'};--dx:${Math.cos(a) * dist}px;--dy:${Math.sin(a) * dist}px"></span>`
  }
  fxAdd(fx, h, 900)
  board.classList.remove('shake')
  void board.offsetWidth
  board.classList.add('shake')
  setTimeout(() => board.classList.remove('shake'), 400)
}

function fxLines(board, fx, lines) {
  if (reducedMotion()) return
  let h = ''
  lines.forEach((line, li) => {
    const rs = line.map((i) => tileRect(board, fx, i)).filter(Boolean)
    if (rs.length < 5) return
    rs.forEach((r, k) => {
      h += `<span class="lglow" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;--d:${li * 0.25 + k * 0.09}s"></span>`
    })
    const a = rs[0]
    const b = rs[4]
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
    h += `<span class="beam" style="left:${a.x}px;top:${a.y - 5}px;width:${len}px;transform:rotate(${ang}deg)"></span>`
  })
  fxAdd(fx, h, 2200)
}

/**
 * Celebrates a stamp on pool tile `tile`: the ink burst, then any lines it completed, then BINGO or
 * BLACKOUT. `before` and `after` are scoreTeam() results; `stamped(tile)` says whether the team has
 * the tile after this stamp. Returns the text for screen readers, or "" when there is none.
 */
export function celebrate({ board, fx, tile, layout, before, after, stamped, color, teamName }) {
  fxStamp(board, fx, tile, color)
  const fresh = BOARD_LINES.map((line) => line.map((pos) => layout[pos])).filter(
    (line) => line.includes(tile) && line.every(stamped),
  )
  if (after.tiles === layout.length && before.tiles < layout.length) {
    if (fresh.length) setTimeout(() => fxLines(board, fx, fresh), 300)
    setTimeout(() => {
      if (!reducedMotion()) {
        board.classList.add('wave')
        ;[...board.querySelectorAll('.tile')].forEach((t, k) => t.style.setProperty('--k', k))
        setTimeout(() => board.classList.remove('wave'), 2200)
      }
      fxBig('BLACKOUT', `${teamName || 'Your team'} completed the whole board!`, true)
    }, 900)
    return 'Board complete! Every tile is stamped.'
  }
  if (after.bingos > before.bingos) {
    const more = after.bingos - before.bingos
    setTimeout(() => fxLines(board, fx, fresh), 300)
    setTimeout(
      () =>
        fxBig(
          'BINGO',
          more > 1
            ? `${more} lines at once! +${LINE_POINTS * more} points`
            : `Line complete! +${LINE_POINTS} points`,
          false,
        ),
      550,
    )
    return `Bingo! ${after.bingos} line${after.bingos === 1 ? '' : 's'} complete.`
  }
  return ''
}
