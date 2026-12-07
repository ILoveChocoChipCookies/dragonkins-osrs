# Dragonkins OSRS

The website for **Dragonkins**, an Old School RuneScape clan (est. 30 November 2024). It is live at **<https://dragonkinsosrs.com>**.

Board designed and created by Nella Love.

## What's on the site

| Page (address) | What it does |
|---|---|
| Home (`#/`) | Hero artwork, clan intro, staff team, clan memories slideshow, live event summary, optional Discord chat |
| Events (`#/events`) | List of clan events, with links to the four games below |
| Bingo (`#/bingo`) | 5×5 team bingo board drawn from a 64-tile pool. Teams stamp tiles and pick the drop they got |
| Tile Race (`#/race`) | Snakes-and-ladders style race on a 16–64 tile board, rolled with a d4 |
| Nella Says (`#/says`) | "Simon says" game: players are dealt OSRS tasks, some of them traps |
| Who Wants to Be a Billionaire (`#/bil`) | Quiz show hosted by the Wise Old Man: 50 OSRS Wiki questions up a money ladder to 1B gp, with one free life |
| Calendar (`#/calendar`) | Year calendar of events, Boss/Skill of the Week and the clan birthday |
| Leaderboards (`#/leaderboards`) | Boss of the Week, Skill of the Week and all-time clan hiscores, fed by Wise Old Man |
| Members (`#/members`) | Clan roster from Wise Old Man: levels, EHP/EHB, collection log, clan points |
| Rank tracker (`#/ranks`) | Clan rank ladder, special ranks and who is due a promotion |
| Discord (`#/discord`) | Discord invite |
| Support (`#/support`) | Ways to support the clan |

## How it's built

- The site is a **React** app built with **Vite**. Pages live in `src/pages/`, and the shared styles, images and data files in `public/`.
- It connects to a **Supabase** project (`src/data/`). Every visitor sees the same live data, and clan staff sign in to edit.
- GitHub Actions checks and builds the project, then publishes `dist/` to **GitHub Pages** on every push to `main`. `public/CNAME` points it at `dragonkinsosrs.com`.

For more detail, see:

- [docs/UPGRADING.md](docs/UPGRADING.md): **read this after pulling.** What has changed in the project, and how to carry on
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the site is put together, with a map of the files
- [docs/DATA-MODEL.md](docs/DATA-MODEL.md): every piece of data the site stores and who can change it
- [docs/OPERATIONS.md](docs/OPERATIONS.md): running locally, deploying, admins, settings and outside services
- [docs/SUPABASE-SCHEMA.md](docs/SUPABASE-SCHEMA.md): how to export the database setup (tables, access rules) from Supabase
- [docs/REFACTOR-PLAN.md](docs/REFACTOR-PLAN.md): known problems, and the move to React + Vite step by step

## Run it locally

You need Node.js 26 or newer.

```
npm ci
npm run dev
```

Then open <http://localhost:5173/>. Run `npm run check` before pushing; it runs the same checks as the deploy.

**On localhost the site uses a local copy of the data**, saved in your browser, so testing never changes the live site. Every visitor counts as an admin there. Add `?db=live` to the address to use the live database instead. See [docs/OPERATIONS.md](docs/OPERATIONS.md#local-development).

## Files

| Path | What it is |
|---|---|
| `index.html` | The entry page: SEO and sharing tags, fonts, and the element React draws into |
| `src/` | The app: pages, shared components, data layer, game rules. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| `public/css/` | Styles, one file per page, plus `base.css`, `site.css` (nav and shared) and `dialogs.css` |
| `public/images/` | Page backgrounds and artwork. `images/helm/` holds the layers of the coloured team helms, `images/nella/` the layers of the animated Nella figure, and `images/bil/` the Billionaire stage, host and coin art |
| `public/data/bil-bank.json` | The Billionaire question bank, built from OSRS Wiki data |
| `public/icons/b00–b65.png` | The 66 boss and activity icons used on the bingo board, race and hiscores |
| `public/skills/` | OSRS skill icons (Skill of the Week, members page) |
| `public/staff/` | Staff portraits for the home page |
| `public/memories/` | Built-in photos for the clan memories slideshow |
| `public/og-image.jpg` | Picture used when the site is shared on Discord and social media |
| `public/CNAME` | Custom domain for GitHub Pages |
| `public/.nojekyll` | Tells GitHub Pages to serve the files as they are |
| `tests/` | End-to-end smoke tests (Playwright) |
| `docs/` | Project documentation |
| `package.json`, `vite.config.js`, `playwright.config.js`, `eslint.config.js`, `.prettierrc.json` | Packages, build and check settings |
| `.github/workflows/pages.yml` | Checks and builds the site, and deploys it to GitHub Pages |
| `.gitignore` | Keeps installed packages and build output out of git |
| `.gitattributes` | Keeps LF line endings, so the formatting check passes on Windows |

## Artwork

The boss icons and background images come from images supplied for the clan and from Old School RuneScape fan art. Credit the artists where you can. Clan symbols and account-type icons load from the OSRS Wiki at runtime.
