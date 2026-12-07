// The full-screen celebration: big letters, confetti and,
// for the biggest wins, fireworks. Used for BINGO, BLACKOUT and the Billionaire wins.

const reducedMotion = () => {
  try {
    return matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )

/** Shows `letters` with `sub` under them over the whole page, then removes itself. */
export function bigCelebration(letters, sub, big) {
  const el = document.createElement('div')
  el.className = 'bigfx'
  const out = big ? 3.6 : 2.2
  const cols = ['#ffcf5a', '#8ac1ff', '#5a9ce8', '#ff7ab8', '#7be08f', '#ffffff', '#c77dff']
  const still = reducedMotion()
  let conf = ''
  const n = still ? 0 : big ? 140 : 60
  for (let k = 0; k < n; k++) {
    conf += `<i class="conf" style="--x:${Math.random() * 100}%;--w:${5 + Math.random() * 7}px;--c:${cols[k % cols.length]};--t:${1.8 + Math.random() * 1.8}s;--d:${Math.random() * (big ? 1.2 : 0.5)}s;--dx:${(Math.random() - 0.5) * 30}vw;--r:${(Math.random() - 0.5) * 1440}deg"></i>`
  }
  let fw = ''
  if (big && !still) {
    for (let f = 0; f < 6; f++) {
      const x = 10 + Math.random() * 80
      const y = 10 + Math.random() * 45
      const d = 0.3 + f * 0.35
      fw +=
        `<span class="fw" style="--x:${x}%;--y:${y}%">` +
        Array.from({ length: 16 }, (_, k) => {
          const a = (k / 16) * Math.PI * 2
          const dist = 70 + Math.random() * 60
          return `<i style="--c:${cols[(f + k) % cols.length]};--dx:${Math.cos(a) * dist}px;--dy:${Math.sin(a) * dist}px;--d:${d}s"></i>`
        }).join('') +
        `</span>`
    }
  }
  el.innerHTML = `${big ? '<span class="flash"></span>' : ''}${fw}${conf}<div class="wrap" style="--out:${out}s"><div class="word">${[
    ...letters,
  ]
    .map((ch, k) => `<span style="--i:${k}">${esc(ch)}</span>`)
    .join('')}</div><div class="sub">${esc(sub)}</div></div>`
  document.body.appendChild(el)
  setTimeout(() => el.remove(), (out + 0.6) * 1000 + (big ? 1500 : 800))
}
