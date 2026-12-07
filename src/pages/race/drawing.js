// Drawing on the Tile Race board without React: the snakes and ladders and the
// piece that flies from tile to tile. Both measure the tiles.
import { clanSymbolUrl } from '../../game/clan.js'

/** The SVG for the snakes and ladders over `board` (the #rBoard element): { viewBox, html }. */
export function jumpsSvg(board, tiles) {
  const B = board.getBoundingClientRect()
  const centre = (i) => {
    const el = board.querySelector(`.rt[data-ri="${i}"]`)
    if (!el) return null
    const r = el.getBoundingClientRect()
    return {
      x: r.left - B.left + r.width / 2,
      y: r.top - B.top + r.height / 2,
      w: r.width,
      h: r.height,
    }
  }
  let out =
    '<defs><linearGradient id="sg" x1="0" x2="1"><stop offset="0" stop-color="#2e8b3a"/><stop offset="1" stop-color="#8bc34a"/></linearGradient></defs>'

  function snake(a, b) {
    const dx = b.x - a.x
    const dy = b.y - a.y
    const L = Math.hypot(dx, dy) || 1
    const px = -dy / L
    const py = dx / L
    const w = Math.max(6, a.w * 0.09)
    const n = 40
    const amp = Math.min(26, a.w * 0.22)
    const waves = Math.max(1.5, L / (a.w * 1.3))
    let d = ''
    for (let k = 0; k <= n; k++) {
      const f = k / n
      const o = Math.sin(f * Math.PI * 2 * waves) * amp * (1 - f * 0.6)
      const x = a.x + dx * f + px * o
      const y = a.y + dy * f + py * o
      d += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)
    }
    out += `<g stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${d}" stroke="#0d2410" stroke-width="${w * 1.7}"/><path d="${d}" stroke="url(#sg)" stroke-width="${w * 1.2}"/><path d="${d}" stroke="#f5d742" stroke-width="${w * 0.45}" stroke-dasharray="${w * 0.4} ${w * 1.6}"/></g>`
    const hx = a.x
    const hy = a.y
    const r = w * 1.1
    out += `<g><ellipse cx="${hx}" cy="${hy}" rx="${r * 1.25}" ry="${r}" fill="#2e8b3a" stroke="#0d2410" stroke-width="${w * 0.35}"/><circle cx="${hx - r * 0.45}" cy="${hy - r * 0.25}" r="${r * 0.3}" fill="#fff"/><circle cx="${hx + r * 0.45}" cy="${hy - r * 0.25}" r="${r * 0.3}" fill="#fff"/><circle cx="${hx - r * 0.45}" cy="${hy - r * 0.2}" r="${r * 0.14}" fill="#000"/><circle cx="${hx + r * 0.45}" cy="${hy - r * 0.2}" r="${r * 0.14}" fill="#000"/><path d="M${hx} ${hy + r * 0.7}l0 ${r * 0.7}m0 0l-${r * 0.3} ${r * 0.35}m${r * 0.3} -${r * 0.35}l${r * 0.3} ${r * 0.35}" stroke="#e22" stroke-width="${w * 0.25}" fill="none" stroke-linecap="round"/></g>`
  }

  tiles.forEach((t, i) => {
    if (!t.jump) return
    const a = centre(i)
    const b = centre(t.jump - 1)
    if (!a || !b) return
    const dx = b.x - a.x
    const dy = b.y - a.y
    const L = Math.hypot(dx, dy) || 1
    const ux = dx / L
    const uy = dy / L
    const px = -uy
    const py = ux
    const w = Math.max(6, a.w * 0.09)
    if (t.jump - 1 > i) {
      // A ladder.
      const s0 = a.w * 0.18
      const ax = a.x + ux * s0
      const ay = a.y + uy * s0
      const bx = b.x - ux * s0
      const by = b.y - uy * s0
      const LL = L - 2 * s0
      let rungs = ''
      for (let d = w * 1.6; d < LL - w; d += w * 2.4) {
        const x = ax + ux * d
        const y = ay + uy * d
        rungs += `M${x + px * w} ${y + py * w}L${x - px * w} ${y - py * w}`
      }
      const rails = `M${ax + px * w} ${ay + py * w}L${bx + px * w} ${by + py * w}M${ax - px * w} ${ay - py * w}L${bx - px * w} ${by - py * w}`
      out += `<g stroke-linecap="round"><path d="${rails}${rungs}" stroke="#2a1606" stroke-width="${w * 0.75}" fill="none"/><path d="${rails}" stroke="#d9a04a" stroke-width="${w * 0.45}" fill="none"/><path d="${rungs}" stroke="#f2cf74" stroke-width="${w * 0.4}" fill="none"/></g>`
    } else {
      // A snake: head in the bottom-left corner of tile a (clear of the boss icon), tail in the
      // bottom-left corner of tile b.
      const corner = (q) => ({ x: q.x - q.w * 0.36, y: q.y + q.h * 0.34, w: q.w, h: q.h })
      snake(corner(a), corner(b))
    }
  })
  return { viewBox: `0 0 ${B.width} ${B.height}`, html: out }
}

function spot(board, i) {
  const el = board.querySelector(`.rt[data-ri="${i}"]`)
  if (!el) return null
  const B = board.parentElement.getBoundingClientRect()
  const r = el.getBoundingClientRect()
  const big = Math.max(48, Math.min(118, r.width * 0.86))
  const small = Math.max(16, Math.min(30, r.width * 0.22))
  return {
    cx: r.left - B.left + r.width / 2,
    cy: r.top - B.top + r.height * 0.52,
    by: r.bottom - B.top - small / 2 - 4,
    big,
    small,
    el,
  }
}

