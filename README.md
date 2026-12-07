# Dragonkins OSRS

The website for **Dragonkins**, an Old School RuneScape clan (est. 30 November 2024). It is live at **<https://dragonkinsosrs.com>**.

Board designed and created by Nella Love.

## What's on the site

| Page (URL hash) | What it does |
|---|---|
| Home (`#home`) | Hero artwork, clan intro, staff team, clan memories slideshow, live event summary, optional Discord chat |
| Events (`#events`) | List of clan events, with links to the three games below |
| Bingo (`#bingo`) | 5×5 team bingo board drawn from a 64-tile pool. Teams stamp tiles and pick the drop they got |
| Tile Race (`#race`) | Snakes-and-ladders style race on a 16–64 tile board, rolled with a d4 |
| Nella Says (`#says`) | "Simon says" game: players are dealt OSRS tasks, some of them traps |
| Calendar (`#calendar`) | Year calendar of events, Boss/Skill of the Week and the clan birthday |
| Leaderboards (`#leaderboards`) | Boss of the Week, Skill of the Week and all-time clan hiscores, fed by Wise Old Man |
| Members (`#members`) | Clan roster from Wise Old Man: levels, EHP/EHB, collection log, clan points |
| Rank tracker (`#ranks`) | Clan rank ladder, special ranks and who is due a promotion |
| Discord (`#discord`) | Discord invite |
| Support (`#support`) | Ways to support the clan |

## How it's built

It's a static site with **no build step**:

- `index.html` holds every page, all the CSS and all the JavaScript (about 2,700 lines).
- `supabase-db.js` connects the page to a **Supabase** project. Every visitor sees the same live data, and clan staff sign in to edit.
- GitHub Actions publishes the repository to **GitHub Pages** on every push to `main`. `CNAME` points it at `dragonkinsosrs.com`.

For more detail, see:

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the page is put together, with a map of `index.html`
- [docs/DATA-MODEL.md](docs/DATA-MODEL.md): every piece of data the site stores and who can change it
- [docs/OPERATIONS.md](docs/OPERATIONS.md): running locally, deploying, admins, settings and outside services
- [docs/REFACTOR-PLAN.md](docs/REFACTOR-PLAN.md): known problems and a step-by-step plan to make the code easier to read

## Run it locally

Browsers block parts of the page on `file://`, so serve the folder with a small web server:

```
python -m http.server 8000
```

Then open <http://localhost:8000>. No Python? With Node.js installed, run `npx serve` instead, or use the VS Code "Live Server" extension.

**Be careful:** a local copy talks to the **live** Supabase database. If you sign in as an admin locally, your changes appear on the real site. See [docs/OPERATIONS.md](docs/OPERATIONS.md#local-development) for ways to work offline.

## Files

| Path | What it is |
|---|---|
| `index.html` | The whole site: markup, styles and code |
| `supabase-db.js` | Data layer: Supabase client, live updates, admin check, picture uploads, site settings (`DK_WOM`, `DK_CHAT`) |
| `local-db.js` | Old offline data layer with a 5 Dec 2026 data snapshot. **Not loaded by the page any more.** Kept for reference and offline testing |
| `icons/b00–b65.png` | The 66 boss and activity icons used on the bingo board, race and hiscores |
| `skills/` | OSRS skill icons (Skill of the Week, members page) |
| `staff/` | Staff portraits for the home page |
| `memories/` | Built-in photos for the clan memories slideshow |
| `helm-*.png` | Layers that build the coloured team helms |
| `nella-*.png` | Layers of the animated Nella figure on the Nella Says page |
| `*-bg*.jpg/png`, `home-*`, `sup-*` | Page backgrounds and artwork |
| `og-image.jpg` | Picture used when the site is shared on Discord and social media |
| `CNAME` | Custom domain for GitHub Pages |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |
| `.github/workflows/pages.yml` | Deploys the site to GitHub Pages |

## Artwork

The boss icons and background images come from images supplied for the clan and from Old School RuneScape fan art. Credit the artists where you can. Clan symbols and account-type icons load from the OSRS Wiki at runtime.
