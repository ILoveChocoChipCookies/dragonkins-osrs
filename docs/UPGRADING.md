# Upgrading: what changed and how to proceed

This file is for anyone working on the site, people and AI agents alike. It says what has changed and how to carry on.

**The whole change arrives in one update.** The site was rebuilt in React + Vite, and none of the work was pushed before it was finished. Everyone else's copy is still the `main` branch as it was before (last commit "Billionaire: one free life per run; fix saved runs being capped at 15 questions"): one big `index.html` with the images beside it. [Coming from the old index.html](#coming-from-the-old-indexhtml) takes you from that version straight to this one, including any changes you have that were never committed.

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

**If you run in a cloud environment** (for example Claude Code on the web) rather than on your user's computer, adapt the steps using [Working in a cloud environment](#working-in-a-cloud-environment):

- In step 2, `git status` only shows your fresh copy. Ask whether they have old work on a branch or on their own computer.
- In step 4, check the Node.js version yourself; there's nothing for them to install.
- Skip step 5: they can't open your `localhost`.
- In step 6, explain the pull request routine instead of pushing to `main`.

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

1. **Node.js 22.22 or newer.** Check by typing `node --version` in a terminal (in VS Code: *Terminal → New Terminal*). If it says "not recognized" or shows a version below 22.22, install the LTS version from <https://nodejs.org/>, then close and reopen the terminal (and VS Code) so it's found. You no longer need Python for this site.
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

### Working in a cloud environment

Some developers work through an AI agent in a cloud environment, such as Claude Code on the web, instead of on their own computer. The agent runs the commands on its own fresh copy of the repository, so nothing needs installing on your computer. Most of the steps above still apply, with these differences:

- **Node.js is already there.** Cloud environments come with Node.js 22, which you can't change. The site needs 22.22 or newer; the agent checks with `node --version`. If it's older, `npm ci` warns about an "unsupported engine": tell the clan's developers rather than working around it.
- **Every session starts from GitHub.** The agent runs `npm ci` at the start of each session. Changes that are only on your own computer, or were never pushed, aren't there. Commit and push work to a branch before a session ends, or it's lost.
- **Old work from before the update:** if it's on a branch you pushed, the agent can redo it in the new files from that branch, as in step 4 of [Bringing over your own changes](#bringing-over-your-own-changes). If it's only on your computer, push it to a branch first (steps 1 and 2 there, then `git push -u origin my-old-changes`).
- **You can't open the agent's `localhost`.** The agent checks its changes with `npm run check` instead. To see a change yourself before it goes live, pull its branch on a computer with Node.js and run `npm run dev`.
- **The test browser:** `npm run check` needs one. The agent runs `npx playwright install --with-deps chromium` once per session. If the environment blocks that download, the agent runs the other checks (`npm run lint`, `npm run format:check`, `npm test`, `npm run build`), and GitHub runs the browser tests on the pull request.
- **Data stays safe:** the agent's test server uses the local copy of the data, as on your own computer. Pictures stored in Supabase may not show if the environment blocks outside websites; that's expected.
- **Push to a branch and open a pull request,** never push straight to `main`. GitHub runs all the checks on the pull request without changing the live site. The change goes live when the pull request is merged into `main`.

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
- **`npm ci` warns about an "unsupported engine" (`EBADENGINE`):** Node.js is older than 22.22. Install the LTS version from <https://nodejs.org/> (in a cloud environment, see [Working in a cloud environment](#working-in-a-cloud-environment)).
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
- **Commands** (in the repository folder, Node.js 22.22 or newer): `npm ci` once, `npm run dev` (<http://localhost:5173/>), `npm run check` before pushing (lint, formatting, unit tests, build, Playwright; on Windows without a downloaded browser set `PLAYWRIGHT_CHANNEL=msedge`), `npm run build`, `npm run preview`.
- **Behaviour changes:** every place where the React site works differently from the old site is listed in [Changes in behaviour](#changes-in-behaviour) below. Add to that list whenever you change behaviour on purpose.

## Changes in behaviour

Everything the React site does differently from the old hand-written site on `main`, on purpose. Anything not listed should work exactly as before; if it doesn't, it's a bug in the port. The "Old site" column describes how things were before the switch-over.

| Where | Old site | React app | Why |
|---|---|---|---|
| Running the site on your own computer (`localhost`) | Used the live database, so changes made while testing appeared on the real site | Uses a private test copy in the browser; `?db=live` switches to the live database, `?db=local` to the test copy | Testing must not change the real site |
| Page addresses | `/#bingo` | `/#/bingo` (old addresses still work) | How the React router names pages |
| Supabase library | Newest `@supabase/supabase-js@2` from jsDelivr on every visit | Version 2.120.0, part of the site's own files | An unannounced library update can't break the site |
| Discord page, admin invite form | The box is empty when the page opens (it's filled before the data has loaded) | The box shows the saved invite link | The old behaviour was a timing bug |
| Discord page, admin invite and chat forms | Says "saved" even when the database refuses the change | Shows "Only the board owner or editors can change the board." | Don't claim a save that didn't happen |
| Discord page, admin chat channel form | Error messages appear on the bingo page, out of sight | Error messages appear under the form | The old message line was on the wrong page |
| Sign-in dialog | Has a "Forgot password?" button that is always hidden | The button is gone; the "Ask the clan owner to reset it" note stays | Nothing visible changes |
| Home page, staff editor | Closes, even if the save fails | Stays open with "Only the board owner or editors can change the board." if the save fails | Don't lose the typed names |
| Home page, clan memories slideshow | Remembers which photo was showing when you come back to Home | Starts again at the first photo | The slideshow is rebuilt each time Home opens |
| Uploaded photos and event pictures on the local copy | No local copy on old `main` (`local-db.js` wasn't loaded); in `local-db.js` itself they were broken pictures | Loaded from Supabase storage, read-only | Makes local testing show the real pictures. Nothing is written to Supabase |
| Site settings in `supabase-db.js` and `local-db.js` | `window.DK_WOM`, `window.DK_CHAT` and `window.DK_MEMORIES` can change the Wise Old Man group, chat channel and extra photos | Not read. The same settings are in `src/config.js` (`WOM_GROUP_ID`, `DISCORD_CHAT`); extra photos go in `BUILT_IN_MEMORIES` in `game/clan.js` | Settings belong in code, not in globals. Today's values are the same in both (group 10639, no chat, no extra photos) |
| Events and Calendar pages, admin actions | Messages such as "Event is live.", "Saved for everyone." or "Only admins can change events." are written to the bingo page's message line, so they can't be seen from these pages | Not shown. A refused save is still undone on screen, as before | The messages were never visible here; a message line would change the look |
| Wise Old Man hiscores import, when an admin opens a page | Can run before the saved hiscores have loaded, and then saves over them with only the new weeks | Waits until the saved data has loaded, then adds the new weeks to the ones already saved | The old behaviour can lose hiscores history |
| Members page, clan points column and profile | Uses the Leaderboards page's filter (Overall, Boss or Skill of the week) as it was when the Members data loaded, and doesn't change until the page is reloaded | Always "Overall" points, and updates as soon as the hiscores change | The old numbers depended on an unrelated filter on another page |
| Members, Leaderboards and Rank tracker pages, filters | Sort order, filters, search and "See more" stay as you left them when you come back to the page | Back to the defaults each time you open the page | The page is rebuilt each time it opens, like the Home slideshow |
| Rank tracker, automatic sync from Wise Old Man | Can run before the saved tracker has loaded, and then saves the Wise Old Man group over it as a new list | Waits until the saved data has loaded | The old behaviour can wipe the tracker's events and ranks |
| Rank tracker, Export | First tries a download helper from the Claude artifact the site started as (`window.claude`), which the site doesn't have | Always uses the browser's normal download | Leftover code; nothing visible changes |
| Nella Says, admin actions | Messages such as "That change didn't save." are written to the bingo page's message line, so they can't be seen from this page | Not shown. A refused save is still undone on screen | Same as the Events page: the messages were never visible here |
| Tile Race, message under "Your tile" | Cleared whenever any race data changes (the panel is redrawn) | Stays until the next action on this page | The page no longer redraws everything on every change |
| Tile Race, team icon button | Reads "Change rTm icon" (a typo) | Reads "Change team icon", like Bingo | Fixes the typo; the button is slightly wider |
| Bingo, Billionaire and other dialogs | A dialog closed and opened again very quickly could be closed by the late "close" signal of the first one (seen only in a hidden browser window) | Late signals are ignored | Nothing visible changes in normal use |
| Billionaire, chosen player | Forgotten when the page is reloaded | Remembered, so a run left "playing" by a closed page is ended with the safe winnings when the player comes back | The old behaviour is a bug; `bilMe` was meant to be remembered |
| Billionaire, going to another page of the site mid-run | The run carries on out of sight, and usually ends when the timer runs out | The run ends at once as "Left mid-question" with the safe winnings, as when the browser tab is hidden or closed | The page is removed when you leave it |
| Billionaire, admin actions | "That change didn't save." and "That reset didn't save." are written to the bingo page's message line | Not shown. A refused save is still undone on screen | Same as the Events page |
| Deleting a document (bingo stamp, Billionaire run reset…) when the database's access rules refuse it | Looks deleted until the next reload, because Supabase reports no error | The document comes back and the page reports the refusal, as it already did for refused saves | Don't show a change that didn't happen |
| The site can't start (for example, the Supabase library fails to download) | Blank page | A short message asks the visitor to check their connection and reload | A blank page gives no clue |
| Loading | The Supabase library is always downloaded | Only downloaded for live data, not on the local copy | Smaller download for local testing; nothing visible changes |

Kept the same on purpose, although they look like bugs: the site never shows the Home page Discord chat, and lookups that accept stored values like `"constructor"`. Both are in [Known issues](ARCHITECTURE.md#known-issues).
