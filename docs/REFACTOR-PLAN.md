# Refactor plan

**Goal:** organise the project and make the code easy for people to read and change, without changing what the site does. New features come after.

**Decision (6 December 2026):** move the site to **React, built with Vite**. The port went page by page, with the old site live the whole time, and the React site replaced it in one switch-over (Step 5, December 2026).

## Where things stand

Before the refactor, the site worked well, but it had grown as a single Claude artifact and still had that shape:

- **One big file.** Before the reorganisation, `index.html` was 380 KB and held 12 pages, 19 `<style>` blocks and one 1,420-line script. Many lines are minified-style one-liners (the longest is 5,600 characters).
- **Short, cryptic names.** `rT`, `RPL`, `RN`, `sp`, `wk`, `sT`, `cfg`, `tsym`… Each feature uses its own prefix (`r` race, `s` Nella Says, `rk` ranks, `m` members, `wom` Wise Old Man).
- **UI built by hand.** Every change rebuilds HTML strings with `innerHTML`. Clicks are wired by element id or through document-wide listeners. `render()` redraws every page whenever any bingo stamp or setting changes.
- **Artifact leftovers.** The `window.claude.use("db")` shim, "Practice mode · open the shared link", "Ask the owner for Contributor access".
- **No safety net.** No tests, no linter, no staging environment. Every push to `main` goes live, and local copies write to the live database.

## Why React + Vite (option B)

| | A: split into plain files (no framework) | B: move to React + Vite |
|---|---|---|
| What it is | Same code, cut into `css/*.css` and `js/*.js` ES modules the browser loads directly | Pages rebuilt as React components; Vite bundles them into static files |
| Tools needed | None, still a plain static site | Node.js 26 LTS (installed) and `npm run dev` / `npm run build`. GitHub Actions builds before deploying |
| Readability gain | Medium: smaller files, but still hand-written `innerHTML` and DOM wiring | High: each page and widget is a component; the UI follows from data, with no manual re-rendering or id lookups |
| Effort | Small to medium, mostly moving code | Large: every page's markup and UI code is rewritten (data and game logic carry over) |
| Risk | Low | Medium: managed by porting page by page next to the live site |
| Future features | Each one still means more DOM code | Easier: reusable components, a huge ecosystem, easy to find help |

**Chosen: B, React + Vite.** The site is mostly interactive, stateful screens (team boards, live scores, admin editors and dialogs), which is what React is good at. The current code already thinks in "data in, HTML out" render functions, so it maps onto components naturally. The extra cost is installing Node.js and having a build step, which GitHub Actions handles.

Option A was the fallback considered and set aside.

Decisions that come with it:

- **JavaScript first, TypeScript optional.** Write plain `.jsx` with JSDoc types on the data shapes. Switch to TypeScript later if the team wants it.
- **Keep hash URLs** (`#bingo`, `#race`) with React Router's `HashRouter`. Existing links keep working, and GitHub Pages needs no special 404 handling.
- **Keep the current look.** Reuse the existing CSS, split per page. No redesign during the port.
- **Keep Supabase and the same stored documents.** Only the code that reads them changes, so the old and new sites can run against the same data at the same time.

## Target layout (after switch-over)

The layout as planned. [ARCHITECTURE.md](ARCHITECTURE.md) has the map of the files as they are now.

```
dragonkins-osrs/
  index.html              tiny Vite entry page (head tags, fonts, <div id="root">)
  package.json  vite.config.js
  public/                 copied to the site as-is
    CNAME  og-image.jpg
    images/               backgrounds and artwork (with helm/ and nella/)
    icons/  skills/  staff/  memories/
  src/
    main.jsx              starts React
    App.jsx               nav, routes, page layout
    config.js             WOM group, admin email domain, clan birthday
    data/
      store.js            the shared document cache both data sources build on
      supabaseStore.js    live data from Supabase, with realtime updates
      localStore.js       offline/test data in localStorage (snapshot in localSeed.json)
      hooks.js            useDoc("board/config"), useCollection("marks")
      schema.js           every cleanX() function: the data model in code
    game/                 rules and fixed lists: bingo, race, says, billionaire, ranks,
                          hiscores, calendar, bosses, clan
    auth/                 adminNames.js; later AdminProvider, useAdmin(), SignInDialog
    lib/                  wom.js, passwords.js, dates.js, random.js, format.js
    components/           Helm, Dialog, TeamPicker, Standings, PlayerIcon, …
    pages/
      home/               HomePage.jsx, Hero.jsx, Staff.jsx, Memories.jsx, LiveEvent.jsx, home.css
      bingo/              BingoPage.jsx, Board.jsx, TileEditor.jsx, DropDialog.jsx,
                          Celebrations.jsx, bingo.css
      race/  says/  billionaire/  calendar/  leaderboards/  members/  ranks/  events/  discord/  support/
  tests/                  Vitest unit tests (scoring, moves, data cleaning), Playwright smoke tests
  docs/
```

