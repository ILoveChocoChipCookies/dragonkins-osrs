import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import SignInDialog from './auth/SignInDialog.jsx'
import SiteNav from './components/SiteNav.jsx'
import SvgSprites from './components/SvgSprites.jsx'
import { PAGES, pagePath } from './pages.js'
import BilPage from './pages/bil/BilPage.jsx'
import BingoPage from './pages/bingo/BingoPage.jsx'
import CalendarPage from './pages/calendar/CalendarPage.jsx'
import DiscordPage from './pages/discord/DiscordPage.jsx'
import EventsPage from './pages/events/EventsPage.jsx'
import HomePage from './pages/home/HomePage.jsx'
import LeaderboardsPage from './pages/leaderboards/LeaderboardsPage.jsx'
import MembersPage from './pages/members/MembersPage.jsx'
import RacePage from './pages/race/RacePage.jsx'
import RanksPage from './pages/ranks/RanksPage.jsx'
import SaysPage from './pages/says/SaysPage.jsx'
import SupportPage from './pages/support/SupportPage.jsx'

/** The component for each page in PAGES. */
const PAGE_COMPONENTS = {
  home: HomePage,
  events: EventsPage,
  calendar: CalendarPage,
  leaderboards: LeaderboardsPage,
  members: MembersPage,
  ranks: RanksPage,
  bingo: BingoPage,
  bil: BilPage,
  race: RacePage,
  says: SaysPage,
  discord: DiscordPage,
  support: SupportPage,
}

/** On every page change: set the tab title and go back to the top. */
function PageChange() {
  const { pathname } = useLocation()
  useEffect(() => {
    const page = PAGES.find((p) => pagePath(p) === pathname)
    if (page) document.title = page.title
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <SiteNav />
      <PageChange />
      <Routes>
        {PAGES.map((page) => {
          const Page = PAGE_COMPONENTS[page.id]
          return <Route key={page.id} path={pagePath(page)} element={<Page />} />
        })}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <SignInDialog />
      <SvgSprites />
    </>
  )
}
