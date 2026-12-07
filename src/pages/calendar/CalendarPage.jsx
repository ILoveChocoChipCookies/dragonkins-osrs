import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAdmin } from '../../auth/admin.js'
import EventEditor from '../../components/EventEditor.jsx'
import { useDoc } from '../../data/hooks.js'
import { cleanEvents, cleanHistory } from '../../data/schema.js'
import {
  CALENDAR_CATEGORIES,
  calendarItems,
  calendarYears,
  itemsOnDay,
} from '../../game/calendar.js'
import { isoDay, parseDay } from '../../lib/dates.js'
import { useWom } from '../../wom/womContext.js'

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
const pad = (n) => String(n).padStart(2, '0')

/** The birthday cake drawn on 30 November and next to birthday entries. */
function Cake() {
  return (
    <svg className="cake" viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#ffd36b" d="M5 0h1v2H5zM8 0h1v2H8zM11 0h1v2h-1z" />
      <path fill="#f2f2f2" d="M5 2h1v3H5zM8 2h1v3H8zM11 2h1v3h-1z" />
      <path fill="#ff7ab8" d="M2 5h12v4H2z" />
      <path fill="#fff" d="M2 5h12v1H2zM3 6h2v1H3zM7 6h2v1H7zM11 6h2v1h-2z" />
      <path fill="#8a4b2a" d="M2 9h12v5H2z" />
      <path fill="#ff7ab8" d="M2 11h12v1H2z" />
      <path fill="#5a3018" d="M1 14h14v1H1z" />
    </svg>
  )
}

/** One month of the year grid. */
function Month({ year, month, items, today, selected, thisMonth, onPick }) {
  const first = new Date(year, month, 1)
  const days = new Date(year, month + 1, 0).getDate()
  const offset = (first.getDay() + 6) % 7
  const ym = `${year}-${pad(month + 1)}`
  const inMonth = items.filter((i) => i.start.slice(0, 7) <= ym && i.end.slice(0, 7) >= ym)
  const count = new Set(inMonth.map((i) => i.id)).size
  const cells = []
  for (let d = 1; d <= days; d++) {
    const day = `${ym}-${pad(d)}`
    const on = itemsOnDay(inMonth, day)
    const weekday = (offset + d - 1) % 7
    const birthday = on.find((i) => i.cat === 'bday')
    const multi = on.find((i) => i.start !== i.end)
    const color = on.length ? CALENDAR_CATEGORIES[(birthday || multi || on[0]).cat][1] : ''
    const cls = ['cd']
    if (weekday > 4) cls.push('we')
    if (on.length) cls.push('has')
    if (multi) {
      cls.push('span')
      if (multi.start === day || weekday === 0 || d === 1) cls.push('s0')
      if (multi.end === day || weekday === 6 || d === days) cls.push('s1')
    }
    if (day < today) cls.push('past')
    if (day === today) cls.push('today')
    if (day === selected) cls.push('sel')
    if (birthday) cls.push('bd')
    const label =
      new Date(year, month, d).toLocaleDateString(undefined, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }) + (on.length ? `: ${on.map((i) => i.title).join(', ')}` : '')
    cells.push(
      <button
        key={day}
        type="button"
        className={cls.join(' ')}
        data-cd={day}
        style={color ? { '--c': color } : undefined}
        aria-label={label}
        aria-pressed={day === selected ? 'true' : undefined}
        onClick={() => onPick(day, false)}
      >
        {birthday ? <Cake /> : d}
        <span className="dots">
          {[...new Set(on.map((i) => i.cat))].slice(0, 3).map((k) => (
            <i key={k} style={{ '--c': CALENDAR_CATEGORIES[k][1] }} />
          ))}
        </span>
      </button>,
    )
  }
  return (
    <section
      className={'calm' + (month === thisMonth ? ' now' : '') + (month < thisMonth ? ' early' : '')}
    >
      <h3>
        {first.toLocaleDateString(undefined, { month: 'long' })}
        <small>{count ? `${count} event${count === 1 ? '' : 's'}` : ''}</small>
      </h3>
      <div className="calg">
        {WEEKDAYS.map((w) => (
          <span key={w} className="wd" aria-hidden="true">
            {w}
          </span>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={'o' + i} className="cd out" />
        ))}
        {cells}
      </div>
    </section>
  )
}