const place = (x, y, s, rot) =>
  `translate(${x}px,${y}px) translate(-50%,-50%) scale(${s}) rotate(${rot || 0}deg)`

function follow(el) {
  if (!el) return
  const r = el.getBoundingClientRect()
  if (r.top < 80 || r.bottom > innerHeight - 20) {
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    } catch {
      // Old browsers: no smooth scrolling.
    }
  }
}

function trail(box, x, y, size, color) {
  const t = document.createElement('i')
  t.className = 'rtrail'
  t.style.cssText = `--c:${color};left:${x}px;top:${y}px;width:${size}px;height:${size}px`
  box.append(t)
  setTimeout(() => t.remove(), 700)
}

/**
 * Flies team `k`'s piece over the board from tile `from` to tile `to`: hopping one tile at a time
 * for a roll, then sliding along a snake or ladder. Calls onDone() when it has landed.
 * `piece` is { name, color, symbol }.
 */
export function flyPiece({ board, from, to, roll, lastIndex, piece, onDone }) {
  const box = board.parentElement
  const points = []
  if (roll && to !== from) {
    const land = Math.min(lastIndex, from + roll)
    for (let i = from + 1; i <= land; i++) points.push({ i, hop: true })
    if (land !== to) points.push({ i: to, hop: false })
  } else points.push({ i: to, hop: false })
  const start = spot(board, from)
  if (!start) return false
  const spots = [
    start,
    ...points.map((q) => {
      const s = spot(board, q.i)
      return s ? { ...s, hop: q.hop } : null
    }),
  ].filter(Boolean)
  if (spots.length < 2) return false

  const S = start.big
  const flier = document.createElement('div')
  flier.className = 'rfly'
  flier.style.cssText = `--c:${piece.color};width:${S}px;height:${S}px;transform:${place(start.cx, start.by, start.small / S)}`
  const wrap = document.createElement('span')
  wrap.className = 'rhw'
  const helm = document.createElement('i')
  helm.className = 'helm'
  helm.style.cssText = `--c:${piece.color}${piece.symbol ? `;--s:url('${clanSymbolUrl(piece.symbol)}')` : ''};display:block;width:100%;height:100%`
  if (piece.symbol) helm.setAttribute('data-sym', '')
  wrap.append(helm)
  flier.append(wrap)
  const tag = document.createElement('span')
  tag.className = 'rflytag'
  tag.textContent = piece.name
  flier.append(tag)
  box.append(flier)

  // Rise from the corner slot to full size on the start tile, move, then shrink into the new tile.
  const legs = [
    {
      kf: [
        { transform: place(start.cx, start.by, start.small / S) },
        { transform: place(start.cx, start.cy, 1) },
      ],
      d: 260,
      e: 'ease-out',
      to: start,
    },
  ]
  for (let j = 1; j < spots.length; j++) {
    const a = spots[j - 1]
    const b = spots[j]
    if (b.hop) {
      legs.push({
        kf: [
          { transform: place(a.cx, a.cy, 1) },
          {
            transform: place(
              (a.cx + b.cx) / 2,
              Math.min(a.cy, b.cy) - S * 0.75,
              1.15,
              b.cx > a.cx ? 8 : -8,
            ),
            offset: 0.45,
          },
          { transform: place(b.cx, b.cy, 0.92), offset: 0.85 },
          { transform: place(b.cx, b.cy, 1) },
        ],
        d: 420,
        e: 'ease-in-out',
        to: b,
        trail: a,
      })
    } else {
      const up = b.cy < a.cy
      legs.push({
        kf: [
          { transform: place(a.cx, a.cy, 1) },
          { transform: place(a.cx, a.cy, 1.15, up ? -10 : 10), offset: 0.15 },
          {
            transform: place(
              (a.cx + b.cx) / 2,
              (a.cy + b.cy) / 2 - (up ? S * 0.6 : -S * 0.2),
              1.35,
              up ? -18 : 540,
            ),
            offset: 0.6,
          },
          { transform: place(b.cx, b.cy, 1) },
        ],
        d: Math.min(1500, 700 + Math.hypot(b.cx - a.cx, b.cy - a.cy) * 1.3),
        e: 'cubic-bezier(.45,0,.3,1)',
        to: b,
        trail: a,
        slide: true,
      })
    }
  }
  const end = spots[spots.length - 1]
  legs.push({
    kf: [
      { transform: place(end.cx, end.cy, 1) },
      { transform: place(end.cx, end.cy, 1.2) },
      { transform: place(end.cx, end.by, end.small / S) },
    ],
    d: 420,
    e: 'ease-in',
    land: true,
  })

  let j = 0
  const step = () => {
    if (j >= legs.length) {
      flier.remove()
      onDone()
      return
    }
    const leg = legs[j++]
    if (leg.to) follow(leg.to.el)
    if (leg.trail) {
      const n = leg.slide ? 6 : 2
      for (let t = 1; t <= n; t++) {
        setTimeout(
          () => {
            const r = flier.getBoundingClientRect()
            const B = box.getBoundingClientRect()
            trail(
              box,
              r.left - B.left + r.width / 2,
              r.top - B.top + r.height / 2,
              S * 0.55,
              piece.color,
            )
          },
          (leg.d * t) / (n + 1),
        )
      }
    }
    if (leg.to && leg.to.el) {
      const el = leg.to.el
      setTimeout(() => {
        el.classList.remove('rstep')
        void el.offsetWidth
        el.classList.add('rstep')
      }, leg.d * 0.8)
    }
    if (leg.land) flier.classList.add('land')
    const anim = flier.animate(leg.kf, { duration: leg.d, easing: leg.e, fill: 'forwards' })
    anim.onfinish = step
  }
  setTimeout(step, 100)
  return true
}
