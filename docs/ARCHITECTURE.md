# Architecture

How the Dragonkins site works, so you can find your way around.

## The short version

- **A React app built with Vite.** `index.html` is a small entry page; `src/main.jsx` starts React. `npm run build` writes the site to `dist/`, which GitHub Pages serves at dragonkinsosrs.com.
- **One page per route.** React Router's `HashRouter` gives addresses like `/#/bingo`. Old links such as `/#bingo` are rewritten on load (`lib/legacyHash.js`). GitHub Pages needs no special 404 handling.
- **Data from one Supabase table.** Every shared document (`board/config`, `marks/2-17`…) is a row in the `docs` table. The app loads them all, keeps them up to date with Supabase Realtime, and passes every document through a cleaning function before a page uses it. On localhost it uses a local copy in the browser instead.
- **Global CSS from the old site.** The 15 stylesheets in `public/css/` are linked in a fixed order at start-up, and pages use the same ids and classes the old site's markup had.

## Start-up

`src/main.jsx`:

1. Opens the data source (`data/source.js`) and links the stylesheets (`lib/siteStyles.js`) at the same time. The data source goes first because Supabase must read any sign-in link in the address before the router changes it.
2. Rewrites an old-style `#bingo` address to `#/bingo`.
3. Renders: `StoreContext` → `AdminProvider` (sign-in state) → `WomProvider` (Wise Old Man data) → `HashRouter` → `App` (nav, one `<Route>` per page in `pages.js`, the sign-in dialog, the SVG icons).

## Map of the files

```
index.html              entry page: SEO and Open Graph tags, fonts, <div id="root">
vite.config.js          Vite and Vitest settings (base "/", ports 5173 and 4173)
playwright.config.js    end-to-end tests, run against the production build
eslint.config.js  .prettierrc.json  .prettierignore
supabase/               SQL to run in the Supabase SQL editor (the database's game functions)
public/                 copied to the site as it is
  CNAME  .nojekyll  og-image.jpg
  css/                  the site's styles, one file per page (loaded in this order):
    base.css              colours, page background, fonts
    site.css              top navigation, shared card effects, home page hero
    home.css  billionaire.css  calendar.css  leaderboards.css  discord.css  support.css
    events.css  race.css  members.css  ranks.css  says.css
    bingo.css             bingo page, plus site-wide rules: team helms (.helm), bare header/main/aside
    dialogs.css           every pop-up dialog and form control
  images/               backgrounds and artwork; images/helm/, images/nella/ and images/bil/
  icons/ skills/ staff/ memories/   boss icons, skill icons, staff portraits, slideshow photos
src/
  main.jsx              start-up (above)
  App.jsx               nav, page titles, one <Route> per page
  pages.js              every page: id, tab title, nav label, nav section
  config.js             settings fixed in code: WOM group, Discord chat, admin email domain, clan birthday
  components/           shared pieces: SiteNav, Modal (every dialog), TeamHelm, EventCard, EventEditor,
                        RankBadge, SvgSprites (lock and tick icons), SymbolPicker (team icons),
                        UnlockDialog + unlockLooks.js (team and player passwords), BingoLiveDialog
  pages/                one folder per page: home/, events/, calendar/, members/, leaderboards/,
                        ranks/, says/, race/, bingo/, bil/, discord/, support/
                        (race/drawing.js, bingo/celebrate.js and the Billionaire curtains and timer
                        in bil/useBilGame.js draw animations without React; bil/scene.js holds the
                        Billionaire stage drawing as markup)
  auth/                 AdminProvider (sign-in state), useAdmin(), SignInDialog, adminNames
  wom/                  Wise Old Man data for the whole app: the shared client, WomProvider and useWom()
                        (group, gains, competitions, calendar entries, reloaded every 10 minutes),
                        hiscores.js (saving and importing the clan hiscores), useWomMembers.js
  data/
    source.js           chooses the local copy or live data, and creates the Supabase client
    schema.js           every cleaning function: the data model in code
    store.js            the document cache both data sources share
    supabaseStore.js    live data: loads the docs table, realtime updates, writes, picture uploads
    localStore.js       local test data in localStorage
    localGames.js       the local copy's stand-in for the database's game functions (supabase/)
    localSeed.json      the snapshot the local copy starts from (5 December 2026)
    hooks.js            useDoc(path, clean), useCollection(name, clean), useStore(), useStoreStatus()
                        and useDataSource() (SourceContext: { kind, client }, for picture uploads
                        and the local-or-live checks)
    save.js             saveDoc(store, path, data): false instead of an error when a save is refused
  game/                 rules and fixed lists, no React: bingo, race, says, billionaire, ranks,
                        rankTracker, hiscores, calendar, bosses, clan
  lib/
    wom.js              Wise Old Man client (10-minute cache) and competition helpers
    passwords.js        team and player password hashes
    random.js  dates.js  format.js
    siteStyles.js       links the stylesheets in public/css/ in order
    siteAssets.js       siteAsset('images/x.jpg') → '/images/x.jpg'
    discord.js          invite and chat-channel link checks
    clanSymbols.js      team icons (clan symbols) and whether the Wiki pictures load
    bigCelebration.js   the full-screen BINGO / BLACKOUT / BILLION celebration
    pictures.js         shrinking photos before upload
    spreadsheet.js      Excel export and import for the Rank tracker (SheetJS, loaded only when used)
    legacyHash.js       '#bingo' → '/bingo'
  **/*.test.js          unit tests (Vitest)
tests/                  end-to-end smoke tests (Playwright)
docs/                   this documentation
```