## Steps

Until switch-over (step 5), the React app lives in `app/` next to the current site. Step 4 replaces the placeholder for each page in `app/src/App.jsx` with its real component, and sets `ported: true` in `app/src/pages.js`. Each step is one or a few pull requests, and the live site keeps working after each.

### Step 0: Safety net (no Node needed): partly done

1. ☐ Back up the `docs` and `admins` tables. Needs access to the Supabase dashboard.
2. ☑ Offline switch: on `localhost`, or with `?db=local`, the site uses a local test copy of the data instead of Supabase (now `src/data/localSeed.json`, read by `src/data/localStore.js`). `?db=live` forces live data. ☐ Refresh its data snapshot (still 5 December 2026).
3. ☑ `@supabase/supabase-js` pinned to 2.120.0.

### Step 1: Organise the files (no Node needed): done

1. ☑ Images moved into `images/` (with `images/helm/`, `images/nella/` and `images/bil/`), and the Billionaire question bank into `data/`. `icons/`, `skills/`, `staff/` and `memories/` stay as they were, because stored data and code build those paths. `og-image.jpg` stays at the root because its URL is in the Open Graph tags.
2. ☑ Deleted the 5 unused images: `about-bg2.jpg`, `home-art.jpg`, `home-bg3.jpg`, `home-bolt.png`, `lb-bg.jpg` (about 1.9 MB).
3. ☑ Moved the 19 `<style>` blocks into 15 `css/` files, kept in the original order. A check in the browser against the latest `main` confirmed all 1,122 CSS rules are identical and in the same order, every referenced file loads, and the Billionaire page (including its SVG gradients and the question bank) looks and works the same.
4. ☑ Moved `supabase-db.js` and `local-db.js` into `js/`.
5. ☑ Added the Step 1 section to [UPGRADING.md](UPGRADING.md).

The repository root is tidy, and the CSS is already in the files the React pages will import. All CSS is still global. The React port kept it that way on purpose, so the pages use the same ids and classes and look exactly the same; the site-wide rules in `bingo.css` (`.helm`, `header`, `main`, `aside`) still apply everywhere.

### Step 2: Set up React + Vite next to the live site: done

1. ☑ Node.js 26 LTS installed (v26.14.0, npm 11.21.3). `app/package.json` requires Node 26 or newer, and the deploy workflow uses Node 26.
2. ☑ Vite 8 + React 19 + React Router 8 app in `app/`, served at `/next/` (`base: "/next/"`), with exact package versions.
   - **Shared images:** the app has no copies of the images. It refers to the current site's folders at the site root (`/images/…`, `/icons/…`) through `siteAsset()` in `src/lib/siteAssets.js`.
   - **Both sites in one dev server:** `npm run dev` and `npm run preview` also serve the current site at `/`, as GitHub Pages does. So http://localhost:5173/ is the current site (with local data) and http://localhost:5173/next/ is the React app. No other web server is needed.
   - **Old links keep working:** `#bingo` is rewritten to React Router's `#/bingo` on load.
   - **Placeholders:** every page route exists (`src/pages.js`) and shows "not moved yet" with a link to the same page on the current site. The `/next/` pages carry `noindex`, so search engines skip the preview. Remove that at switch-over.
3. ☑ The deploy workflow now checks and builds `app/`, puts the current site at the root and the React build in `next/`, then deploys. Pull requests run the checks without deploying. A failing check blocks the deploy of **both** sites, so keep the checks green.
4. ☑ ESLint, Prettier, Vitest (unit tests in `src/**/*.test.js`) and Playwright (smoke tests in `tests/`) set up. `npm run check` runs them all. Verified locally: lint, formatting, 9 unit tests, the build and 5 end-to-end tests all pass, and a GitHub Pages-style copy of the combined site was checked in the browser. The workflow itself only runs once pushed.
5. ☑ Step 2 section added to [UPGRADING.md](UPGRADING.md).

