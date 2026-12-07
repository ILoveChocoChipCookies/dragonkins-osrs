import { RankIcon } from '../../components/RankBadge.jsx'
import { RANKS, RANK_LADDER, SPECIAL_RANKS, STAFF_RANKS } from '../../game/ranks.js'

function describe(r) {
  if (r.kind !== 'ladder') return r.d
  if (r.req == null) return 'Guest'
  return `${r.req} event${r.req === 1 ? '' : 's'}`
}

function Rank({ k }) {
  return (
    <li>
      <RankIcon rank={k} />
      <b>{RANKS[k].l}</b>: {describe(RANKS[k])}
    </li>
  )
}

/** The "Rank guide" under the tracker: what each rank needs. */
export default function RankGuide() {
  return (
    <details className="rkguide">
      <summary>Rank guide</summary>
      <div className="cols" id="rkGuide">
        <div>
          <h4>Event ranks</h4>
          <ul>
            {RANK_LADDER.map(([k]) => (
              <Rank key={k} k={k} />
            ))}
          </ul>
        </div>
        <div>
          <h4>Special ranks (Templar, verified by an admin)</h4>
          <ul>
            {SPECIAL_RANKS.map(([k]) => (
              <Rank key={k} k={k} />
            ))}
          </ul>
        </div>
        <div>
          <h4>Champion and staff</h4>
          <ul>
            <Rank k="smiter" />
            <li>Overrides any other rank until the next big event&apos;s winners.</li>
            {STAFF_RANKS.map(([k]) => (
              <Rank key={k} k={k} />
            ))}
          </ul>
        </div>
      </div>
    </details>
  )
}
