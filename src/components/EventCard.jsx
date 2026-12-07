import { uploadUrl } from '../data/supabaseStore.js'
import { parseDay } from '../lib/dates.js'

/**
 * One event in a list (Events page, Home page live events).
 * kind: "live", "up" or "past". `actions` is shown on the right (admin buttons on the Events page).
 */
export default function EventCard({ event, kind, actions = null }) {
  const day = parseDay(event.date)
  const end = event.end ? parseDay(event.end) : null
  const badge =
    kind === 'live' ? (
      <span className="badge">Live now</span>
    ) : event.status === 'ended' ? (
      <span className="badge off">Ended</span>
    ) : null
  const cls = 'ev' + (kind === 'past' ? ' past' : '') + (kind === 'live' ? ' on' : '')
  const picture = event.img ? uploadUrl(event.img) : ''
  return (
    <li className={cls}>
      <div className="dt">
        <b>{day.getDate()}</b>
        <span>{day.toLocaleDateString(undefined, { month: 'short' })}</span>
      </div>
      <div>
        {badge}
        <h4>{event.title}</h4>
        <p className="tm">
          {day.toLocaleDateString(undefined, { weekday: 'long' })}
          {end &&
            ' to ' +
              end.toLocaleDateString(undefined, {
                weekday: 'long',
                day: 'numeric',
                month: 'short',
              })}
          {event.time && ' · ' + event.time}
        </p>
        {event.desc && <p>{event.desc}</p>}
        {picture && (
          <a className="pic" href={picture} target="_blank" rel="noopener">
            <img src={picture} alt={event.title} loading="lazy" />
          </a>
        )}
      </div>
      {actions}
    </li>
  )
}