### Step 3: Move the non-UI code into modules: done

This code doesn't depend on React and carries over almost unchanged. Pull it out of `index.html` into `app/src/` first, and cover it with unit tests:

- the data layer (`supabase-db.js` → `data/store.js` + `useDoc` / `useCollection` hooks), without the `window.claude` shim;
- every `cleanX()` function → `data/schema.js`;
- game rules: bingo scoring and layouts, race moves and ladders, Nella Says dealing and points, Billionaire question picking and money ladder, hiscore tallies, rank eligibility;
- the Wise Old Man client and its 10-minute cache;
- constants: boss names, tiles, tasks, rank ladder, calendar categories.

Give everything clear names as it moves (`rT` → `raceTeamState`, `RPL` → `racePlayers`, `wk` → `weeklyBoards`…).

What was done:

1. ☑ **Data cleaning:** every `cleanX()` is in `src/data/schema.js`, and so is the `board/config` cleaning that was inline in the start-up code.
2. ☑ **Game rules and fixed lists:** in `src/game/` (`bingo`, `race`, `says`, `billionaire`, `ranks`, `hiscores`, `calendar`, `bosses`, `clan`). Functions that read page-wide variables (`cfg`, `marks`, `race`, `says`) now take what they need as arguments. Random ones also take the random-number source, so tests can fix it.
3. ☑ **Wise Old Man:** `src/lib/wom.js` has a client with the 10-minute cache, plus the functions that read competitions.
4. ☑ **Data layer:**
   - `src/data/store.js` is the shared cache;
   - `supabaseStore.js` and `localStore.js` are the two data sources;
   - `hooks.js` has the `useDoc` and `useCollection` hooks.

   There is no `window.claude` shim. The Supabase store is given its client. (The `@supabase/supabase-js` package was added in Step 4, with the user's agreement.)
5. ☑ **Helpers:** `src/lib/passwords.js`, `random.js`, `dates.js`, `format.js`, `src/auth/adminNames.js` and `src/config.js`.
6. ☑ **Tests:** 44 unit tests, plus 104 **parity tests** (`*.parity.test.js`). The parity tests aren't part of the checks (they never block a deploy). Run them with `npm run test:parity`.
   - The parity tests run the current site's script in Node (`src/testing/legacySite.js`) and check that the old and new code give the same results.
   - They use the local data snapshot and thousands of generated documents. Random rules get the same random numbers on both sides.
   - To check the tests themselves, about 50 small deliberate changes were made to the new code, one at a time. The tests caught every one except one change that makes no difference to the result.
7. ☑ Step 3 section added to [UPGRADING.md](UPGRADING.md), with a table of old names → new names.

Nothing in the app uses these modules yet, so the build is unchanged. `index.html` keeps its own copies until switch-over.

### Step 4: Port the pages, simplest first: done

| Order | Page | Rough size today (markup + code) | Notes |
|---|---|---|---|
| 1 ☑ | App shell: nav, routing, admin sign-in | small | Builds the shared layout, dialogs and `useAdmin()` |
| 2 ☑ | Discord, Support | small | Mostly static. A good first page to learn on |
| 3 ☑ | Home | medium | Staff, memories slideshow, live event, Discord chat |
| 4 ☑ | Events, Calendar | medium | Shared event editor and picture upload |
| 5 ☑ | Members, Leaderboards | medium | Wise Old Man data, Boss/Skill of the Week, hiscores |
| 6 ☑ | Rank tracker | large | CSV/XLSX import and export |
| 7 ☑ | Nella Says | large | Nella animation, dealing, traps |
| 8 ☑ | Tile Race | largest | Board layout, piece animation, dice |
| 9 ☑ | Bingo | largest | Board, editors, drop dialog, celebrations |
| 10 ☑ | Who Wants to Be a Billionaire | large | Stage and host animation, question timer, money ladder, the question bank in `data/` |

What was done (every row is ☑):

- **Data source** (`src/data/source.js`): chosen like the current site, so the local copy on localhost and live data elsewhere. The Supabase library is loaded only for live data.
- **Site styles:** the app loads the 15 stylesheets in `css/` at start-up, in the same order as `index.html`, so ported pages use the same class names and look the same. Page-specific CSS stays in `css/` until switch-over.
- **App shell:** the nav (same markup, ids and classes as the current site), page titles, scroll to top on page change, and admin sign-in (`src/auth/`: `AdminProvider`, `useAdmin()`, the sign-in and set-password dialog).
- **Discord and Support pages**, including the admin forms for the invite link and the chat channel.
- **Home page:** hero with the Wise Old Man member count, live event cards (bingo, Tile Race, Nella Says, Billionaire, other live events), Discord chat, staff team with its editor, and the clan memories slideshow with its photo manager. Shared pieces made for it: `components/EventCard.jsx` (also used by the Events page), `TeamHelm.jsx` (team icons), `Modal.jsx` (dialogs), `lib/pictures.js` (shrinking photos) and `lib/useWomGroup.js` (since replaced by `src/wom/`).
- **Events and Calendar pages:** the feature cards with their Start/Stop buttons, Boss and Skill of the Week cards (Wise Old Man competitions and live gains, the week editor and "Finish week"), the event lists with their admin buttons, the event editor (shared by both pages, `components/EventEditor.jsx`), and the year calendar with its day panel. Wise Old Man data for both pages comes from `useWom()` (see below).
- **Members and Leaderboards pages:** the member table with stats, activity bar, filters, sorting, search and profiles; the clan hiscores, finished-weeks archive and "Live from Wise Old Man" section with its admin settings. All Wise Old Man data now comes from one place, `src/wom/` (`useWom()`), which also imports finished competitions into the hiscores. It replaces `lib/useWomGroup.js` and `lib/useClanWom.js`.
- **Rank tracker:** the member table and its actions, the add/edit and "Log an event" dialogs, the rank guide, Sync from Wise Old Man, and Excel/CSV export and import. The rules without a screen are in `src/game/rankTracker.js`; the Excel library is still loaded from the same address only when needed (`src/lib/spreadsheet.js`).
- **Nella Says:** player chips and passwords, Nella typing out each task, Done it / Nella didn't say with the Correct/Wrong panel, scores, recent calls, and the admin tools (players, the task list, dealing, undo, new task, stop and reset). Shared pieces made for it: `components/SymbolPicker.jsx` (team icons) and `SvgSprites.jsx`.
- **Tile Race:** the board with its snakes and ladders, pieces that fly from tile to tile (`pages/race/drawing.js`), the dice, the drop dialog, standings and race log, and the admin tools (tile editor, players, moving a team, randomise, reset). Password dialogs for every game share `components/UnlockDialog.jsx`.
- **Bingo:** the 5×5 board and the 64-tile editor, team chips and passwords, stamping with the drop dialog, the stamp, line and BINGO / BLACKOUT celebrations, the leaderboard and recent drops, and the admin tools (tile editor with icons, teams and event name, randomise, start/stop, reset marks).
- **Who Wants to Be a Billionaire:** the stage drawing with the Wise Old Man, the curtains, the question timer, 50:50 and +5 seconds, the free life, the money ladder, players and passwords, the leaderboard with Reset, and the admin tools (go live, players, seconds per question).
- Checked in the browser against the current site at 1280 px and 375 px wide: no differences in position, size, colour or font for any element of the nav or the ported pages, or of their dialogs. The Home page was also checked with every live card, a live event, a chat channel and uploaded photos added to the local copy.

Each page was compared with the live version: same look, same behaviour, same stored data. Every deliberate difference is a row in [Changes in behaviour](UPGRADING.md#changes-in-behaviour).

### Step 5: Switch over: done (not yet deployed)

The switch-over happened all at once: no page went live in React on its own. What changed and where everything lives now is in [UPGRADING.md](UPGRADING.md#step-5-switch-over-december-2026). It goes live with the next push to `main`.

1. ☑ Ran the parity tests and compared every page with the live site, to pick up changes made to `index.html` during the port. Then built the React app to the site root instead of `/next/`.
2. ☑ Deleted the old `index.html` and `supabase-db.js` (they stay in git history).
3. ☑ Moved the local data snapshot (`SEED` in `local-db.js`) to `src/data/localSeed.json`, then deleted `local-db.js`.
4. ☑ Deleted the parity tests and `src/testing/legacySite.js`, which needed the old `index.html`.
5. ☑ Updated the docs: ARCHITECTURE, OPERATIONS and README describe the React app.
6. ☑ Added a Step 5 section to [UPGRADING.md](UPGRADING.md): what was removed and where everything lives now.

### Step 6: Optional improvements

- Load data per page instead of reading the whole `docs` table on every visit.
- Move memories stored as inline base64 images into the `uploads` bucket.
- Move rules enforced only in the browser (removing stamps, team passwords, "event ended") into Supabase access rules or database functions.

## Instructions for other developers

[UPGRADING.md](UPGRADING.md) tells other developers, and AI agents working on the project, what has changed and how to carry on. Whenever a step changes where files live or how the site is run, add a short section to it in the same change, with:

- **What happened:** what changed, and old path → new path for anything moved.
- **How to proceed:** what to do after pulling, and where to make each kind of change from now on.

## Known issues found during the review

| # | Issue | Fixed in |
|---|---|---|
| 1 | Supabase schema and access rules are not in the repo | Waiting for the project owner. Until then, [SUPABASE-SCHEMA.md](SUPABASE-SCHEMA.md#until-then-what-the-site-expects) lists what the site expects. The refactor doesn't depend on it, as long as no new tables, functions or document paths are added |
| 2 | Several rules are enforced only in the browser | Step 6 |
| 3 | A local copy writes to the live database | Step 0 (done) |
| 4 | The whole `docs` table is loaded on every visit and whenever the tab regains focus | Step 6 |
| 5 | `render()` redraws every page on any change | Step 4 (React only updates what changed) |
| 6 | Memories may be stored as inline base64 images up to ~900 KB each | Step 6 |
| 7 | `@supabase/supabase-js@2` was unpinned | Step 0 (done; then `package.json`) |
| 8 | 5 unused images (about 1.9 MB) | Step 1 (done) |
| 9 | `local-db.js` wasn't loaded, and its snapshot is out of date | Step 0 (loaded on localhost). The snapshot is now `src/data/localSeed.json` (Step 5) and is still from 5 December 2026; refresh it when needed |
| 10 | 40+ images in the repository root | Step 1 (done) |
| 11 | 4 unused Billionaire host images (now `public/images/bil/bil-h-*.png`, about 790 KB) from an earlier version of the host | Moved, not deleted. Delete once nobody needs them |
| 12 | Event categories and ranks are checked by looking them up in a plain object, so a stored value like `"constructor"` is accepted | Left as it is, so the old and new code agreed. Can be fixed now that there is only one version |
| 13 | On the live site, the Home page's Discord chat never shows: visitors don't see the section, and admins see "This copy of the page can't show other websites inside it". This is a leftover from the Claude artifact (`blocked` in `renderChat()`). The React Home page copies it | Step 6, if the clan wants the chat |
| 14 | On the live site, when an admin opens the site, `womLoad()` can import finished competitions before the `docs` table has loaded. It then saves `board/history` with only the new weeks, and the older saved weeks are lost. Seen on the local copy (16 weeks became 8); on live it happens when the admin check finishes before the data loads | Fixed in the React app (`wom/hiscores.js` waits for the data). Gone with the old site in Step 5 |
| 15 | On the live site, when an admin opens the Rank tracker, `rkSync()` can run once Wise Old Man has loaded but before `board/ranks` has. It then saves the whole Wise Old Man group as a new tracker, and saved events, ranks, tags and notes are lost | Fixed in the React app (it waits for the data). Gone with the old site in Step 5 |
| 16 | On the live site, the Billionaire page forgets which player was picked when the page is reloaded (`renderBil()` runs before the players have loaded and resets `bilMe`). So the check that ends a run left "playing" by a closed page never runs after a reload | Fixed in the React app (it remembers the player, as `bilMe` in `localStorage` intended). Gone with the old site in Step 5 |
| 17 | When the access rules block a delete, Supabase returns no error and deletes nothing, so the old site showed the item as deleted until the next reload | Fixed after the switch-over: `remove()` in `src/data/supabaseStore.js` checks whether the row is still there, puts it back and reports the refusal |
| 18 | The Rank tracker loads SheetJS 0.18.5 from cdnjs without an integrity check, and that version has known security issues when reading crafted files (CVE-2023-30533, CVE-2024-22363). Only admins import spreadsheets, so the risk is low | Not fixed yet. Add an `integrity` hash, or move to a current SheetJS release (`src/lib/spreadsheet.js`) |

## Ground rules

- Behaviour and look stay the same unless a change says otherwise. Record deliberate differences from the old site in [UPGRADING.md](UPGRADING.md#changes-in-behaviour).
- Never change the shape of stored documents without a migration note in [DATA-MODEL.md](DATA-MODEL.md). Old documents already in the database must still be read correctly.
- Develop against local data, never live.
