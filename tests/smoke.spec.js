import { expect, test } from '@playwright/test'

test('the site loads', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Dragonkins OSRS')
  await expect(page.getByRole('navigation', { name: 'Site' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dragonkins')
})

test('old-style links (#bingo) open the right page', async ({ page }) => {
  await page.goto('/#bingo')
  await expect(page).toHaveURL(/\/#\/bingo$/)
  await expect(page).toHaveTitle('Bingo · Events · Dragonkins OSRS')
  // Bingo belongs to the Events section of the nav.
  const nav = page.getByRole('navigation', { name: 'Site' })
  await expect(nav.getByRole('link', { name: 'Events' })).toHaveAttribute('aria-current', 'page')
})

test('images in public/ are served', async ({ page }) => {
  await page.goto('/#/bingo')
  const icon = page.locator('#board .tile img').first()
  await expect(icon).toHaveAttribute('src', /^\/icons\/b\d\d\.png$/)
  await expect.poll(() => icon.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true)
})

test('unknown addresses go to the home page', async ({ page }) => {
  await page.goto('/#/no-such-page')
  await expect(page).toHaveURL(/\/#\/$/)
})

// The pages run on the local copy of the data (src/data/localSeed.json), so these never touch the
// live database. Changes are saved in this test's own browser storage only.
test('Discord page shows the invite, and the admin form checks links', async ({ page }) => {
  await page.goto('/#/discord')
  await expect(page).toHaveTitle('Discord · Dragonkins OSRS')
  await expect(page.locator('#dcText')).toHaveText(/^https:\/\/discord\.gg\//)
  await page.locator('#dcIn').fill('not a link')
  await page.locator('#dcAdmin').evaluate((form) => form.requestSubmit())
  await expect(page.locator('#dcMsg')).toContainText("doesn't look like a Discord invite")
  await page.locator('#dcIn').fill('https://discord.gg/testcode')
  await page.locator('#dcAdmin').evaluate((form) => form.requestSubmit())
  await expect(page.locator('#dcText')).toHaveText('https://discord.gg/testcode')
})

test('Support page links its boost button to the Discord invite', async ({ page }) => {
  await page.goto('/#/support')
  await expect(page).toHaveTitle('Support the clan · Dragonkins OSRS')
  await expect(page.getByRole('link', { name: 'Support' })).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('#boostBtn')).toHaveAttribute('href', /^https:\/\/discord\.gg\//)
})

test('Home page shows the live bingo standings, staff and clan photos', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#homeBingo')).toBeVisible()
  await expect(page.locator('#top3 li')).not.toHaveCount(0)
  await expect(page.locator('#staffGrid .role')).toHaveCount(4)
  const photo = () => page.locator('#memV img.on').getAttribute('data-mi')
  const first = await photo()
  await page.locator('#memNext').click()
  await expect.poll(photo).not.toBe(first)
  await page.locator('#toJoin').click()
  await expect(page.locator('#join')).toBeInViewport()
})

// Wise Old Man is replaced by empty replies, so these tests don't depend on its data.
async function noWiseOldMan(page) {
  await page.route('https://api.wiseoldman.net/**', (route) =>
    route.fulfill({ json: route.request().url().includes('/competitions') ? [] : {} }),
  )
}

test('Events page: an admin adds an event, makes it live and deletes it', async ({ page }) => {
  await noWiseOldMan(page)
  await page.goto('/#/events')
  await expect(page.locator('#botw')).toContainText('Boss of the week')
  await page.locator('#evAdd').click()
  await page.locator('#evTitle').fill('Smoke test trip')
  await page.locator('#evDate').fill('2099-01-15')
  await page.getByRole('button', { name: 'Save event' }).click()
  const card = page.locator('#evUp li', { hasText: 'Smoke test trip' })
  await card.getByRole('button', { name: 'Go live' }).click()
  const live = page.locator('#evNow li', { hasText: 'Smoke test trip' })
  await expect(live).toContainText('Live now')
  await live.getByRole('button', { name: 'Edit' }).click()
  await page.locator('#evDel').click()
  await expect(page.getByText('Smoke test trip')).toHaveCount(0)
})

test('Calendar page: picking a day shows it, and the year arrows change the year', async ({
  page,
}) => {
  await noWiseOldMan(page)
  await page.goto('/#/calendar')
  const year = Number(await page.locator('#calYr').textContent())
  await page.locator(`.cd[data-cd="${year}-11-30"]`).click()
  await expect(page.locator('#calDay')).toContainText('birthday')
  await page.locator('#calNext').click()
  await expect(page.locator('#calYr')).toHaveText(String(year + 1))
  await page.locator('#calToday').click()
  await expect(page.locator('#calYr')).toHaveText(String(year))
})

// A small made-up Wise Old Man group: two members and no competitions.
async function smallWiseOldMan(page) {
  const memberships = [
    {
      role: 'owner',
      createdAt: '2024-01-02T00:00:00Z',
      player: {
        id: 1,
        displayName: 'Smoke Alpha',
        username: 'smoke alpha',
        type: 'regular',
        exp: 200000000,
        ehp: 900,
        ehb: 300,
      },
    },
    {
      role: 'dragon',
      createdAt: '2025-03-04T00:00:00Z',
      player: {
        id: 2,
        displayName: 'Smoke Beta',
        username: 'smoke beta',
        type: 'ironman',
        exp: 50000000,
        ehp: 400,
        ehb: 100,
      },
    },
  ]
  await page.route('https://api.wiseoldman.net/**', (route) => {
    const url = route.request().url()
    if (/\/groups\/\d+(\?|$)/.test(url)) {
      return route.fulfill({ json: { id: 1, name: 'Smoke clan', memberCount: 2, memberships } })
    }
    if (url.includes('metric=overall&limit=500')) {
      return route.fulfill({
        json: [
          { player: { id: 1 }, data: { level: 2100, experience: 200000000 } },
          { player: { id: 2 }, data: { level: 1800, experience: 50000000 } },
        ],
      })
    }
    return route.fulfill({ json: [] })
  })
}

test('Members page: lists the group, searches, sorts and opens a profile', async ({ page }) => {
  await smallWiseOldMan(page)
  await page.goto('/#/members')
  await expect(page.locator('#mSN')).toHaveText('2')
  await expect(page.locator('#mBody tr')).toHaveCount(2)
  await expect(page.locator('#mBody tr').first()).toContainText('Smoke Alpha')
  await page.getByRole('button', { name: 'Name' }).click()
  await page.getByRole('button', { name: /^Name/ }).click()
  await expect(page.locator('#mBody tr').first()).toContainText('Smoke Beta')
  await page.locator('#mFind').fill('alpha')
  await expect(page.locator('#mBody tr')).toHaveCount(1)
  await page.getByRole('button', { name: 'Smoke Alpha' }).click()
  await expect(page.locator('#mDT')).toHaveText('Smoke Alpha')
  await expect(page.locator('#mDlg')).toContainText('2,100total level')
})

test('Leaderboards page: shows the clan hiscores and the Wise Old Man group', async ({ page }) => {
  await smallWiseOldMan(page)
  await page.goto('/#/leaderboards')
  await expect(page.locator('#womSub')).toContainText('Smoke clan · 2 members')
  const hiscores = page.locator('.lbs')
  await expect(hiscores).toContainText('Clan hiscores')
  await hiscores.getByRole('button', { name: 'Skill of the week' }).click()
  await expect(hiscores.getByRole('button', { name: 'Skill of the week' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

test('Rank tracker: an admin adds a member, logs an event and ranks them up', async ({ page }) => {
  await smallWiseOldMan(page)
  await page.goto('/#/ranks')
  await expect(page.locator('#rkStatus')).toContainText('2 in the group')
  await page.locator('#rkAdd').click()
  await page.locator('#rkN').fill('Smoke Gamma')
  await page.locator('#rkE').fill('4')
  await page.locator('#rkC').selectOption('sergeant')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.locator('#rkFind').fill('smoke gamma')
  const row = page.locator('#rkBody tr')
  await expect(row).toContainText('Sapphire · 1 more event')
  await page.locator('#rkEvent').click()
  await page.locator('#rkEvQ').fill('gamma')
  await page.locator('#rkEvList').getByText('Smoke Gamma').click()
  await page.getByRole('button', { name: 'Add 1 event' }).click()
  await row.getByRole('button', { name: 'Rank up → Sapphire' }).click()
  await expect(page.locator('#rkMsg')).toContainText('Smoke Gamma ranked up to Sapphire')
  await expect(row).toContainText('Ruby · 2 more events')
})

test('Bingo: a team stamps a tile with its drop, and an admin takes it back', async ({ page }) => {
  await page.goto('/#/bingo')
  await expect(page.locator('#status')).toContainText('Local copy')
  await page.locator('#teams .chip').filter({ hasText: 'Team Wizard' }).click()
  await expect(page.locator('#hint')).toContainText('Stamping as Team Wizard')
  const tile = page.locator('#board .tile').first()
  await tile.click()
  const drops = page.locator('#dropSel')
  await drops.selectOption({ index: 1 })
  const drop = await drops.locator('option:checked').textContent()
  await page.getByRole('button', { name: 'Stamp tile' }).click()
  await expect(tile).toHaveClass(/done/)
  await expect(page.locator('#msg')).toHaveText(`Stamped with ${drop}.`)
  await expect(page.locator('#lb li').first()).toContainText('Team Wizard1 tile')
  await expect(page.locator('#feed')).toContainText(drop)
  await tile.click()
  await expect(tile).not.toHaveClass(/done/)
  await expect(page.locator('#feed')).toHaveText('No drops logged yet.')
})

test('Nella Says: an admin adds a player, who unlocks their name and gets a task', async ({
  page,
}) => {
  await page.goto('/#/says')
  await page.locator('#sEditBtn').click()
  await page.getByLabel('Player 1 name').fill('Smoke Player')
  await page.getByLabel('Player 1 password').fill('smoke-pw')
  await page.getByRole('button', { name: 'Save players' }).click()
  await page.locator('#sPlayers .chip').filter({ hasText: 'Smoke Player' }).click()
  await page.locator('#spwIn').fill('smoke-pw')
  await page.locator('#spwForm').getByRole('button', { name: 'Unlock' }).click()
  await expect(page.locator('#sCard')).toContainText("Smoke Player's task")
})

test('Tile Race: a team marks its tile done and rolls the dice', async ({ page }) => {
  await page.goto('/#/race')
  await page.locator('#rTeams .chip').filter({ hasText: 'Team Wizard' }).click()
  await expect(page.locator('#rStatus')).toHaveText('Racing as Team Wizard.')
  await page.locator('#rDone').click()
  const drops = page.locator('#rDropSel')
  if (await drops.isVisible()) await drops.selectOption({ index: 1 })
  await page.locator('#rDoneGo').click()
  await expect(page.locator('#rollOut')).toContainText('You rolled a', { timeout: 5000 })
  await page.locator('#rollOk').click()
  await expect(page.locator('#rMsg')).toContainText(/Rolled \d\. Now on tile \d+\.|Ladder/)
  await expect(page.locator('#rLog li').first()).toContainText('Team Wizard')
})

test('Billionaire: an admin opens the show, and a player takes the hot seat', async ({ page }) => {
  await page.goto('/#/bil')
  await expect(page.locator('#bStage')).toContainText("The game show isn't live right now.")
  await page.locator('#bEditBtn').click()
  await page.getByLabel('Player 1 name').fill('Smoke Player')
  await page.getByLabel('Player 1 password').fill('smoke-pw')
  await page.getByRole('button', { name: 'Save players' }).click()
  await page.locator('#bLiveBtn').click()
  await expect(page.locator('#bLiveBtn')).toHaveText('End the event')
  await page.locator('#bPlayers .chip').filter({ hasText: 'Smoke Player' }).click()
  await page.locator('#bpwIn').fill('smoke-pw')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.locator('#bStage')).toContainText('Ready, Smoke Player?')
  await page.locator('#bStart').click()
  await expect(page.locator('#bStage .bq')).toContainText('Question 1 of 50')
  await expect(page.locator('#bAns button')).toHaveCount(4)
  await page.locator('#bFF').click()
  await expect(page.locator('#bAns button.gone')).toHaveCount(2)
  await expect(page.locator('#bLb')).toContainText('Playing now')
})
