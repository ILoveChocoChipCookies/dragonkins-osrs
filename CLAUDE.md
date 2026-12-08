# Dragonkins OSRS: notes for Claude

Clan website served by GitHub Pages at dragonkinsosrs.com. It is a React + Vite app at the repository root: `index.html` (entry page), `src/` (the app) and `public/` (styles, images, data files). Pushing to `main` runs the checks, builds `dist/` and deploys it to production.

- If the user last worked on the site before this update (when it was one big `index.html`), has uncommitted changes from then, or seems unsure how it works now, walk them through "Coming from the old index.html" in `docs/UPGRADING.md` before changing anything. Assume they know little about coding.
- Read `docs/ARCHITECTURE.md` before changing code: it maps `src/` and `public/`, explains the data layer and lists known issues. `docs/OPERATIONS.md` covers running, deploying, admins and settings. Keep both up to date when you change where files live or how the site runs.
- Stored document shapes are in `docs/DATA-MODEL.md`. The cleaning functions in `src/data/schema.js` are the source of truth. Keep that doc in step when shapes change, and keep old stored documents readable.
- Data cleaning, game rules and the data layer live in `src/data/`, `src/game/` and `src/lib/`. Pages should use these modules rather than repeat their logic.
- Keep behaviour and look unchanged unless asked. Deliberate differences from the old hand-written site are listed in the "Changes in behaviour" table in `docs/UPGRADING.md`.
- All CSS in `public/css/` is global and order-dependent (linked in order by `src/lib/siteStyles.js`). Image paths inside CSS files are `../images/…`. In code, use `siteAsset('images/…')` for anything in `public/`.
- Run locally with `npm run dev` at the root (needs Node.js 22.22 or newer; http://localhost:5173/). GitHub runs the checks on Node 22 and some developers work in cloud environments limited to Node 22, so don't use JavaScript or Node features newer than Node 22. On localhost the site uses the local data copy (`src/data/localSeed.json`, saved in localStorage) automatically, so testing is safe. Never test with `?db=live` unless the user asks.
- After changing anything, run `npm run check` (lint, formatting, unit tests, build, Playwright). For Playwright on Windows without a downloaded browser, set `PLAYWRIGHT_CHANNEL=msedge`. Add packages only with the user's agreement, with `--save-exact`.
- The Supabase setup (tables, access rules) isn't in the repository; `docs/DATA-MODEL.md` lists what the site relies on. Don't add tables, columns, database functions or new document paths until the real setup is known.
- Never commit Supabase secret or `service_role` keys. The publishable key in `src/data/supabaseStore.js` is meant to be public.
- Commit messages follow the existing style: `Area: what changed` (for example `Bingo: stamp celebrations`).
