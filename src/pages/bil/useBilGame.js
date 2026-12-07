// The Billionaire game on this device, from the start of a run to its end.
// The run lives in a ref and is changed in place; show() copies it into state so the
// page draws it. The timer, curtains and stage lights are changed on the page directly.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  BIL_LADDER,
  BIL_QUESTION_COUNT,
  banked,
  newQuestionHistory,
  pickQuestion,
  safeWinnings,
} from '../../game/billionaire.js'
import { bigCelebration } from '../../lib/bigCelebration.js'
import { formatGp } from '../../lib/format.js'
import { shuffled } from '../../lib/random.js'
import { loadBank, loadedBank } from './questionBank.js'

const reducedMotion = () => {
  try {
    return matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

/** All the curtains (on the stage drawing and over the question board), moved together. */
function curtains(root) {
  const list = root ? [...root.querySelectorAll('.bcurt')] : []
  if (!list.length) return null
  return {
    set className(v) {
      list.forEach((e) => (e.className = v))
    },
    reflow() {
      list.forEach((e) => void e.offsetWidth)
    },
    add: (...k) => list.forEach((e) => e.classList.add(...k)),
    remove: (...k) => list.forEach((e) => e.classList.remove(...k)),
    has: (k) => list[0].classList.contains(k),
    say: (html) => root.querySelectorAll('.bgo').forEach((e) => (e.innerHTML = html)),
  }
}

/** A copy of the run for drawing. */
const snapshot = (g) => (g ? { ...g, removed: new Set(g.removed), life: { ...g.life } } : null)

/**
 * `ctx` is kept current by the page: { root, stage (refs), bil, me, unlocked(i), runs, save(i, rec) }.
 * Returns { game, note, playing, start, pick, fiftyFifty, moreTime, reset, … }.
 */
export function useBilGame(ctx) {
  const gameRef = useRef(null)
  const [game, setGame] = useState(null)
  const [note, setNote] = useState('')
  const [playing, setPlaying] = useState(false)
  const latest = useRef(ctx)
  useLayoutEffect(() => {
    latest.current = ctx
  })

  const [fns] = useState(() => {
    const show = () => setGame(snapshot(gameRef.current))
    const scene = () => latest.current.root.current?.querySelector('.bscene')
    const stage = () => latest.current.stage.current
    const sceneFx = (cls) => {
      const e = scene()
      if (!e) return
      e.classList.remove('red', 'gold')
      if (cls) {
        void e.offsetWidth
        e.classList.add(cls)
      }
    }
    const talk = (on) => scene()?.classList.toggle('talk', !!on)

    const save = (status) => {
      const g = gameRef.current
      const { me, save: write } = latest.current
      if (!g || me < 0) return
      const rec = {
        status,
        q: g.n,
        life: g.lives,
        gp: status === 'playing' ? banked(g.n) : g.gp,
        at: g.at,
        end: status === 'playing' ? 0 : Date.now(),
        log: g.log.slice(-60),
      }
      write(me, rec).then((ok) => {
        if (!ok && gameRef.current === g) {
          g.msg = "Your progress didn't save. Check your connection."
          show()
        }
      })
    }

    const playMode = (on) => {
      setPlaying(!!on)
      if (on) {
        const v = latest.current.root.current
        if (v) {
          const top = v.getBoundingClientRect().top + scrollY - 8
          scrollTo({ top, behavior: reducedMotion() ? 'auto' : 'smooth' })
        }
        setTimeout(() => show(), 700)
      }
    }

    const tick = (now) => {
      const g = gameRef.current
      if (!g || g.over || g.busy) return
      const total = latest.current.bil.time * 1000 + g.extra
      const left = Math.max(0, total - (now - g.t0))
      const f = left / total
      const c = document.getElementById('bTmC')
      const n = document.getElementById('bTmN')
      const tm = document.getElementById('bTm')
      if (c) {
        c.style.strokeDashoffset = String(276.5 * (1 - f))
        n.textContent = Math.ceil(left / 1000)
        tm.classList.toggle('low', left <= 2000)
        tm.classList.toggle('mid', left > 2000 && f < 0.6)
      }
      if (left <= 0) return answer(-1)
      g.raf = requestAnimationFrame(tick)
    }

    const next = () => {
      const g = gameRef.current
      talk(1)
      g.q = pickQuestion(loadedBank(), g.n, g.used)
      g.removed = new Set()
      g.busy = false
      g.t0 = performance.now()
      g.extra = 0
      g.answer = null
      g.msg = null
      g.heartBreak = false
      g.livesAtStart = g.lives
      g.shownN = g.n
      g.qn++
      show()
      cancelAnimationFrame(g.raf)
      g.raf = requestAnimationFrame(tick)
    }

    const end = (status) => {
      const g = gameRef.current
      talk(0)
      playMode(0)
      g.over = true
      g.status = status
      if (status === 'walked') g.gp = banked(g.n)
      save(status)
      show()
      if (status === 'won') bigCelebration('BILLION', '1,000,000,000 gp! Legendary!', true)
      else if (status === 'walked' && g.gp >= 32e6)
        bigCelebration(formatGp(g.gp), 'What a run!', false)
    }

    const gameOver = (g, status) => {
      const c = curtains(latest.current.root.current)
      const st = stage()
      st?.classList.add('bglow-red')
      sceneFx('red')
      talk(0)
      const done = () => {
        st?.classList.remove('bglow-red')
        sceneFx(null)
      }
      if (!c || reducedMotion()) {
        setTimeout(() => {
          done()
          end(status)
        }, 1600)
        return
      }
      const T = 1400
      setTimeout(() => {
        if (st) st.style.minHeight = Math.max(st.offsetHeight, 300) + 'px'
        c.className = 'bcurt on notr'
        c.reflow()
        c.remove('notr')
        c.add('shut')
      }, T)
      setTimeout(() => {
        c.say(
          `<b>GAME OVER</b><span>${status === 'timeout' ? 'Time ran out' : 'Wrong answer'}. You leave with <em>${formatGp(g.gp)} gp</em></span>`,
        )
        c.add('over')
        end(status)
        done()
      }, T + 1150)
      setTimeout(() => c.remove('over'), T + 1150 + 3000)
      setTimeout(() => c.remove('shut'), T + 1150 + 3300)
      setTimeout(
        () => {
          if (!c.has('shut')) c.className = 'bcurt'
          if (st) st.style.minHeight = ''
        },
        T + 1150 + 3300 + 1200,
      )
    }

    const answer = (k) => {
      const g = gameRef.current
      if (!g || g.over || g.busy) return
      g.busy = true
      cancelAnimationFrame(g.raf)
      const ok = k === g.q.a
      g.answer = { k, ok, reveal: false }
      if (k < 0) g.msg = "Time's up!"
      g.log.push({ q: g.q.q, a: g.q.opts[g.q.a], ok })
      show()
      setTimeout(
        () => {
          g.answer = { k, ok, reveal: true }
          if (ok) {
            g.n++
            if (g.n >= BIL_QUESTION_COUNT) {
              g.gp = 1e9
              end('won')
              return
            }
            g.msg = { correct: BIL_LADDER[g.n - 1] }
            save('playing')
            show()
            setTimeout(() => {
              if (gameRef.current === g && !g.over) next()
            }, 1500)
          } else if (g.lives > 0) {
            g.lives--
            const st = stage()
            st?.classList.add('bglow-red')
            sceneFx('red')
            g.heartBreak = true
            g.msg = { saved: k < 0 }
            save('playing')
            show()
            setTimeout(() => {
              st?.classList.remove('bglow-red')
              sceneFx(null)
            }, 1500)
            setTimeout(() => {
              if (gameRef.current === g && !g.over) next()
            }, 2600)
          } else {
            g.gp = safeWinnings(g.n)
            g.reveal = g.q.opts[g.q.a]
            show()
            gameOver(g, k < 0 ? 'timeout' : 'lost')
          }
        },
        k >= 0 ? 700 : 200,
      )
    }

    const openCurtains = () => {
      const c = curtains(latest.current.root.current)
      const st = stage()
      playMode(1)
      if (st) {
        st.classList.remove('bglow-red', 'bglow-gold')
        void st.offsetWidth
        st.classList.add('bglow-gold')
        setTimeout(() => st.classList.remove('bglow-gold'), 1700)
      }
      sceneFx('gold')
      if (!c || reducedMotion()) return next()
      c.className = 'bcurt on shut notr'
      c.reflow()
      c.remove('notr')
      next()
      const g = gameRef.current
      g.busy = true
      cancelAnimationFrame(g.raf)
      setTimeout(() => c.remove('shut'), 450)
      setTimeout(() => {
        c.className = 'bcurt'
        if (gameRef.current === g && !g.over) {
          g.busy = false
          g.t0 = performance.now()
          g.raf = requestAnimationFrame(tick)
        }
      }, 450 + 1150)
    }

    const start = () => {
      const { bil, me, unlocked, runs } = latest.current
      if (!bil.live || me < 0 || !unlocked(me)) return
      if (!loadedBank()) {
        setNote('Loading the questions…')
        loadBank().then((b) => {
          if (b) {
            setNote('')
            start()
          } else setNote('The questions did not load. Check your connection and reload the page.')
        })
        return
      }
      const r = runs[me]
      if (r && r.status !== 'playing') return
      gameRef.current = {
        n: 0,
        used: newQuestionHistory(),
        q: null,
        life: { ff: true, tt: true },
        lives: 1,
        livesAtStart: 1,
        over: false,
        status: '',
        gp: 0,
        log: [],
        at: Date.now(),
        busy: false,
        raf: 0,
        qn: 0,
        shownN: 0,
        removed: new Set(),
        extra: 0,
        answer: null,
        msg: null,
        heartBreak: false,
        reveal: '',
      }
      save('playing')
      openCurtains()
    }

    const fiftyFifty = () => {
      const g = gameRef.current
      if (!g || g.over || !g.life.ff || g.busy) return
      g.life.ff = false
      const wrong = shuffled([0, 1, 2, 3].filter((k) => k !== g.q.a)).slice(0, 2)
      wrong.forEach((k) => g.removed.add(k))
      show()
    }

    const moreTime = () => {
      const g = gameRef.current
      if (!g || g.over || !g.life.tt || g.busy) return
      g.life.tt = false
      g.extra += 5000
      g.msg = '+5 seconds!'
      show()
    }

    const pick = (k) => {
      const g = gameRef.current
      if (!g || g.over || g.removed.has(k)) return
      answer(k)
    }

    /** Leaving the page mid-question ends the run with the safe winnings. */
    const leave = () => {
      const g = gameRef.current
      if (g && !g.over && latest.current.me >= 0) {
        g.over = true
        cancelAnimationFrame(g.raf)
        g.gp = safeWinnings(g.n)
        save('left')
      }
    }

    const hidden = () => {
      const g = gameRef.current
      if (document.hidden && g && !g.over && !g.busy) {
        g.busy = true
        cancelAnimationFrame(g.raf)
        g.gp = safeWinnings(g.n)
        g.reveal = g.q.opts[g.q.a]
        end('left')
      }
    }

    const keys = (e) => {
      const g = gameRef.current
      if (!g || g.over || g.busy) return
      const k = 'abcd'.indexOf(e.key.toLowerCase())
      if (k >= 0 && !g.removed.has(k)) {
        e.preventDefault()
        answer(k)
      }
    }

    /** Forgets a finished run, so the page shows the player's intro again. */
    const reset = () => {
      const g = gameRef.current
      if (g && !g.over) return false
      gameRef.current = null
      show()
      return true
    }

    const inProgress = () => {
      const g = gameRef.current
      return !!g && !g.over
    }

    return { start, pick, fiftyFifty, moreTime, leave, hidden, keys, reset, inProgress }
  })

  useEffect(() => {
    const { leave, hidden, keys } = fns
    document.addEventListener('keydown', keys)
    addEventListener('pagehide', leave)
    document.addEventListener('visibilitychange', hidden)
    loadBank()
    return () => {
      document.removeEventListener('keydown', keys)
      removeEventListener('pagehide', leave)
      document.removeEventListener('visibilitychange', hidden)
      // Going to another page of the site ends the run too.
      leave()
    }
  }, [fns])

  return { game, note, playing, ...fns }
}