## The data layer

A store has `get(path)`, `list(collection)`, `subscribe()`, `status` (`loading`, `ready` or `error`), `set()`, `update()`, `remove()` and `rpc(name, args)`, which runs a game function in the database (on the local copy, its stand-in in `localGames.js`). A refused `rpc()` throws `{ code: 'game', reason, message }`, with `message` written for the player. Pages read through `useDoc('board/config', cleanBoardConfig)` and `useCollection('marks', cleanMarks)`, and write with `store.set()` or `saveDoc()`.

| Piece | How it works |
|---|---|
| Storage | Table `docs(path text primary key, data jsonb, updated_at)`. A path like `board/config` is one document. `marks/3-17` is document `3-17` in collection `marks` |
| Reading | On load, `supabaseStore.js` reads **every** row into a cache (1,000 rows per request), then serves all reads from it |
| Live updates | A Supabase Realtime channel (`postgres_changes` on `docs`) updates the cache. It reloads everything when the tab becomes visible again or the channel reconnects |
| Writing | Optimistic: the cache changes first, then the row is upserted, and the change is undone if Supabase refuses (a row-level security failure). A refused write throws `{ code: 'permission_denied' }` |
| `update()` | Deep-merges into the existing document, then writes the whole document |
| Admins | Signed in **and** the `is_admin()` database function returns `true` (`auth/AdminProvider.jsx`) |
| Uploads | Pictures go to the public storage bucket `uploads` (`uploadPicture`, `uploadUrl`) |

`localStore.js` offers the same interface, backed by `localStorage` (key `dragonkins-local-db-v2`) and starting from `localSeed.json`. Every visitor counts as an admin there. The snapshot is loaded only for the local copy, and the Supabase library only for live data.

## Build output

`npm run build` writes three scripts to `dist/assets/`: the main bundle (React, React Router and every page, about 520 kB, 165 kB gzipped), the Supabase library (about 220 kB, loaded only for live data) and the local test data (loaded only on the local copy). Vite warns that the main bundle is over 500 kB. That is expected and harmless at this size; splitting pages into separate files would be an optional improvement, not a fix.

## Patterns you'll see everywhere

