# Data model

All shared data is stored as JSON documents in one Supabase table, `docs`. Each row is one document, named by a path such as `board/config` or `marks/2-17`. The shapes below come from the cleaning functions in `src/data/schema.js`, which are the real source of truth. Fields the clean functions don't know are dropped when the page reads the data.

## Supabase objects

| Object | Kind | Purpose |
|---|---|---|
| `docs` | table: `path text` (primary key), `data jsonb`, `updated_at timestamptz` | Every shared document |
| `admins` | table: `email`, `name`, `role` (`owner` or other) | Staff who can edit. Name and role are shown in the nav when signed in |
| `is_admin()` | database function (RPC) | Returns `true` when the signed-in user is listed in `admins` |
| `uploads` | public storage bucket | Event pictures and other uploads. Only admins can upload |
| Realtime on `docs` | publication | Pushes changes to every open page |

> **Not in this repository:** the SQL that creates these objects, and the row-level security (RLS) policies that decide who can write. They exist only in the Supabase dashboard. [SUPABASE-SCHEMA.md](SUPABASE-SCHEMA.md) explains how to export them, and lists what the site expects until then.

## Who can write what

This is what the site expects (see `src/data/supabaseStore.js`). Check the RLS policies in Supabase to confirm.

| Paths | Who can write |
|---|---|
| `board/*` | Signed-in admins only |
| `marks/*`, `race/*`, `says/*`, `bil/*`, `teamicons/*` | Any visitor (the clan games are open to players) |
| Storage `uploads` | Admins only |

Some rules are enforced **only in the browser**: for example, "only admins can remove a bingo stamp", team and player passwords, and "the event has ended" locks. Anyone who opens the browser console can get around them, unless RLS blocks the same writes.

## Documents

### `board/config`: bingo board and site settings

| Field | Type | Notes |
|---|---|---|
| `event` | string | Bingo event title |
| `live` | bool | `false` locks the board ("event has ended") |
| `teams` | `[{name, color, pw}]` (max 20) | `color` is `#rrggbb`; `pw` is a SHA-256 hex hash or `""` |
| `tiles` | 64 × `{label, icons[], drops[]}` | 8 difficulty rows of 8. `icons` are 1–2 ids from `b00`–`b65`. `drops` are the items a team can claim (max 40) |
| `layout` | 25 tile indexes | Which of the 64 tiles fill the 5×5 board. Each board row is drawn from a difficulty band (`LAYOUT_BANDS` in `src/game/bingo.js`) |
| `staff` | `{owner[], deputy[], senior[], admin[]}` | Names shown on the home page |
| `about` | string (≤1500) | Home page "Who are we" text |
| `discord` | string | Discord invite URL (`discord.gg/…` or `discord.com/invite/…`) |
| `chat` | `"serverId/channelId"` | WidgetBot channel for the home page chat |
| `wom` | int | Wise Old Man group id. Falls back to `WOM_GROUP_ID` in `src/config.js` (`10639`) |

**Bingo scoring** (`scoreTeam()` in `src/game/bingo.js`): a tile in row *r* of the 64-tile pool (0–7) is worth `1 + 1.5 × r` points. Each completed line on the 5×5 board (5 rows, 5 columns, 2 diagonals) adds 5 points.

### `marks/{team}-{tile}`: bingo stamps

`{team, tile, drop, at}`. Its existence means team *team* has stamped tile *tile* (a 0–63 pool index). `at` is a millisecond timestamp. The drop feed shows the 10 most recent stamps that have a drop.

### `board/botw` and `board/sotw`: current Boss and Skill of the Week

`{title, icon (botw only), start, end, entries: [{name, score}]}`. When a Wise Old Man competition is running, its live scores are shown instead of `entries`.

### `board/history`: clan hiscores

`{weeks: [{id, type: "botw"|"sotw", title, icon, start, end, entries[]}], skip: ["wom-<id>", …]}`. Finishing a week adds it here. Points per week: 1st 10, 2nd 7, 3rd 5, everyone else 1. `skip` lists Wise Old Man competitions an admin chose not to import.

### `board/events`: events and calendar

