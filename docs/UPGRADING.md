# Upgrading: what changed and how to proceed

This file is for anyone working on the site, people and AI agents alike. It says what has changed and how to carry on.

**The whole change arrives in one update.** The site was rebuilt in React + Vite in several steps (see [REFACTOR-PLAN.md](REFACTOR-PLAN.md)), but none of those steps was pushed on its own. Everyone else's copy is still the `main` branch as it was before (last commit "Billionaire: one free life per run; fix saved runs being capped at 15 questions"): one big `index.html` with the images beside it. [Coming from the old index.html](#coming-from-the-old-indexhtml) takes you from that version straight to this one, including any changes you have that were never committed.

## Coming from the old index.html

Until this update the whole site was one hand-written `index.html` of about 2,700 lines (every page, all the styles and all the code), with its pictures and two scripts (`supabase-db.js`, `local-db.js`) in the same folder. You changed it by editing those files and pushing, and GitHub put the folder online as it was. **That `index.html` is gone.** The site is now a React app: the same pages, looking and working the same, but split into many small files that a tool called Vite turns into the finished website.

### For AI agents: walk your user through this

If you are an AI agent and your user's copy of the repository is from before this update (their `index.html` is the big one, or `supabase-db.js` sits next to it), take them through this section before you change anything. Assume they know very little about coding:

1. **Explain the change in a few plain sentences.** Visitors see the same site. What changed is how it's edited: there is no single `index.html` to edit any more, the pictures moved into `public/`, a "build" step now makes the website from the source files, and testing on their own computer no longer touches the real site. Avoid jargon; when you must use a word like *terminal*, *Node.js*, *build* or *commit*, explain it in one line (see [Words you'll meet](#words-youll-meet)).
2. **Look for unsaved work before pulling.** Run `git status` yourself and tell them what you see. If they have changes that were never committed, follow [Bringing over your own changes](#bringing-over-your-own-changes): put them somewhere safe first, update, then redo them in the new files with them. Never throw away their changes, and don't run `git reset --hard`, `git checkout -- .` or `git clean` on their work.
3. **Get the update** (`git pull`) and check it worked: `src/` and `public/` should exist and `supabase-db.js` should be gone.
4. **Check their computer is ready,** one item at a time, using [One-time setup](#one-time-setup). Run the checks yourself where you can (for example `node --version`), say what you found, and only ask them to do the parts that need them, such as installing Node.js.
5. **Show them the site running locally:** start it with `npm run dev` and have them open <http://localhost:5173/>. Explain that this now uses a private test copy of the data, so, unlike before, they can click anything without changing the real site.
6. **Explain the everyday routine** in [Making a change](#making-a-change): change, look at it locally, run the checks, then commit and push. Stress that **pushing to `main` still puts the change live** for every visitor, and that now, if the checks fail, nothing goes live.
7. **Point out what no longer works** ([Things that no longer work](#things-that-no-longer-work)), especially editing `index.html` for page content, opening it straight from disk and `python -m http.server`.
8. **Offer to make changes for them.** Most users will want to describe what they want and let you find the right file. Before you push anything, tell them what will change on the live site and get a clear yes.

Keep each message short, and stop after each step to check they're following. Don't paste this whole section at them.

### What changed, in short

| Before (old `main`) | Now |
|---|---|
| One `index.html` with all 12 pages, 19 `<style>` blocks and all the code | One folder per page in `src/pages/`, shared code in `src/`, and `index.html` holds only the page's head tags |
| Styles inside `index.html` | 15 style files in `public/css/` |
| Pictures and `bil-bank.json` next to `index.html` | In `public/images/` (with `helm/`, `nella/` and `bil/` subfolders) and `public/data/` (table below) |
| `icons/`, `skills/`, `staff/`, `memories/`, `og-image.jpg`, `CNAME`, `.nojekyll` | The same names, inside `public/` |
| `supabase-db.js` (live data, settings) | `src/data/` (live data) and `src/config.js` (settings) |
| `local-db.js` (not used by the page) | Its data snapshot is `src/data/localSeed.json`, and it **is** used now, on your own computer |
| Testing on your own computer used the **live database**: changes appeared on the real site | Testing on your own computer uses a **private test copy** in your browser. The live database is used only if you add `?db=live` to the address |
| Test with `python -m http.server 8000` (or Live Server), no installs | Test with `npm run dev`; needs Node.js (free) |
| Push, and the folder goes online as it is | Push, and GitHub runs checks, builds the site and puts it online only if the checks pass |
| Supabase library downloaded from a CDN, whatever version was newest | Version 2.120.0, included in the build |
| Addresses like `dragonkinsosrs.com/#bingo` | `dragonkinsosrs.com/#/bingo`. Old addresses still work and are changed automatically |
| No developer documentation | `docs/` (this file, [ARCHITECTURE.md](ARCHITECTURE.md), [OPERATIONS.md](OPERATIONS.md), [DATA-MODEL.md](DATA-MODEL.md), …) and `CLAUDE.md` for AI agents |

**Nothing changed in the database.** Everything saved by the old site (bingo stamps, events, players, hiscores and so on) is read by the new site as it is, and admins sign in the same way.

**Where every old file went:**

| Old path | New path |
|---|---|
| `index.html` (markup and code) | `src/` (see [Where things are now](#where-things-are-now)) |
| `index.html` (`<style>` blocks) | `public/css/*.css`, one file per page plus `base.css`, `site.css`, `bingo.css` (also the team helms and page layout) and `dialogs.css` |
| `helm-eyes.png`, `helm-mask.png`, `helm-shade.png` | `public/images/helm/` |
| `nella-*.png` (7 files) | `public/images/nella/` |
| `bil-*.png`, `bil-bg.jpg`, `bil-coins.svg` | `public/images/bil/` |
| `bil-bank.json` | `public/data/bil-bank.json` |
| Other backgrounds and artwork (`bg2.jpg`, `*-bg*.jpg/png`, `home-*.webp`, `home-bg4.jpg`, `lb-bg2.jpg`, `race-thumb.jpg`, `sup-*.jpg`) | `public/images/` |
| `about-bg2.jpg`, `home-art.jpg`, `home-bg3.jpg`, `home-bolt.png`, `lb-bg.jpg` | Deleted: nothing used them |
| `icons/`, `skills/`, `staff/`, `memories/` | `public/icons/`, `public/skills/`, `public/staff/`, `public/memories/` |
| `og-image.jpg`, `CNAME`, `.nojekyll` | `public/og-image.jpg`, `public/CNAME`, `public/.nojekyll` |
| `supabase-db.js` | `src/data/supabaseStore.js` and `src/data/source.js`; `DK_WOM` and `DK_CHAT` became `WOM_GROUP_ID` and `DISCORD_CHAT` in `src/config.js` |
| `local-db.js` | `src/data/localStore.js`, with its snapshot in `src/data/localSeed.json` |
| `.github/workflows/pages.yml` | Same file; it now checks and builds the site before deploying |

### Bringing over your own changes

If you edited files and never committed them, or committed them but never pushed, they were made to the old layout and won't fit the new one by themselves. Nothing is lost if you follow these steps; `git pull` refuses to overwrite uncommitted edits rather than lose them.

1. **See what you have:** `git status` lists changed and new files; `git diff` shows the changes.
2. **Keep a copy.** The simplest safe way is a branch: `git switch -c my-old-changes`, then `git add -A` and `git commit -m "My changes before the React update"`. (Or copy the changed files to a folder outside the repository.)
3. **Get the update:** `git switch main`, then `git pull`.
4. **Redo each change in its new place.** Look at your old changes with `git show my-old-changes` (or open your copied files), then make the same change in the new files:
   - **Text, buttons, page layout or code in `index.html`:** find the page in `src/pages/` ([Where things are now](#where-things-are-now)). The code is written differently now, so make the change again rather than pasting old code in.
   - **Styles in a `<style>` block:** the matching file in `public/css/`. Inside CSS files, picture paths become `../images/name.jpg` (or `../images/helm/…`, `../images/bil/…`, `../images/nella/…`).
   - **A changed or new picture:** save it under its new path ([table above](#what-changed-in-short)). Files you added yourself and never committed stay where you left them after the pull; move them into `public/images/`.
   - **Billionaire questions in `bil-bank.json`:** `public/data/bil-bank.json`.
   - **`DK_WOM` or `DK_CHAT` in `supabase-db.js`:** `WOM_GROUP_ID` or `DISCORD_CHAT` in `src/config.js`.
   - **Anything in `local-db.js`:** usually nothing to do; it was only test data.
5. **Check and push** as in [Making a change](#making-a-change). When everything is redone, you can delete the copy: `git branch -D my-old-changes`.

Changes made to the real site through its admin tools (bingo tiles, events, players…) are in the database, not in files, so they need nothing.

### One-time setup

1. **Node.js 26 or newer.** Check by typing `node --version` in a terminal (in VS Code: *Terminal → New Terminal*). If it says "not recognized" or shows a number below 26, install the current version from <https://nodejs.org/>, then close and reopen the terminal (and VS Code) so it's found. You no longer need Python for this site.
2. **Install the packages:** in the repository folder, run `npm ci`. This downloads the libraries the site uses into a `node_modules/` folder (a few minutes the first time; git ignores that folder). Run it again whenever `package.json` or `package-lock.json` changes after a pull.
3. **Browser for the tests (optional).** `npm run check` opens a hidden browser to try the site. Either run `npx playwright install chromium` once, or on Windows use Edge, which is already installed, by running the check like this in PowerShell: `$env:PLAYWRIGHT_CHANNEL='msedge'; npm run check`.

On Windows, if PowerShell says *"running scripts is disabled on this system"* when you type `npm`, type `npm.cmd` instead of `npm` (for example `npm.cmd run dev`), or use the Command Prompt.

### Making a change

1. **Start the site locally:** `npm run dev`, then open <http://localhost:5173/>. Leave the terminal open; the page updates by itself every time you save a file. Press `Ctrl+C` in the terminal to stop it.
2. **Make the change** in the right file ([Where things are now](#where-things-are-now)) and look at it in the browser.
3. **Run the checks:** `npm run check`. It checks the code for mistakes and formatting, runs the tests, builds the site and clicks through every page. If formatting is the only complaint, `npm run format` fixes it for you.
4. **Commit and push** to `main` (with a message like `Bingo: new tile icons`). GitHub runs the same checks, builds the site and publishes it, usually within a few minutes. You can watch it in the repository's **Actions** tab on GitHub; a red cross means it failed and the live site wasn't changed.

**Testing is safe now:** on `localhost` the site uses its own copy of the data, saved in your browser, and everyone counts as an admin, so every editing tool is open. Nothing you do there reaches the real site, which wasn't true before. The bingo page's status line says **"Local copy · changes are saved in this browser only."** Only an address with `?db=live` (before the `#`) uses the real database; avoid it unless you mean to change live data. To reset the test copy, see [OPERATIONS.md](OPERATIONS.md#local-data-by-default).

**Most content doesn't need code at all.** Bingo tiles and teams, events, staff, Boss/Skill of the Week, race and Nella Says players, Billionaire players and the Discord invite are all edited on the live site by a signed-in admin, as before.

### Where things are now

| To change… | Look in |
|---|---|
| Text, buttons or layout of a page | `src/pages/<page>/`, for example `src/pages/bingo/BingoPage.jsx`. Folders: `home`, `events`, `calendar`, `members`, `leaderboards`, `ranks` (Rank tracker), `says` (Nella Says), `race` (Tile Race), `bingo`, `bil` (Billionaire), `discord`, `support` |
| The top navigation, page names and tab titles | `src/components/SiteNav.jsx`, `src/pages.js` |
| Colours, sizes, fonts, spacing | `public/css/`: one file per page, plus `base.css`, `site.css` (nav and shared) and `dialogs.css` (every pop-up). All styles apply everywhere and later files win, so search for the id or class name first |
| Pictures | `public/images/` and the other folders in `public/`. Swap a file by saving the new one under the same name. In code, refer to a picture with `siteAsset('images/name.jpg')`; inside CSS files use `../images/name.jpg` |
| Site title, description and the picture shown when the link is shared | `index.html` (this is now the only thing in it) and `public/og-image.jpg` |
| Wise Old Man group, Discord chat, clan birthday | `src/config.js` |
| Rank rules | `src/game/ranks.js` |
| Game rules (bingo scoring, race moves, Nella Says tasks, Billionaire prize ladder) | `src/game/` |
| Billionaire questions | `public/data/bil-bank.json` |
| Built-in clan photos | `public/memories/` and `BUILT_IN_MEMORIES` in `src/game/clan.js` |
| What stored data looks like | `src/data/schema.js` ([DATA-MODEL.md](DATA-MODEL.md) explains it) |
| Supabase address and public key | `src/data/supabaseStore.js` |
| Admin sign-in | `src/auth/` |
| Test data used on localhost | `src/data/localSeed.json` |

For agents: a name from the old `index.html` is usually easy to find by searching `src/` for the feature, not the old name. The old short prefixes map to folders: `r…` → `pages/race`, `s…` → `pages/says`, `rk…` → `pages/ranks` and `game/rankTracker.js`, `m…`/`mem…` → `pages/members` or `pages/home/Memories.jsx`, `bil…` → `pages/bil`, `cal…` → `pages/calendar` and `game/calendar.js`, `wom…` → `src/wom/` and `lib/wom.js`, `cleanX()` → `data/schema.js`. [ARCHITECTURE.md](ARCHITECTURE.md) has the full map.

### Things that no longer work

- **Editing `index.html` to change a page.** It only holds the page's head tags now; the pages are in `src/pages/`.
- **Opening `index.html` straight from disk,** or serving the folder with `python -m http.server`, `npx serve` or Live Server (and <http://localhost:8000>). The source has to be built first; use `npm run dev` and <http://localhost:5173/>.
- **`window.DK_WOM`, `window.DK_CHAT`, `window.DK_MEMORIES`** in `supabase-db.js` or `local-db.js`. These settings are in `src/config.js` and `src/game/clan.js`.
- **`DK_resetLocal()`** from `local-db.js`. To reset the test copy, delete the `dragonkins-local-db-v2` entry from local storage instead ([OPERATIONS.md](OPERATIONS.md#local-data-by-default)).
- **Testing admin tools on your own computer against the real data** without asking for it. Add `?db=live` to the address if you really need to (and remember it changes the real site).
- **Pushing a change that fails the checks.** It no longer goes live; fix what `npm run check` reports first.

### Words you'll meet

| Word | Meaning |
|---|---|
| Terminal | The window where you type commands such as `npm run dev` (PowerShell on Windows, or *Terminal → New Terminal* in VS Code) |
| Node.js, npm | The program that runs the site's tools, and the command that comes with it for installing and running them |
| React | The library the pages are written with. Each page is a function that describes what to show; React keeps the screen up to date |
| Vite | The tool that serves the site while you work on it (`npm run dev`) and builds the finished site (`npm run build`) |
| Build | Turning the source files into the finished website, in the `dist/` folder. GitHub does this for you when you push |
| `.jsx` file | A JavaScript file that also contains page markup (HTML-like tags) |
| Commit, push | Saving a set of changes in git, then sending it to GitHub. A push to `main` puts it live |
| Checks | `npm run check`: the automatic tests and code checks that must pass before anything goes live |
| Local copy | The test data the site uses on your own computer, kept in your browser |

### If something goes wrong

- **`node` or `npm` "is not recognized":** Node.js isn't installed, or the terminal was opened before it was. Install it, then reopen the terminal and VS Code.
- **"Port 5173 is already in use":** the site is already running in another terminal. Use that one, or stop it with `Ctrl+C` there.
- **`git pull` says your local changes "would be overwritten":** nothing is lost; see [Bringing over your own changes](#bringing-over-your-own-changes).
- **The page is blank or says it can't find a module after a pull:** run `npm ci` again, then restart `npm run dev`.
- **`npm run check` fails on formatting:** run `npm run format`, then check again.
- **`npm run check` says a browser is missing:** see step 3 of [One-time setup](#one-time-setup).
- **The live site didn't change after a push:** look at the **Actions** tab on GitHub. If the run failed, open it to see which check failed; the old version stays live until a run succeeds.
- **The test data looks odd after experimenting:** reset the local copy ([OPERATIONS.md](OPERATIONS.md#local-data-by-default)).

## Current state

- **The site is the React app,** at the repository root: `index.html` (entry page), `src/` (the app) and `public/` (styles, images, data files). `npm run build` writes it to `dist/`, which is what GitHub Pages serves. The old hand-written `index.html`, `supabase-db.js` and `local-db.js` are gone.
- **Fixes and changes go into `src/`** (and `public/css/` for styles). Content such as bingo tiles, events and players is still edited on the site by admins.
- **Commands** (in the repository folder, Node.js 26+): `npm ci` once, `npm run dev` (<http://localhost:5173/>), `npm run check` before pushing (lint, formatting, unit tests, build, Playwright; on Windows without a downloaded browser set `PLAYWRIGHT_CHANNEL=msedge`), `npm run build`, `npm run preview`.
- **Next step:** Step 6, optional improvements ([REFACTOR-PLAN.md](REFACTOR-PLAN.md#step-6-optional-improvements)). Nothing is required.
- **Behaviour changes:** every place where the React site works differently from the old site is listed in [Changes in behaviour](#changes-in-behaviour) below. Add to that list whenever you change behaviour on purpose.

## Changes in behaviour

Everything the React site does differently from the old hand-written site on `main`, on purpose. Anything not listed should work exactly as before; if it doesn't, it's a bug in the port. The "Old site" column describes how things were before the switch-over.

| Where | Old site | React app | Why | Step |
|---|---|---|---|---|
| Running the site on your own computer (`localhost`) | Used the live database, so changes made while testing appeared on the real site | Uses a private test copy in the browser; `?db=live` switches to the live database, `?db=local` to the test copy | Testing must not change the real site | 0–1 |
| Page addresses | `/#bingo` | `/#/bingo` (old addresses still work) | How the React router names pages | 2 |
| Supabase library | Newest `@supabase/supabase-js@2` from jsDelivr on every visit | Version 2.120.0, part of the site's own files | An unannounced library update can't break the site | 0 |
| Discord page, admin invite form | The box is empty when the page opens (it's filled before the data has loaded) | The box shows the saved invite link | The old behaviour was a timing bug | 4 |
| Discord page, admin invite and chat forms | Says "saved" even when the database refuses the change | Shows "Only the board owner or editors can change the board." | Don't claim a save that didn't happen | 4 |
| Discord page, admin chat channel form | Error messages appear on the bingo page, out of sight | Error messages appear under the form | The old message line was on the wrong page | 4 |
| Sign-in dialog | Has a "Forgot password?" button that is always hidden | The button is gone; the "Ask the clan owner to reset it" note stays | Nothing visible changes | 4 |
| Home page, staff editor | Closes, even if the save fails | Stays open with "Only the board owner or editors can change the board." if the save fails | Don't lose the typed names | 4 |
| Home page, clan memories slideshow | Remembers which photo was showing when you come back to Home | Starts again at the first photo | The slideshow is rebuilt each time Home opens | 4 |
| Uploaded photos and event pictures on the local copy | No local copy on old `main` (`local-db.js` wasn't loaded); in `local-db.js` itself they were broken pictures | Loaded from Supabase storage, read-only | Makes local testing show the real pictures. Nothing is written to Supabase | 4 |
| Site settings in `supabase-db.js` and `local-db.js` | `window.DK_WOM`, `window.DK_CHAT` and `window.DK_MEMORIES` can change the Wise Old Man group, chat channel and extra photos | Not read. The same settings are in `src/config.js` (`WOM_GROUP_ID`, `DISCORD_CHAT`); extra photos go in `BUILT_IN_MEMORIES` in `game/clan.js` | Settings belong in code, not in globals. Today's values are the same in both (group 10639, no chat, no extra photos) | 3–4 |
| Events and Calendar pages, admin actions | Messages such as "Event is live.", "Saved for everyone." or "Only admins can change events." are written to the bingo page's message line, so they can't be seen from these pages | Not shown. A refused save is still undone on screen, as before | The messages were never visible here; a message line would change the look | 4 |
| Wise Old Man hiscores import, when an admin opens a page | Can run before the saved hiscores have loaded, and then saves over them with only the new weeks (known issue 14 in [REFACTOR-PLAN.md](REFACTOR-PLAN.md)) | Waits until the saved data has loaded, then adds the new weeks to the ones already saved | The old behaviour can lose hiscores history | 4 |
| Members page, clan points column and profile | Uses the Leaderboards page's filter (Overall, Boss or Skill of the week) as it was when the Members data loaded, and doesn't change until the page is reloaded | Always "Overall" points, and updates as soon as the hiscores change | The old numbers depended on an unrelated filter on another page | 4 |
| Members, Leaderboards and Rank tracker pages, filters | Sort order, filters, search and "See more" stay as you left them when you come back to the page | Back to the defaults each time you open the page | The page is rebuilt each time it opens, like the Home slideshow | 4 |
| Rank tracker, automatic sync from Wise Old Man | Can run before the saved tracker has loaded, and then saves the Wise Old Man group over it as a new list (known issue 15 in [REFACTOR-PLAN.md](REFACTOR-PLAN.md)) | Waits until the saved data has loaded | The old behaviour can wipe the tracker's events and ranks | 4 |
| Rank tracker, Export | First tries a download helper from the Claude artifact the site started as (`window.claude`), which the site doesn't have | Always uses the browser's normal download | Leftover code; nothing visible changes | 4 |
| Nella Says, admin actions | Messages such as "That change didn't save." are written to the bingo page's message line, so they can't be seen from this page | Not shown. A refused save is still undone on screen | Same as the Events page: the messages were never visible here | 4 |
| Tile Race, message under "Your tile" | Cleared whenever any race data changes (the panel is redrawn) | Stays until the next action on this page | The page no longer redraws everything on every change | 4 |
| Tile Race, team icon button | Reads "Change rTm icon" (a typo) | Reads "Change team icon", like Bingo | Fixes the typo; the button is slightly wider | 4 |
| Bingo, Billionaire and other dialogs | A dialog closed and opened again very quickly could be closed by the late "close" signal of the first one (seen only in a hidden browser window) | Late signals are ignored | Nothing visible changes in normal use | 4 |
| Billionaire, chosen player | Forgotten when the page is reloaded (known issue 16 in [REFACTOR-PLAN.md](REFACTOR-PLAN.md)) | Remembered, so a run left "playing" by a closed page is ended with the safe winnings when the player comes back | The old behaviour is a bug; `bilMe` was meant to be remembered | 4 |
| Billionaire, going to another page of the site mid-run | The run carries on out of sight, and usually ends when the timer runs out | The run ends at once as "Left mid-question" with the safe winnings, as when the browser tab is hidden or closed | The page is removed when you leave it | 4 |
| Billionaire, admin actions | "That change didn't save." and "That reset didn't save." are written to the bingo page's message line | Not shown. A refused save is still undone on screen | Same as the Events page | 4 |
| Deleting a document (bingo stamp, Billionaire run reset…) when the database's access rules refuse it | Looks deleted until the next reload, because Supabase reports no error (known issue 17 in [REFACTOR-PLAN.md](REFACTOR-PLAN.md)) | The document comes back and the page reports the refusal, as it already did for refused saves | Don't show a change that didn't happen | 5 |
| The site can't start (for example, the Supabase library fails to download) | Blank page | A short message asks the visitor to check their connection and reload | A blank page gives no clue | 5 |
| Loading | The Supabase library is always downloaded | Only downloaded for live data, not on the local copy | Smaller download for local testing; nothing visible changes | 4 |

Kept the same on purpose, although they look like bugs: the live site never shows the Home page Discord chat (known issue 13 in [REFACTOR-PLAN.md](REFACTOR-PLAN.md)), and lookups that accept stored values like `"constructor"` (known issue 12).

---

## Refactor history (for reference only)

How the update was made, step by step, newest first. **These intermediate stages never reached `main`**, so the paths they mention (`app/`, `/next/`, `css/`, `js/`, `images/` at the top level) and their "How to proceed" notes describe stages nobody else had. To move from old `main` to this version, follow [Coming from the old index.html](#coming-from-the-old-indexhtml) instead.

### Step 5: switch-over (December 2026)

#### What happened

- **The React app moved from `app/` to the repository root** and is now the whole site, served at `/` instead of `/next/`. `vite.config.js` uses `base: '/'`.

  | Old path | New path |
  |---|---|
  | `app/src/`, `app/tests/` | `src/`, `tests/` |
  | `app/index.html` | `index.html` (now with the old site's SEO, Open Graph and Twitter tags) |
  | `app/package.json`, `package-lock.json`, `vite.config.js`, `playwright.config.js`, `eslint.config.js`, `.prettierrc.json`, `.prettierignore` | the same names at the root |
  | `css/`, `images/`, `icons/`, `skills/`, `staff/`, `memories/`, `data/` | `public/css/`, `public/images/`, … (same names under `public/`) |
  | `CNAME`, `.nojekyll`, `og-image.jpg` | `public/CNAME`, `public/.nojekyll`, `public/og-image.jpg` |
  | the `SEED` snapshot in `js/local-db.js` | `src/data/localSeed.json` (loaded only for the local copy, as its own file in the build) |

- **Removed:** the old `index.html` (markup and script), `js/local-db.js`, `js/supabase-db.js`, the parity tests (`*.parity.test.js`, `src/testing/`, `vitest.parity.config.js`, `npm run test:parity`), `components/NotPortedYet.jsx`, `components/PreviewNotice.jsx`, `app.css`, and the `ported` and `currentSiteUrl` fields in `pages.js`.
- `siteAsset('images/x.jpg')` now gives `/images/x.jpg`, and the stylesheets are linked from `/css/`.
- **Deploy:** `.github/workflows/pages.yml` runs the checks and the build at the root and uploads `dist/`. The step that put the old site and `/next/` together is gone.
- `.gitignore` and `.gitattributes` now cover the root (`node_modules/`, `dist/`, test output; LF line endings for `src/`, `tests/` and the config files).
- `docs/ARCHITECTURE.md`, `OPERATIONS.md`, `README.md` and `CLAUDE.md` describe the React site.
- `npm run check` passes. In the browser every page loads with all 15 stylesheets and no broken local images, the Billionaire question bank loads from `/data/bil-bank.json`, and old addresses such as `/#bil` are rewritten.
- Known issues 14, 15 and 16 in [REFACTOR-PLAN.md](REFACTOR-PLAN.md) existed only in the old site, so they are gone with it.

#### How to proceed

- Work in `src/` and `public/`; there is no second copy to keep in step.
- Addresses now look like `https://dragonkinsosrs.com/#/bingo`. Old links (`/#bingo`) still work. Any bookmark of `/next/` no longer works.
- Supabase's allowed redirect addresses only need `https://dragonkinsosrs.com/` now; `/next/` isn't used.
- Next is Step 6 (optional) in [REFACTOR-PLAN.md](REFACTOR-PLAN.md#step-6-optional-improvements).

---

### Step 4 (sixth part): Nella Says, Tile Race, Bingo and Billionaire pages (December 2026)

#### What happened

- **`app/src/pages/says/`:** `SaysPage.jsx`, `SaysDialogs.jsx` (players, tasks, password) and `useTyping.jsx` (Nella typing out the task).
- **`app/src/pages/race/`:** `RacePage.jsx`, `RaceBoard.jsx`, `RaceDialogs.jsx` and `drawing.js` (the snakes and ladders, and the flying pieces, drawn without React).
- **`app/src/pages/bingo/`:** `BingoPage.jsx`, `BingoBoard.jsx`, `BingoDialogs.jsx` (drop, tile editor, teams, the yes/no questions) and `celebrate.js` (stamp, line and BLACKOUT effects).
- **`app/src/pages/bil/`:** `BilPage.jsx`, `BilStage.jsx` (the question board), `BilPlayersDialog.jsx`, `useBilGame.js` (the run: questions, timer, lifelines, curtains, saving), `questionBank.js` (fetches `data/bil-bank.json` once) and `scene.js` (the stage drawing, copied from `index.html` as markup).
- **Shared pieces:** `components/UnlockDialog.jsx` with `unlockLooks.js` (every game's password dialog), `SymbolPicker.jsx` (team icons), `SvgSprites.jsx` (lock and tick icons), `BingoLiveDialog.jsx` (now also used by the Events page) and `lib/bigCelebration.js` (BINGO, BLACKOUT and BILLION).
- `components/Modal.jsx` now ignores a late "close" signal while its dialog is open again.
- Playwright tests for the four pages. The "not ported yet" test is gone, since every page is ported, and the shared-images test now looks at a bingo tile icon.
- Checked in the browser against the current site at 1280 px and 375 px wide, with every dialog open: no differences apart from the ones listed in [Changes in behaviour](#changes-in-behaviour). Each game was played through on the local copy (stamps and BINGO, rolls and flights, dealing and answering tasks, a Billionaire run to a game over), and the local data was put back afterwards.

#### How to proceed

- Every page is ported, so fixes to any page go into both `index.html` and its React page until the switch-over.
- `components/NotPortedYet.jsx` and the `ported` flag in `pages.js` are no longer needed. Remove them in Step 5.
- Next is Step 5, the switch-over, in [REFACTOR-PLAN.md](REFACTOR-PLAN.md#step-5-switch-over-done-not-yet-deployed).

---

### Step 4 (fifth part): Rank tracker page (December 2026)

#### What happened

- **`app/src/pages/ranks/`:** `RanksPage.jsx` (stats, filters, search, the member table with +1, Rank up and End Smiter, Sync, Export and Import), `MemberDialog.jsx` (add, edit and delete a member), `EventDialog.jsx` ("Log an event") and `RankGuide.jsx`.
- **`app/src/game/rankTracker.js`:** the parts with no screen: syncing from Wise Old Man, the spreadsheet rows and CSV for the export, and merging an imported spreadsheet. Unit tests in `rankTracker.test.js`.
- **`app/src/lib/spreadsheet.js`:** loads the SheetJS library from the same address as the current site, only when someone exports or imports, and saves downloads. No package was added.
- A Playwright test: adding a member, logging an event and ranking them up. The "not ported yet" tests now use the Nella Says page.
- Checked in the browser against the current site at 1280 px and 375 px wide, with the rank guide open and both dialogs open: no differences. Export, CSV import and importing the exported Excel file back were tried on the local copy.

#### How to proceed

- The Rank tracker is ported, so fixes to it go into both `index.html` and the React page.
- Known issue 15 (the current site's automatic sync can save over the tracker) is fixed in the React app only.

---

### Step 4 (fourth part): Members and Leaderboards pages (December 2026)

#### What happened

- **`app/src/wom/`:** all Wise Old Man data in one place:
  - `client.js`: one shared client (the 10-minute cache in `sessionStorage` is shared with the current site) and `findGroups()` for the admin group search;
  - `WomProvider.jsx` and `womContext.js` (`useWom()`): the group, weekly gains, achievements, current Boss/Skill of the Week competitions and their live gains, calendar entries and past competitions, reloaded every 10 minutes. It's loaded once for the whole app, like `womLoad()` in `index.html`, and replaces `lib/useWomGroup.js` and `lib/useClanWom.js`, which are gone;
  - `hiscores.js`: saving the clan hiscores (`board/history`) and importing finished competitions: up to 4 automatically when an admin opens any page, and all of them with "Import all past weeks". Nothing is imported or saved until the saved data has loaded;
  - `useWomMembers.js`: the Members page data (memberships, levels, collection logs, 30-day raid and XP totals).
- **`app/src/pages/leaderboards/`:** `LeaderboardsPage.jsx` (clan hiscores with filter, search and "See more", the finished-weeks archive with its admin Remove button) and `WomSection.jsx` ("Live from Wise Old Man": Update button, gains, achievements, and the admin group settings).
- **`app/src/pages/members/MembersPage.jsx`:** stats, activity bar, filters, sortable table, search, "See more" and the member profile dialog.
- **`components/RankBadge.jsx`:** rank icon and badge, for the Rank tracker page too.
- Unit tests for the hiscores import (`wom/hiscores.test.js`) and two Playwright tests that use a small made-up Wise Old Man group.
- Checked in the browser against the current site at 1280 px and 375 px wide: no differences in layout. The only differences are numbers the current site hadn't finished loading.

#### How to proceed

- Members and Leaderboards are ported, so fixes to them go into both `index.html` and the React pages.
- Read Wise Old Man data with `useWom()`; don't create another client or fetch the same things again.
- Known issue 14 (the current site's import can save over the hiscores) is fixed in the React app only.

---

### Step 4 (third part): Events and Calendar pages (December 2026)

#### What happened

- **`app/src/pages/events/`:** `EventsPage.jsx` (feature cards and their Start/Stop buttons, event lists with admin buttons, the bingo stop/start dialog) and `WeekCard.jsx` (a Boss or Skill of the Week card, with the week editor and the "Finish week" dialog).
- **`app/src/pages/calendar/CalendarPage.jsx`:** the year grid, colour key, day panel and "Coming up" list.
- **New shared pieces:**
  - `components/EventEditor.jsx`: the add/edit event dialog, used by both pages;
  - `lib/useClanWom.js`: the Wise Old Man group, its current competitions, live gains for weeks set by hand, and calendar entries, reloaded every 10 minutes;
  - `data/save.js`: `saveDoc(store, path, data)`, which returns false instead of throwing when the database refuses.
- Two Playwright tests: adding, starting and deleting an event, and picking days and years in the calendar. They replace Wise Old Man with empty replies, so they don't depend on its data.

Behaviour changes (messages from admin actions, the hiscores import) are listed in [Changes in behaviour](#changes-in-behaviour).

#### How to proceed

- Done in the fourth part: the Leaderboards page took over the hiscores import, and `lib/useClanWom.js` became `wom/WomProvider.jsx`.

---

### Step 4 (second part): Home page (December 2026)

#### What happened

- **`app/src/pages/home/`:** `HomePage.jsx` (hero, "What we do", how to join, Discord chat), `LiveEvents.jsx` (the live cards and their standings), `StaffTeam.jsx` (with the staff editor) and `Memories.jsx` (slideshow, photo viewer, photo manager).
- **New shared pieces** for the pages still to come:
  - `components/EventCard.jsx`: one event in a list (the Events page will reuse it);
  - `components/TeamHelm.jsx` and `lib/clanSymbols.js`: team helmets with their clan symbols;
  - `components/Modal.jsx`: a `<dialog>` opened and closed from React state;
  - `lib/pictures.js`: shrinking photos before upload;
  - `lib/useWomGroup.js`: the Wise Old Man group, reloaded every 10 minutes;
  - `parseDay()` in `lib/dates.js`.
- **`SourceContext` / `useDataSource()`** in `data/hooks.js` give pages the data source kind and the Supabase client (for uploads).
- A Playwright test for the Home page.

Behaviour changes (staff editor, slideshow, pictures on the local copy) are listed in [Changes in behaviour](#changes-in-behaviour).

#### How to proceed

- The live site's Discord chat is hidden by a leftover from the Claude artifact; the React page copies that. See known issue 13 in [REFACTOR-PLAN.md](REFACTOR-PLAN.md).
- When porting Events, reuse `EventCard` and add the admin buttons through its `actions` prop.

---

### Step 4 (first part): app shell, Discord and Support pages (December 2026)

#### What happened

- **New package:** `@supabase/supabase-js` (exact version, agreed with the project owner). It's loaded only when the app uses live data.
- **`app/src/data/source.js`** picks the data source the same way as the current site: the local copy (`js/local-db.js`) on localhost, live data elsewhere, `?db=local` or `?db=live` to choose. The local copy starts from the same SEED snapshot and uses the same localStorage key, so the current site and `/next/` share local test data.
- **Styles:** `app/src/lib/siteStyles.js` loads the stylesheets in `css/` at start-up, in the order `index.html` uses. Ported pages reuse the current site's markup and class names, so they need no new CSS. `app/src/app.css` holds only the preview banner and placeholder styles.
- **App shell:** `components/SiteNav.jsx` (the nav), `App.jsx` (routes, page titles, scroll to top) and `auth/` (`AdminProvider.jsx`, `admin.js` with `useAdmin()`, `SignInDialog.jsx`). On the local copy everyone counts as an admin, like the current site.
- **Pages:** `pages/discord/DiscordPage.jsx` and `pages/support/SupportPage.jsx`. Set `ported: true` in `pages.js` and add the component to `PAGE_COMPONENTS` in `App.jsx` to switch a page from the placeholder to its React version.
- **Tests:** two new Playwright tests check the Discord and Support pages on the local copy.

Behaviour changes (Discord admin forms, sign-in dialog, loading) are listed in [Changes in behaviour](#changes-in-behaviour).

#### How to proceed

- **Port a page:** create `app/src/pages/<page>/<Page>Page.jsx`, copy the markup from `index.html` as JSX with the same ids and classes, read data with `useDoc` / `useCollection`, and check admin rights with `useAdmin()`. Then compare it with the current site in the browser at desktop and phone widths.
- **Sign-in hasn't been tested against the live database**, because local testing never uses live data. Try it on `/next/` after deploying, before relying on it.
- **Password reset emails from `/next/`:** Supabase only sends people back to addresses on its allowed list (Authentication → URL Configuration). Until `https://dragonkinsosrs.com/next/` is on that list, reset links open the current site, which still works.

---

### Step 3: non-UI code moved into modules (December 2026)

#### What happened

The code that doesn't draw anything was copied out of `index.html` into `app/src/`, with clearer names and tests. `index.html` is **unchanged**: it keeps its own copies until switch-over. Nothing in the React app uses the new modules yet.

| New file | What it holds |
|---|---|
| `app/src/data/schema.js` | Every `cleanX()` function, plus the `board/config` cleaning from the start-up code |
| `app/src/data/store.js`, `localStore.js`, `supabaseStore.js` | The data layer: a shared document cache, the local test copy, and live Supabase data with realtime updates. No `window.claude` shim |
| `app/src/data/hooks.js` | `useDoc(path, clean)` and `useCollection(name, clean)` for React components |
| `app/src/game/bingo.js` | Default board, tile points, board layouts, team scores |
| `app/src/game/race.js`, `says.js`, `billionaire.js`, `ranks.js`, `hiscores.js`, `calendar.js` | Each game's rules and fixed lists |
| `app/src/game/bosses.js`, `clan.js` | Boss names and ids, staff roles, team colours, clan symbols, skills, built-in memories |
| `app/src/lib/wom.js` | The Wise Old Man client (10-minute cache) and the functions that read competitions |
| `app/src/lib/passwords.js`, `random.js`, `dates.js`, `format.js` | Small helpers |
| `app/src/auth/adminNames.js`, `app/src/config.js` | Admin sign-in names, and settings fixed in code (WOM group, clan birthday) |
| `app/src/testing/legacySite.js`, `fuzz.js` | Test helpers: run the current site's script in Node, and generate messy test documents |

**Parity tests.** The files named `*.parity.test.js` run the current site's script (from `index.html`) in Node, and check that the old and new code give the same results. They aren't part of `npm test` or `npm run check`, so they never block a deploy. Run them with `npm run test:parity` in `app/`. They compare:

- on the local data snapshot in `js/local-db.js`;
- on thousands of generated documents, including broken ones;
- with the same random numbers on both sides, for random rules (layouts, dice, dealing, questions).

**Later:** at this step the `@supabase/supabase-js` package wasn't in `app/` yet, so `supabaseStore.js` is given a Supabase client instead of creating one. The package was added in Step 4; `data/source.js` creates the client.

**Old names → new names:**

| `index.html` | `app/src/` |
|---|---|
| `NAMES`, `ICONS`, `iconList()`, `WOM_BOSS` | `BOSS_NAMES`, `BOSS_IDS`, `bossIconList()`, `BOSS_WOM_METRICS` in `game/bosses.js` |
| `DEFAULT`, `rowPts()`, `BANDS`, `LINES5`, `key()`, `defLayout()`, `layout()`, `randLayout()`, `score(t)` | `DEFAULT_BINGO`, `tilePoints()`, `LAYOUT_BANDS`, `BOARD_LINES`, `markKey()`, `defaultLayout()`, `boardLayout(saved)`, `randomLayout()`, `scoreTeam(layout, marks, team)` in `game/bingo.js` |
| `ROLES`, `STAFF_PICS`, `PALETTE`, `MOTIFS`, `motifUrl()`, `SKILLS`, `MEM_BUILTIN` | `STAFF_ROLES`, `STAFF_PICTURES`, `TEAM_COLORS`, `CLAN_SYMBOLS`, `clanSymbolUrl()`, `SKILLS`, `BUILT_IN_MEMORIES` in `game/clan.js` |
| `RACE_DEFAULT`, `RCOL`, `RPL()`, `rT()`, `rPlace()`, `rLadder()`, `resolveMove()`, `rollD4()`, `randomTiles()`, `rStandings()` | `RACE_DEFAULT_TILES`, `RACE_COLORS`, `racePlayers()`, `emptyRaceTeam()`, `tilePosition()`, `ladderTarget()`, `resolveMove(tiles, from, roll)`, `rollD4()`, `randomRaceTiles()`, `raceStandings()` in `game/race.js` |
| `SAYS_TASKS`, `SAYS_TRAP`, `SAYS_DEF()`, `sPts()`, `sT()`, `sDeal()`, `sScoreFor()`, `sStandings()` | `SAYS_TASKS`, `SAYS_TRAP_CHANCE`, `defaultSaysTasks()`, `taskPoints()`, `emptySaysPlayer()`, `dealTask()`, `saysPoints()`, `saysStandings()` in `game/says.js` |
| `BIL_LADDER`, `BIL_SAFE`, `BIL_N`, `BIL_COLORS`, `bilQuestion()`, `bilSafe()` | `BIL_LADDER`, `BIL_SAFE_POINTS`, `BIL_QUESTION_COUNT`, `BIL_COLORS`, `pickQuestion()`, `safeWinnings()`, plus `banked()` and `abandonRun()`, in `game/billionaire.js` |
| `RK_LADDER`, `RK_SPECIAL`, `RK_STAFF`, `RK_BLOOD_BY`, `RK`, `rkNorm()`, `rkWom()`, `rkInfo()`, `rkMatch()`, `rkKey()`, `rkParseDate()`, `rkCSV()`, `rkSince()` | `RANK_LADDER`, `SPECIAL_RANKS`, `STAFF_RANKS`, `BLOOD_JOINED_BY`, `RANKS`, `normaliseName()`, `womMembersByName()`, `rankInfo()`, `matchesRankFilter()`, `rankFromLabel()`, `parseSheetDate()`, `parseCsv()`, `memberFor()` in `game/ranks.js` |
| `PTS`, `ptsFor()`, `tally()` | `HISCORE_POINTS`, `pointsForPlace()`, `hiscoreStandings(weeks, type)` in `game/hiscores.js` |
| `CAL_CATS`, `CAL_AUTO`, `calItems()`, `calOn()` | `CALENDAR_CATEGORIES`, `AUTO_CATEGORIES`, `calendarItems()`, `itemsOnDay()` in `game/calendar.js` |
| `cleanStaff`, `cleanEvents`, `cleanMems`, `cleanWk`, `cleanHist`, `cleanTasks`, `cleanSays`, `cleanSP`, `cleanRace`, `cleanRTeam`, `cleanBil`, `cleanBilRun`, `rkClean` | `cleanStaff`, `cleanEvents`, `cleanMemories`, `cleanWeek`, `cleanHistory`, `cleanSaysTasks`, `cleanSaysBoard`, `cleanSaysPlayer`, `cleanRaceBoard`, `cleanRaceTeam`, `cleanBilBoard`, `cleanBilRun`, `cleanRanks` in `data/schema.js` |
| `womGet()`, `womAllComps()`, `womKind()`, `womLabel()`, `womDay()`, `womEntries()`, `womRec()`, `womISO()`, `womMetrics()`, `womAgo()` | `createWomClient().get()` and `.allCompetitions()`, `competitionKind()`, `competitionLabel()`, `womDay()`, `competitionEntries()`, `competitionWeek()`, `womTime()`, `weekMetrics()` in `lib/wom.js`; `timeAgo()` in `lib/dates.js` |
| `hashPw()`, `hashSPw()`, `hashRPw()`, `hashBPw()`, `unlocked()` and friends | `hashPassword(game, password)`, `isUnlocked()`, `rememberUnlock()` in `lib/passwords.js` |
| `authEmailOf()`, `authNameOf()` | `adminEmailFor()`, `adminNameOf()` in `auth/adminNames.js` |
| `window.claude.use("db")` (`js/supabase-db.js`, `js/local-db.js`) | `createSupabaseStore(client)`, `createLocalStore({ seed })` in `data/` |

#### How to proceed

- **Changing a data rule or game rule on the live site:** make the change in `index.html` as before, **and** the same change in `app/src/` (`data/schema.js`, `game/` or `lib/`). Run `npm run test:parity` in `app/` to check that both copies agree.
- **Changing a stored document's shape:** update `cleanX()` in `index.html`, the matching function in `data/schema.js`, and [DATA-MODEL.md](DATA-MODEL.md).
- **Porting a page (Step 4):** use the modules above instead of copying code from `index.html`. Read data with `useDoc` / `useCollection` and a cleaning function from `schema.js`, for example `useDoc('board/config', cleanBoardConfig)`.
- **Writing a test:** put plain examples in `*.test.js` next to the code. They stay after switch-over. The parity tests and `src/testing/legacySite.js` will be deleted with the old `index.html`.

**For AI agents:**

- When you change a rule in `index.html`, change the matching module in `app/src/` too, and run `npm run test:parity`.
- Functions in `game/` and `lib/` take what they need as arguments. Don't make them read globals or `window`.
- Random functions take `randomInt` or `random` as their last argument (an option, for `dealTask`). Leave the default (the browser's crypto, or `Math.random`) in app code, and pass fixed numbers only in tests.

---

### Step 2: React + Vite app added next to the current site (December 2026)

#### What happened

- **A new React app in `app/`** (Vite 8, React 19, React Router 8). In production it will be served at `dragonkinsosrs.com/next/`. For now every page shows "This page hasn't been moved to the new version yet" with a link to the same page on the current site.
- **The deploy workflow changed** (`.github/workflows/pages.yml`). It now:
  1. installs the app's packages;
  2. runs lint, formatting, unit tests, the build and end-to-end tests;
  3. puts the current site at the root and the React build in `next/`;
  4. deploys.

  Pull requests run the checks but don't deploy. **If a check fails, nothing deploys, including fixes to the current site.**
- **Checks added:** ESLint, Prettier, Vitest (unit tests) and Playwright (browser tests).
- **One dev server for both sites:** `npm run dev` serves the current site at `/` and the React app at `/next/`, so you no longer need a separate web server.
- A root `.gitignore` keeps `app/node_modules/`, `app/dist/` and test reports out of git.
- A root `.gitattributes` keeps LF line endings for everything in `app/`, even on Windows. Without it, git turns them into CRLF on checkout and the formatting check fails.

| New file or folder | What it is |
|---|---|
| `app/package.json`, `app/package-lock.json` | The app's packages, at exact versions. Requires Node.js 26 or newer |
| `app/index.html`, `app/src/main.jsx` | The app's entry page and start-up |
| `app/src/App.jsx` | Top-level layout and the list of routes |
| `app/src/pages.js` | Every page: its URL, tab title, nav label, and whether it's ported yet |
| `app/src/components/` | Shared components (nav, preview banner, "not ported yet" placeholder) |
| `app/src/lib/` | Helpers: `siteAsset()` for shared images, `legacyHashToRoute()` for old `#bingo` links |
| `app/src/**/*.test.js` | Unit tests (Vitest) |
| `app/tests/` | End-to-end browser tests (Playwright) |
| `app/vite.config.js` | Build settings, and the dev-server plugin that also serves the current site |
| `app/eslint.config.js`, `app/.prettierrc.json`, `app/playwright.config.js` | Settings for the checks |

#### How to proceed

**One-time setup:**

1. Install **Node.js 26 LTS or newer** from nodejs.org. Open a new terminal afterwards so it's found.
2. In `app/`, run `npm ci` to install the packages.
3. For the browser tests, either run `npx playwright install chromium` once (downloads a test browser), or use a browser you already have: set `PLAYWRIGHT_CHANNEL=msedge` (Edge on Windows) or `PLAYWRIGHT_CHANNEL=chrome` before running them.

**Day to day** (all commands in `app/`):

| Command | What it does |
|---|---|
| `npm run dev` | Starts the dev server: http://localhost:5173/ is the current site, http://localhost:5173/next/ is the React app. Changes reload automatically |
| `npm run check` | Runs everything the deploy runs: lint, formatting, unit tests, build and browser tests. **Run it before pushing** |
| `npm run format` | Formats the app's code with Prettier |
| `npm test` / `npm run test:watch` | Unit tests, once or on every change |
| `npm run build` then `npm run preview` | Builds the production version and serves it at http://localhost:4173/next/ |

Both sites use the local data copy on localhost, as described in Step 1.

**Where to make changes now:**

- **Fixes and features for the live site:** still in the current site (`index.html`, `css/`, `js/`). The React app doesn't replace anything yet.
- **React app code:** `app/src/`. Images stay in the current site's folders. Refer to them with `siteAsset('images/bg2.jpg')`, never by copying them into `app/`.
- **Deploy workflow:** `.github/workflows/pages.yml`. A change to it only takes effect once it's on `main`.

**For AI agents:**

- Run `npm run check` in `app/` after changing anything there.
- Don't add new packages without the user's agreement. Install them with `--save-exact`.
- The `app/` code follows Prettier (no semicolons, single quotes, 100 characters per line) and ESLint.

---

### Step 1: files reorganised, local test data (December 2026)

#### What happened

**Styles moved out of `index.html`.** The 19 `<style>` blocks are now 15 files in `css/`, linked from `<head>` in the same order as before:

| File | Contents |
|---|---|
| `css/base.css` | Colour variables, page background, fonts |
| `css/site.css` | Top navigation, shared card effects, home page hero |
| `css/home.css`, `billionaire.css`, `calendar.css`, `leaderboards.css`, `discord.css`, `support.css`, `events.css`, `race.css`, `members.css`, `ranks.css`, `says.css` | One per page |
| `css/bingo.css` | Bingo page, **plus** rules used site-wide: team helms (`.helm`) and the bare `header`, `main` and `aside` selectors |
| `css/dialogs.css` | Every pop-up dialog and form control |

**Images and scripts moved:**

| Old path | New path |
|---|---|
| `helm-eyes.png`, `helm-mask.png`, `helm-shade.png` | `images/helm/` |
| `nella-*.png` (7 files) | `images/nella/` |
| `bil-*.png`, `bil-bg.jpg`, `bil-coins.svg` (Billionaire art, 8 files) | `images/bil/` |
| `bil-bank.json` (Billionaire questions) | `data/bil-bank.json` |
| All other backgrounds and artwork (`bg2.jpg`, `*-bg*.jpg/png`, `home-*.webp`, `race-thumb.jpg`, `sup-*.jpg`) | `images/` |
| `supabase-db.js`, `local-db.js` | `js/` |
| `about-bg2.jpg`, `home-art.jpg`, `home-bg3.jpg`, `home-bolt.png`, `lb-bg.jpg` | Deleted (they weren't used) |

These didn't move: `icons/`, `skills/`, `staff/`, `memories/` and `og-image.jpg`.

The four `images/bil/bil-h-*.png` pictures (an earlier version of the Billionaire host) aren't used any more. They were moved, not deleted, in case they're wanted again.

**Local test data is now the default.** On `localhost`, the site uses its own copy of the data, saved in your browser (`js/local-db.js`), instead of the live database. Before this change, a local copy wrote to the live site.

**Supabase library pinned** to version 2.120.0 in `<head>`.

#### How to proceed

**After pulling:**

1. Serve the folder with any static web server (VS Code "Live Server", `python -m http.server 8000` or `npx serve`) and open it on `localhost`.
2. On the bingo page, check that the status line says **"Local copy · changes are saved in this browser only."**

**Working with local data:**

- You count as an admin, so every editing tool is open. Nothing you do reaches the live site.
- The data starts from a snapshot taken on 5 December 2026. Run `DK_resetLocal()` in the browser console to go back to it.
- Add `?db=live` to the address (for example `http://localhost:8000/?db=live#bingo`) only when you really need the live data. Changes made there appear on the real site. **AI agents: never use `?db=live` unless the user asks.**

**Where to make changes now:**

| To change… | Edit… |
|---|---|
| A page's look | That page's file in `css/`. All CSS is global and order matters, so check other pages too |
| Helm or site-wide layout styles | `css/bingo.css` (helms, `header`, `main`, `aside`) or `css/site.css` (nav) |
| Dialog styles | `css/dialogs.css` |
| Page markup or behaviour | `index.html` (unchanged apart from the moves above) |
| Billionaire questions | `data/bil-bank.json` |
| Data layer or site settings (`DK_WOM`, `DK_CHAT`) | `js/supabase-db.js` and `js/local-db.js` |
| Add an image | Put it in `images/` (or a feature's subfolder, like `images/bil/`). Refer to it as `../images/name.png` from CSS files, or `images/name.png` from `index.html` |

**Unfinished work from before this change:**

- Rebase or merge onto `main`. Git follows moved files, so edits to images and the two scripts carry over.
- Edits to a `<style>` block in `index.html` won't carry over automatically, because those blocks no longer exist. Copy them by hand into the matching file in `css/`, and change image paths from `name.jpg` to `../images/name.jpg`.
- Any new reference to a moved image needs its new path (see the table above).