const shortDay = (d) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

/** The panel beside the grid: what's on the chosen day, and what's coming up. */
function DayPanel({ items, selected, today, isAdmin, onEdit, onAdd, onPick }) {
  const day = parseDay(selected)
  const on = itemsOnDay(items, selected)
  // Birthdays only show under "Coming up" when they are under 60 days away.
  const soonDay = parseDay(today)
  soonDay.setDate(soonDay.getDate() + 60)
  const soon = isoDay(soonDay)
  const upcoming = items
    .filter(
      (i) =>
        i.end >= today &&
        !itemsOnDay([i], selected).length &&
        (i.cat !== 'bday' || i.start <= soon),
    )
    .slice(0, 6)
  const thisYear = new Date().getFullYear()
  return (
    <aside className="calday" id="calDay" aria-live="polite">
      <h3>
        {day.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
      </h3>
      <p className="dsub">{selected === today ? 'Today' : day.getFullYear()}</p>
      <ul className="cev">
        {on.length ? (
          on.map((i) => {
            const [name, color] = CALENDAR_CATEGORIES[i.cat]
            const range =
              i.start !== i.end
                ? `${shortDay(parseDay(i.start))} to ${shortDay(parseDay(i.end))}`
                : ''
            return (
              <li key={i.id} style={{ '--c': color }}>
                <span className="ct">{name}</span>
                <h4>
                  {i.cat === 'bday' && <Cake />}
                  {i.title}
                </h4>
                {(range || i.time) && <p>{[range, i.time].filter(Boolean).join(' · ')}</p>}
                {i.desc && <p>{i.desc}</p>}
                {i.ev && isAdmin && (
                  <button className="btn" type="button" onClick={() => onEdit(i.id)}>
                    Edit
                  </button>
                )}
                {!i.ev && (i.cat === 'botw' || i.cat === 'sotw') && (
                  <p>
                    <Link to="/leaderboards" style={{ color: 'var(--gold2)' }}>
                      See the hiscores
                    </Link>
                  </p>
                )}
              </li>
            )
          })
        ) : (
          <li className="none">Nothing on this day.</li>
        )}
      </ul>
      {isAdmin && (
        <button
          className="btn gold"
          type="button"
          id="calAddDay"
          style={{ width: '100%', marginBottom: 16 }}
          onClick={onAdd}
        >
          Add event on this day
        </button>
      )}
      {upcoming.length > 0 && (
        <div className="calup">
          <h4>Coming up</h4>
          <ol>
            {upcoming.map((i) => {
              const target = i.start < today ? today : i.start
              const d = parseDay(target)
              return (
                <li key={i.id}>
                  <button
                    type="button"
                    data-cd={target}
                    style={{ '--c': CALENDAR_CATEGORIES[i.cat][1] }}
                    onClick={() => onPick(target, true)}
                  >
                    <span className="d">
                      {d.toLocaleDateString(
                        undefined,
                        d.getFullYear() === thisYear
                          ? { day: 'numeric', month: 'short' }
                          : { day: 'numeric', month: 'short', year: '2-digit' },
                      )}
                    </span>
                    <span className="t">
                      {i.cat === 'bday' && <Cake />}
                      {i.title}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
      )}
    </aside>
  )
}

export default function CalendarPage() {
  const { isAdmin } = useAdmin()
  const events = useDoc('board/events', cleanEvents)
  const history = useDoc('board/history', cleanHistory)
  const wom = useWom()
  const today = isoDay(new Date())
  const [year, setYear] = useState(() => new Date().getFullYear())
  const [selected, setSelected] = useState(today)
  const [showEarly, setShowEarly] = useState(false)
  const [editing, setEditing] = useState(null)
  const scrollTo = useRef(null)
  const items = calendarItems({
    events,
    history,
    womCompetitions: wom.calendar,
    years: calendarYears(year),
  })
  const used = new Set(items.map((i) => i.cat))
  const thisMonth = new Date().getFullYear() === year ? new Date().getMonth() : -1

  function pick(day, fromComingUp) {
    setSelected(day)
    setYear(+day.slice(0, 4))
    scrollTo.current = fromComingUp
      ? `.cd[data-cd="${day}"]`
      : innerWidth <= 1000
        ? '#calDay'
        : null
  }

  // After picking a day: bring it (or, on narrow screens, the day panel) into view.
  useEffect(() => {
    const target = scrollTo.current && document.querySelector(scrollTo.current)
    if (!target) return
    target.scrollIntoView(
      scrollTo.current === '#calDay'
        ? { block: 'start', behavior: 'smooth' }
        : { block: 'center', behavior: 'smooth' },
    )
    scrollTo.current = null
  }, [selected])

  const addOn = (day) => setEditing({ event: null, date: day || '' })

  return (
    <div id="v-calendar">
      <div className="cals">
        <div className="calhead">
          <div>
            <h2>Clan calendar</h2>
            <p className="sub">Every clan event for the year. Pick a day to see what&apos;s on.</p>
          </div>
          <div className="calnav">
            <button
              className="btn"
              type="button"
              id="calPrev"
              aria-label="Previous year"
              onClick={() => setYear((y) => y - 1)}
            >
              ‹
            </button>
            <b id="calYr" aria-live="polite">
              {year}
            </b>
            <button
              className="btn"
              type="button"
              id="calNext"
              aria-label="Next year"
              onClick={() => setYear((y) => y + 1)}
            >
              ›
            </button>
            <button
              className="btn"
              type="button"
              id="calToday"
              onClick={() => {
                setYear(new Date().getFullYear())
                setSelected(isoDay(new Date()))
              }}
            >
              Today
            </button>
            <button
              className="btn gold"
              type="button"
              id="calAdd"
              hidden={!isAdmin}
              onClick={() => addOn(selected)}
            >
              Add event
            </button>
          </div>
        </div>
        <ul className="calkey" id="calKey">
          {Object.entries(CALENDAR_CATEGORIES)
            .filter(([k]) => used.has(k) || k === 'event' || k === 'bday')
            .map(([k, [name, color]]) => (
              <li key={k} style={{ '--c': color }}>
                {k === 'bday' ? <Cake /> : <i />}
                {name}
              </li>
            ))}
        </ul>
        <div className="callay">
          <div>
            <button
              className={'btn calearly' + (thisMonth <= 0 || showEarly ? ' nope' : '')}
              type="button"
              id="calEarly"
              onClick={() => setShowEarly(true)}
            >
              Show earlier months
            </button>
            <div className={'calyear' + (showEarly ? ' all' : '')} id="calYear">
              {Array.from({ length: 12 }, (_, m) => (
                <Month
                  key={m}
                  year={year}
                  month={m}
                  items={items}
                  today={today}
                  selected={selected}
                  thisMonth={thisMonth}
                  onPick={pick}
                />
              ))}
            </div>
          </div>
          <DayPanel
            items={items}
            selected={selected}
            today={today}
            isAdmin={isAdmin}
            onEdit={(id) => setEditing({ event: events.find((e) => e.id === id) })}
            onAdd={() => addOn(selected)}
            onPick={pick}
          />
        </div>
      </div>
      <EventEditor
        editing={isAdmin ? editing : null}
        events={events}
        onClose={() => setEditing(null)}
      />
    </div>
  )
}
