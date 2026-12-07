import { Link, useLocation } from 'react-router'
import { useAdmin } from '../auth/admin.js'
import { PAGES, pagePath } from '../pages.js'
import { DISCORD_LOGO } from './discordLogo.js'

/** The nav tabs, in order. `short` is the label on narrow screens. */
const TABS = [
  {
    section: 'events',
    label: 'Events',
    icon: (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3 1h2v2h6V1h2v2h2v12H1V3h2zM3 6v7h10V6z" />
        <path d="M4 7h3v3H4z" />
      </svg>
    ),
  },
  {
    section: 'calendar',
    label: 'Calendar',
    short: 'Cal',
    icon: (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M1 3h14v12H1zM3 7v6h10V7z" />
        <path d="M4 1h2v3H4zM10 1h2v3h-2zM4 8h2v2H4zM7 8h2v2H7zM10 8h2v2h-2zM4 11h2v1H4zM7 11h2v1H7z" />
      </svg>
    ),
  },
  {
    section: 'leaderboards',
    label: 'Leaderboards',
    short: 'Scores',
    icon: (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M4 1h8v2h3v3l-1 2h-2.3A4 4 0 0 1 9 10.5V12h2v1h1v2H4v-2h1v-1h2v-1.5A4 4 0 0 1 4.3 8H2L1 6V3h3V1Zm-1 4v1l.4.6H4V5H3Zm9 0v1.6h.6L13 6V5h-1Z" />
      </svg>
    ),
  },
  {
    section: 'discord',
    label: 'Discord',
    className: 'dtab',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={DISCORD_LOGO} />
      </svg>
    ),
  },
  {
    section: 'support',
    label: 'Support',
    className: 'stab',
    icon: (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2 2h4v1h1v1h2V3h1V2h4v1h1v5h-1v1h-1v1h-1v1h-1v1h-1v1H9v1H7v-1H6v-1H5v-1H4v-1H3V9H2V8H1V3h1z" />
      </svg>
    ),
  },
  {
    section: 'members',
    label: 'Members',
    icon: (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M4 2h3v3H4zM9 2h3v3H9zM2 6h7v5H2zM9 6h5v5H9zM3 12h2v3H3zM6 12h2v3H6zM10 12h2v3h-2z" />
      </svg>
    ),
  },
  {
    section: 'ranks',
    label: 'Ranks',
    adminOnly: true,
    icon: (
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 0l2 4 4 .5-3 3 1 4.5-4-2-4 2 1-4.5-3-3L6 4z" />
        <path d="M3 13h10v3H3z" />
      </svg>
    ),
  },
]

const tabId = (section) => 'tab' + section[0].toUpperCase() + section.slice(1)

/** The top navigation, with the admin sign-in button. */
export default function SiteNav() {
  const { pathname } = useLocation()
  const admin = useAdmin()
  const section = PAGES.find((page) => pagePath(page) === pathname)?.section ?? 'home'
  const current = (name) => (name === section ? 'page' : undefined)

  async function onAuthClick() {
    if (admin.signedIn) await admin.signOut()
    else admin.openDialog('in')
  }

  return (
    <nav className="topnav" aria-label="Site">
      <Link
        className="brand"
        to="/"
        id="tabHome"
        aria-label="Dragonkins home"
        aria-current={current('home')}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 1 1 7h2v8h4v-5h2v5h4V7h2L8 1Z" />
        </svg>
        <span>DRAGONKINS</span>
      </Link>
      <span id="authBar" hidden={!admin.canSignIn}>
        <button
          type="button"
          className={'authnav' + (admin.signedIn ? ' on' : '')}
          id="authBtn"
          title={admin.title}
          onClick={onAuthClick}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M5 7V5a3 3 0 0 1 6 0v2h1v8H4V7zm2 0h2V5a1 1 0 0 0-2 0z" />
          </svg>
          <span id="authTxt">{admin.label}</span>
        </button>
      </span>
      <div className="tabs">
        {TABS.map((tab) => (
          <Link
            key={tab.section}
            to={`/${tab.section}`}
            id={tabId(tab.section)}
            className={tab.className}
            aria-current={current(tab.section)}
            hidden={tab.adminOnly && !admin.isAdmin}
          >
            {tab.icon}
            {tab.short ? (
              <>
                <span className="tl">{tab.label}</span>
                <span className="ts">{tab.short}</span>
              </>
            ) : (
              tab.label
            )}
          </Link>
        ))}
      </div>
    </nav>
  )
}
