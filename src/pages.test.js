import { describe, expect, it } from 'vitest'
import { PAGES, pagePath } from './pages.js'

// Every page of the site. Short links (#bingo) must still find every one.
const SITE_PAGES = [
  'home',
  'calendar',
  'members',
  'ranks',
  'race',
  'says',
  'bil',
  'support',
  'events',
  'bingo',
  'leaderboards',
  'discord',
]

describe('PAGES', () => {
  it('has every page, once', () => {
    const ids = PAGES.map((page) => page.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect([...ids].sort()).toEqual([...SITE_PAGES].sort())
  })

  it('gives every page a tab title ending in the site name', () => {
    for (const page of PAGES) expect(page.title).toMatch(/Dragonkins OSRS$/)
  })

  it('puts every page in a section that has a nav tab or is home', () => {
    const tabs = new Set(PAGES.filter((page) => page.navLabel).map((page) => page.section))
    for (const page of PAGES) expect(page.section === 'home' || tabs.has(page.section)).toBe(true)
  })
})

describe('page addresses', () => {
  const bingo = PAGES.find((page) => page.id === 'bingo')
  const home = PAGES.find((page) => page.id === 'home')

  it('routes home to / and other pages to /id', () => {
    expect(pagePath(home)).toBe('/')
    expect(pagePath(bingo)).toBe('/bingo')
  })
})
