# Operations

How to run, deploy and look after the site.

## Local development

**You need Node.js 22.22 or newer.** In the repository folder, run `npm ci` once, then `npm run dev`, and open <http://localhost:5173/>. See [UPGRADING.md](UPGRADING.md) for the other commands.

`npm run build` writes the finished site to `dist/`; `npm run preview` serves that build at <http://localhost:4173/>.

### Local data by default

On `localhost` the site uses **its own local copy of the data**, not the live database:

- The bingo page status line says **"Local copy · changes are saved in this browser only."**
- Data starts from the snapshot in `src/data/localSeed.json` (5 December 2026) and is saved in your browser's `localStorage` under `dragonkins-local-db-v2`.
- Every visitor counts as an admin, so all the editing tools are open.
- To go back to the snapshot, delete that `localStorage` key (browser dev tools → Application → Local storage, or `localStorage.removeItem('dragonkins-local-db-v2')` in the console) and reload.
- Wise Old Man data (members, live competition scores) still comes from the real Wise Old Man API, because it's read-only.

To change this, add `?db=…` to the address, before the `#`:

| Address | Data |
|---|---|
| `http://localhost:5173/` | Local copy (default on localhost) |
| `http://localhost:5173/?db=live#/bingo` | **Live database.** Anything you change appears on the real site |
| `https://dragonkinsosrs.com/?db=local` | Local copy, even on the real site. Handy for trying something without affecting anyone |

The switch is `dataSourceKind()` in `src/data/source.js`.

## Deploying

Every push to `main` runs `.github/workflows/pages.yml`:

1. Installs packages (`npm ci`), then runs lint, the formatting check, unit tests, the build and the end-to-end browser tests.
2. Uploads the build in `dist/`.
3. Deploys it to GitHub Pages at `dragonkinsosrs.com`.

**GitHub Pages settings.** The repository's **Settings → Pages → Source** should be **GitHub Actions**, with `dragonkinsosrs.com` as the custom domain. It is still set to **Deploy from a branch** (only the repository owner can change it), so GitHub also runs its own "pages build and deployment" on every push. That build publishes the raw repository and takes the custom domain from a `CNAME` file at the top of `main`; without that file it removes the domain. Until the source is switched:

- Keep the top-level `CNAME` and `.nojekyll` (copies of the files in `public/`).
- After each push, the site shows a blank page for about 40 seconds, until our workflow's deploy replaces GitHub's. If it stays blank, run **Actions → Deploy site to GitHub Pages → Run workflow** on `main`.

Once the source is **GitHub Actions** and the custom domain is set there, delete the top-level `CNAME` and `.nojekyll`.

Pull requests run steps 1 and 2 only, as a check. **If any check fails, nothing is deployed.** Run `npm run check` before pushing to catch problems first.

Everything in `public/` and the built app (including `src/data/localSeed.json`) is published, and the repository itself may be public: **treat every file as public.** Don't commit anything private.

## Admins

- Staff sign in with the **lock button** in the top nav. They can type a plain username: `adminEmailFor()` in `src/auth/adminNames.js` turns `Name` into `name@admins.dragonkinsosrs.com`. A real email address also works.
- To add an admin: create or invite the user in **Supabase → Authentication**, then add a row to the `admins` table with the same email, plus `name` and `role`.
- Invite and password-reset emails bring the user back to the site, which opens the "Choose your password" dialog (`auth/AdminProvider.jsx` and `auth/SignInDialog.jsx`).
- Being signed in is not enough. The user must also be in `admins` (checked by the `is_admin()` function).

## Settings

| Setting | Where | Notes |
|---|---|---|
| Wise Old Man group | `WOM_GROUP_ID` in `src/config.js`, or `wom` in `board/config` | `board/config` wins. Currently `10639` |
| Home page Discord chat | `DISCORD_CHAT` in `src/config.js`, or `chat` in `board/config` | `"serverId/channelId"`. Blank hides it |
| Discord invite | Discord page admin form, saved to `board/config.discord` | |
| Supabase URL and key | `src/data/supabaseStore.js` | The publishable (anon) key is meant to be public. **Never** put the `service_role` key in this repository |
| Clan birthday | `CLAN_BIRTHDAY` (and `CLAN_FOUNDED_YEAR`) in `src/config.js` | 30 November 2024 |
| Rank rules | `RANK_LADDER`, `SPECIAL_RANKS`, `STAFF_RANKS`, `BLOOD_JOINED_BY` in `src/game/ranks.js` | Edit the code to change them |
| Built-in memories | `BUILT_IN_MEMORIES` in `src/game/clan.js` and files in `public/memories/` | |

Most other content (bingo tiles, teams, staff, events, Boss/Skill of the Week, race board, Nella Says tasks) is edited on the site by admins.

## Running an event

- **Bingo:** Bingo page → admin tools. Edit tiles and teams, randomise the 5×5 layout, set it live or ended, and reset marks.
- **Tile Race:** Admin panel on the race page. Live/ended, edit tiles and players, randomise the board from the bingo drops, reset.
- **Nella Says:** Admin panel on the page. Live/ended, edit players and tasks, deal new tasks, reset scores.
- **Who Wants to Be a Billionaire:** Admin panel on the page. **Go live** opens the show, **Edit players** sets the players and their passwords, and you choose the seconds per question. Each player's latest run can be reset from the players list. The database runs the game and keeps the questions in its private `game.bil_bank` table ([Database changes](#database-changes)).
- **Boss/Skill of the Week:** Leaderboards page. Set the boss or skill and dates, or link a Wise Old Man competition. **Finish** the week to award hiscore points and clear the board.

## Database changes

Some game rules run in the database, so results can't be faked. Their SQL is in `supabase/`; run a file by pasting it into the Supabase dashboard's **SQL Editor** and clicking **Run**. Each file is safe to run again.

**Who Wants to Be a Billionaire**, in this order:

1. `supabase/billionaire.sql`: the private `game` schema and the `bil_*` functions. Nothing changes for players yet.
2. Load the questions into `game.bil_bank` (below).
3. Publish the site update that uses the functions, and check a run works on the live site.
4. `supabase/billionaire-lockdown.sql`: stops visitors writing `bil/*` directly. Running it before step 3 would stop the old site saving runs.

**The questions** aren't in this repository, because it's public and they include the answers. To replace them, build an `insert into game.bil_bank (id, q, opts, tier, topic) values …` script (each `opts` array has the right answer first, `tier` is 1–3) and run it after `truncate game.bil_bank;`. To check what's there: `select tier, count(*) from game.bil_bank group by tier;`. A run needs at least 17 questions in tiers 1 and 2 and 16 in tier 3.

## Backups

Nothing backs up the data automatically. Before big changes (or regularly), export the `docs` and `admins` tables from the Supabase dashboard (Table editor → Export to CSV) or with `pg_dump`. The free Supabase plan has no point-in-time restore.

## Outside dependencies to watch

- `@supabase/supabase-js` is pinned to 2.120.0 in `package.json` and bundled into the site. To upgrade, install the new version with `npm install --save-exact`, then test sign-in and live updates with `?db=live`.
- The Wise Old Man API is public and rate-limited. Responses are cached for 10 minutes per tab.
- Clan symbols and account icons hot-link to the OSRS Wiki. If those image names change, the icons fall back to plain helms.
