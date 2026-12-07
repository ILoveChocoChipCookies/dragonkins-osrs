/**
 * Every page of the site.
 *
 * - id:       the page's name in the URL (#/bingo; old links use #bingo)
 * - title:    the browser tab title
 * - navLabel: text in the top navigation, or null for pages reached another way
 * - section:  the nav tab that lights up for this page
 *
 * @typedef {{ id: string, title: string, navLabel: string | null, section: string }} Page
 * @type {Page[]}
 */
export const PAGES = [
  { id: 'home', title: 'Dragonkins OSRS', navLabel: null, section: 'home' },
  {
    id: 'events',
    title: 'Events · Dragonkins OSRS',
    navLabel: 'Events',
    section: 'events',
  },
  {
    id: 'calendar',
    title: 'Calendar · Dragonkins OSRS',
    navLabel: 'Calendar',
    section: 'calendar',
  },
  {
    id: 'leaderboards',
    title: 'Clan hiscores · Dragonkins OSRS',
    navLabel: 'Leaderboards',
    section: 'leaderboards',
  },
  {
    id: 'discord',
    title: 'Discord · Dragonkins OSRS',
    navLabel: 'Discord',
    section: 'discord',
  },
  {
    id: 'support',
    title: 'Support the clan · Dragonkins OSRS',
    navLabel: 'Support',
    section: 'support',
  },
  {
    id: 'members',
    title: 'Members · Dragonkins OSRS',
    navLabel: 'Members',
    section: 'members',
  },
  {
    id: 'ranks',
    title: 'Rank tracker · Dragonkins OSRS',
    navLabel: 'Ranks',
    section: 'ranks',
  },
  {
    id: 'bingo',
    title: 'Bingo · Events · Dragonkins OSRS',
    navLabel: null,
    section: 'events',
  },
  {
    id: 'race',
    title: 'Tile Race · Events · Dragonkins OSRS',
    navLabel: null,
    section: 'events',
  },
  {
    id: 'says',
    title: 'Nella Says · Events · Dragonkins OSRS',
    navLabel: null,
    section: 'events',
  },
  {
    id: 'bil',
    title: 'Who Wants to Be a Billionaire · Events · Dragonkins OSRS',
    navLabel: null,
    section: 'events',
  },
]

/** The route path for a page: '/' for home, '/bingo' for bingo. */
export function pagePath(page) {
  return page.id === 'home' ? '/' : `/${page.id}`
}
