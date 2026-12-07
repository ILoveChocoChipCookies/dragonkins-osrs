import { useState } from 'react'
import { RANKS, rankIconUrl } from '../game/ranks.js'

const DARK_TEXT = ['templar', 'general', 'owner', 'deputy_owner', 'captain', 'recruit']

/** A clan rank's picture from the OSRS Wiki; left out if it doesn't load. */
export function RankIcon({ rank }) {
  const [failed, setFailed] = useState(false)
  const url = rankIconUrl(rank)
  if (!url || failed) return null
  return <img className="rki" src={url} alt="" loading="lazy" onError={() => setFailed(true)} />
}

/** A clan rank as a coloured badge with its picture. Unknown ranks show as Guest. */
export default function RankBadge({ rank }) {
  const info = RANKS[rank] || RANKS.guest
  return (
    <span className={'rkb' + (DARK_TEXT.includes(rank) ? ' dark' : '')} style={{ '--rc': info.c }}>
      <RankIcon rank={rank} />
      {info.l}
    </span>
  )
}
