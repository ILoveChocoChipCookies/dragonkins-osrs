import { useState } from 'react'
import { useAdmin } from '../../auth/admin.js'
import Modal from '../../components/Modal.jsx'
import { STAFF_ROLES, staffPictureFor } from '../../game/clan.js'
import { rankIconUrl } from '../../game/ranks.js'
import { cleanStaff } from '../../data/schema.js'
import { siteAsset } from '../../lib/siteAssets.js'

const CROWN =
  'M1 4h2v1h1v1h1V4h1V3h1V1h2v2h1v1h1v2h1V5h1V4h2v9H1z|M2 5h1v1h1v1h1v1h1V5h1V4h1V2h0v2h1v1h1v3h1V7h1V6h1V5h1v7H2z'
const STAR =
  'M7 0h2v4h1v1h5v2h-1v1h-1v1h-1v1h1v4h-1v1h-1v-1H9v-1H7v1H5v1H4v-1H3v-4h1V9H3V8H2V7H1V5h5V4h1z|M8 2h0v3h1v1h4v1h-1v1h-1v1h-1v2h1v2h-1v-1H9v-1H7v1H5v1H4v-2h1V9H4V8H3V7H3V6h4V5h1z'
const GOLD = ['#7a4a08', '#ffd24a']
const SILVER = ['#55555e', '#e6e6ee']
const JEWELS = [
  ['#c0392b', 'M7 9h2v2H7z'],
  ['#3a7bd5', 'M3 10h2v1H3zM11 10h2v1h-2z'],
]

/** Each role: its badge (crown or star, gold or silver) and its rank icon on the OSRS Wiki. */
const ROLE_LOOK = {
  owner: { shape: CROWN, colors: GOLD, jewels: true, rank: 'owner' },
  deputy: { shape: CROWN, colors: SILVER, jewels: true, rank: 'deputy_owner' },
  senior: { shape: STAR, colors: GOLD, jewels: false, rank: 'general' },
  admin: { shape: STAR, colors: SILVER, jewels: false, rank: 'captain' },
}

function RoleBadge({ look }) {
  const [outline, fill] = look.shape.split('|')
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
      <path fill={look.colors[0]} d={outline} />
      <path fill={look.colors[1]} d={fill} />
      {look.jewels && JEWELS.map(([c, d]) => <path key={c} fill={c} d={d} />)}
    </svg>
  )
}

/** Shows any 👑 in an administrator's name in silver. */
function SilverCrowns({ name }) {
  return name.split(/(\u{1F451})/u).map((part, i) =>
    part === '\u{1F451}' ? (
      <span key={i} className="silver">
        {part}
      </span>
    ) : (
      part
    ),
  )
}

function RankIcon({ rank }) {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  return <img className="rimg" src={rankIconUrl(rank)} alt="" onError={() => setFailed(true)} />
}

/** The "Staff team" section of the Home page, with its editor for admins. */
export default function StaffTeam({ config, saveConfig }) {
  const { isAdmin } = useAdmin()
  const [editing, setEditing] = useState(false)
  const staff = cleanStaff(config.staff)
  return (
    <div className="wrap sec" style={{ paddingTop: 0 }} id="staff">
      <div className="stafftop">
        <div>
          <h2>Staff team</h2>
          <p className="sub">
            The people who run Dragonkins. Message any of them in game or on Discord.
          </p>
        </div>
        <button className="btn" id="staffEdit" hidden={!isAdmin} onClick={() => setEditing(true)}>
          Edit staff team
        </button>
      </div>
      <div className="staff" id="staffGrid">
        {STAFF_ROLES.map(({ id, label }, i) => (
          <div key={id} className={'role' + (i < 2 ? ' top' : '')}>
            <RankIcon rank={ROLE_LOOK[id].rank} />
            <RoleBadge look={ROLE_LOOK[id]} />
            <h3>{label}</h3>
            <ul>
              {staff[id].length ? (
                staff[id].map((name, k) => {
                  const pic = staffPictureFor(name)
                  return (
                    <li
                      key={k}
                      className={pic ? 'haspic' : undefined}
                      tabIndex={pic ? 0 : undefined}
                    >
                      {pic && (
                        <span className="spic" aria-hidden="true">
                          <img src={siteAsset(`staff/${pic}.png`)} alt="" loading="lazy" />
                        </span>
                      )}
                      {id === 'admin' ? <SilverCrowns name={name} /> : name}
                    </li>
                  )
                })
              ) : (
                <li className="tba">To be announced</li>
              )}
            </ul>
          </div>
        ))}
      </div>
      <Modal id="staffDlg" open={editing && isAdmin} onClose={() => setEditing(false)}>
        <StaffForm staff={staff} saveConfig={saveConfig} onDone={() => setEditing(false)} />
      </Modal>
    </div>
  )
}

function StaffForm({ staff, saveConfig, onDone }) {
  const [message, setMessage] = useState('')
  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const next = {}
    for (const { id } of STAFF_ROLES) {
      next[id] = form.elements['sf-' + id].value
        .split('\n')
        .map((x) => x.trim().slice(0, 30))
        .filter(Boolean)
        .slice(0, 20)
    }
    if (await saveConfig({ staff: next })) onDone()
    else setMessage('Only the board owner or editors can change the board.')
  }
  return (
    <form id="staffForm" onSubmit={submit}>
      <h3>Staff team</h3>
      <p style={{ margin: 0, color: 'var(--mute)', fontSize: 14 }}>
        One name per line. Leave a role empty to show &quot;To be announced&quot;.
      </p>
      <div id="staffFields">
        {STAFF_ROLES.map(({ id, label }) => [
          <label key={id + 'l'} htmlFor={'sf-' + id}>
            {label}
          </label>,
          <textarea
            key={id}
            id={'sf-' + id}
            name={'sf-' + id}
            rows={2}
            maxLength={700}
            defaultValue={staff[id].join('\n')}
          />,
        ])}
      </div>
      {message && (
        <p role="status" style={{ fontSize: 14, color: '#ffb3a7', margin: '8px 0 0' }}>
          {message}
        </p>
      )}
      <div className="row">
        <button className="btn" type="button" id="staffCancel" onClick={onDone}>
          Cancel
        </button>
        <button className="btn gold">Save staff team</button>
      </div>
    </form>
  )
}