- **Cleaning functions** (`data/schema.js`): every document from the database goes through one. They check types, clamp lengths and fill defaults, so a bad or old document can't break a page. They're the best record of what each document looks like; [DATA-MODEL.md](DATA-MODEL.md) describes the shapes.
- **Game rules are pure functions** (`game/`). Anything random takes its random-number source as an argument, so tests can fix it.
- **Dialogs** use `components/Modal.jsx`, a `<dialog>` opened with `showModal()` while its `open` prop is true.
- **Animations without React:** the race pieces, bingo celebrations and Billionaire curtains change the page directly, like the old site did, because they measure tiles and run on timers.
- **Admin checks** (`useAdmin()`) only hide controls. The real protection must come from Supabase row-level security (see [DATA-MODEL.md](DATA-MODEL.md#who-can-write-what)).
- **Soft passwords:** teams and players can have a password. It is hashed (SHA-256 with a prefix such as `dragonkins-bingo:`) and stored in the public config, and the browser remembers it in `localStorage`. This stops mistakes, not cheating.
- **`localStorage` keys** for each visitor: `bingoTeam`, `bingoUnlock<N>`, `raceMe`, `raceUnlock<N>`, `saysMe`, `saysUnlock<N>`, `bilMe`, `bilUnlock<N>`. `sessionStorage` caches Wise Old Man replies for 10 minutes.

**All CSS is global.** Every stylesheet loads on every page, and the order matters (later rules win). Some page files contain rules used elsewhere, as noted above. Image paths inside CSS files are `../images/…`; in code, use `siteAsset('images/…')`.

## Outside services

| Service | Used for | Where |
|---|---|---|
| Supabase (`cdkcuiuodhhhmlidyamj`) | Database, realtime, admin auth, picture storage | `src/data/supabaseStore.js`, `src/data/source.js` |
| Google Fonts | Pixelify Sans, Chakra Petch, Rubik | `index.html` |
| Wise Old Man API v2 | Group members, hiscores, competitions, gains | `src/lib/wom.js`, `src/wom/` |
| OSRS Wiki | Clan symbol images, account-type and rank icons | `game/clan.js`, `game/ranks.js`, `lib/clanSymbols.js` |
| cdnjs (SheetJS 0.18.5) | XLSX import and export in the rank tracker, loaded on demand | `src/lib/spreadsheet.js` |
| WidgetBot | Embedded Discord chat on the home page (hidden unless a channel is set) | `src/pages/home/HomePage.jsx` |
| GitHub Pages | Hosting | `.github/workflows/pages.yml` |
| npm registry | Packages, installed at build time (`@supabase/supabase-js` is bundled into the site) | `package.json` |

## Known issues

Open problems and ideas, none of them urgent:

- **Rules enforced only in the browser.** Bingo stamps, Tile Race moves, Nella Says scores, team and player passwords, and "event ended" locks are checked by the page, not by the database. Anyone using the public key directly can get round them. Who Wants to Be a Billionaire is run by database functions instead (`supabase/billionaire.sql`); the other games are to follow the same way.
- **The Billionaire answers are in this repository's history.** They were in `public/data/bil-bank.json` until December 2026, so anyone can still find them on GitHub. Replacing or rewording the questions in `game.bil_bank` is the only full fix.
- **Team and player passwords are honour-system locks.** Their SHA-256 hashes are in public data, and the page unlocks a team by storing that same hash, so they stop mistakes, not cheating. Players shouldn't reuse real passwords.
- **The whole `docs` table is loaded on every visit,** and again whenever the tab regains focus. Loading per page would scale better.
- **Memories can be stored as inline base64 images** of up to about 900 KB each in `board/memories`. Moving them into the `uploads` bucket would shrink every page load.
- **Nothing backs up the data automatically** (see [OPERATIONS.md](OPERATIONS.md#backups)).
- **The Home page Discord chat never shows.** `blocked` in `pages/home/HomePage.jsx` (a leftover from the Claude artifact the site started as) hides it from visitors and shows admins a note instead. Remove it if the clan wants the chat.
- **Event categories and ranks are looked up in plain objects,** so a stored value such as `"constructor"` is accepted as valid.
- **SheetJS 0.18.5** is loaded from cdnjs for the Rank tracker without an `integrity` hash, and that version has known issues when reading crafted files (CVE-2023-30533, CVE-2024-22363). Only admins import spreadsheets. Add the hash or move to a current release (`lib/spreadsheet.js`).
- **The local test data** (`data/localSeed.json`) is a snapshot from 5 December 2026. Refresh it when it gets too far from the live data.
- **Four unused Billionaire host images** (`public/images/bil/bil-h-*.png`, about 790 KB) from an earlier version of the host. Delete them once nobody wants them.