`{list: [{id, title, date, end, time, cat, desc, img, status}]}`. `date`/`end` are `YYYY-MM-DD`. `cat` is one of `event, pvm, skill, social, comp, other`. `img` is an id in the `uploads` bucket. `status` is `scheduled`, `live` or `ended`.

The calendar also shows entries that are **not stored**: Boss/Skill of the Week (from `board/history` and Wise Old Man) and the clan birthday on 30 November.

### `board/memories`: home page slideshow

`{list: [{id, img, src, cap}]}` (max 60). `img` is an upload id; `src` is a local path or an inline `data:` image. These are shown after the built-in photos in `public/memories/` (`BUILT_IN_MEMORIES` in `src/game/clan.js`).

### `board/race` and `race/t{N}`: Tile Race

`board/race` = `{live, players: [{name, color, pw}], tiles: [{label, color, kind, n, icon, tier, jump, drops[]}]}`.

- `tiles` has 16–64 entries, a multiple of 8, laid out as a snaking board.
- `kind` is `task`, `repeat`, `skip`, `back` or `restart`. `n` is how many tiles to move for `skip` and `back`.
- `jump` (1-based) turns a tile into a ladder.
- If `players` is empty, the race uses the bingo teams.

`race/t{N}` (one per team or player) = `{pos, finished, finishedAt, log: [{from, to, drop, note, at, admin, fin, roll}]}`.

### `board/says` and `says/p{N}`: Nella Says

`board/says` = `{live, tasks: [{t, p}], players: [{name, color, pw}]}`. `p` is points (1–3). With no saved tasks, the built-in `SAYS_TASKS` list is used. About 25% of deals are traps (`SAYS_TRAP_CHANCE`). Both are in `src/game/says.js`.

`says/p{N}` = `{task, tp, trap, score, used[], log: [{task, tp, trap, act: "do"|"no", pts, at}]}`.

### `board/bil` and `bil/p{N}`: Who Wants to Be a Billionaire

`board/bil` = `{live, time, players: [{name, pw}]}` (max 50 players). `live` must be `true` for the show to be open. `time` is seconds per question: 5, 10, 15, 20 or 30.

`bil/p{N}` (one per player: their latest run) = `{status, q, gp, at, end, life, log: [{q, a, ok}]}`.

- `status` is `playing`, `won`, `lost`, `walked`, `timeout` or `left`.
- `q` is questions answered (0–50) and `gp` is winnings (up to 1,000,000,000).
- `life` is 1 while the free life is unused.
- `log` holds the questions asked, the answers given, and whether each was right.

The questions aren't stored in the database. They come from `public/data/bil-bank.json` in the repository. The money ladder (`BIL_LADDER`) and safe points (`BIL_SAFE_POINTS`) are hard-coded in `src/game/billionaire.js`.

### `board/ranks`: rank tracker

`{auto, members: [{n, j, e, c, p, t[], x}]}`. `n` = name, `j` = join date, `e` = events attended, `c` = current rank, `p` = pending rank, `t` = special ranks, `x` = note. The rank ladder (Guest → Templar) and event counts needed for each rank are hard-coded in `RANK_LADDER`, and the special ranks in `SPECIAL_RANKS`, both in `src/game/ranks.js`.

### `teamicons/{t|p|r}{N}`: team and player icons

`{sym}`, where `sym` is one of the `CLAN_SYMBOLS` (OSRS clan symbol names, in `src/game/clan.js`). `t` = bingo team, `p` = Nella Says player, `r` = race player.

## Data kept only in the browser

| Key | Store | Meaning |
|---|---|---|
| `bingoTeam` | localStorage | The visitor's chosen bingo team |
| `bingoUnlock<N>` | localStorage | Password hash a visitor entered for team N |
| `raceMe`, `raceUnlock<N>` | localStorage | The visitor's Tile Race player, and passwords they entered |
| `saysMe`, `saysUnlock<N>` | localStorage | The visitor's Nella Says player, and passwords they entered |
| `bilMe`, `bilUnlock<N>` | localStorage | The visitor's Billionaire player, and passwords they entered |
| `wom:<path>` | sessionStorage | Wise Old Man replies, cached for 10 minutes |
| Supabase session | localStorage | Admin sign-in |
| `dragonkins-local-db-v2` | localStorage | The local copy of the data (starting from `src/data/localSeed.json`), used on localhost |
