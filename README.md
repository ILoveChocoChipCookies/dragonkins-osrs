# Dragonkins OSRS

The Dragonkins clan website: Home, Events (Bingo, Tile Race, weekly competitions), Leaderboards, Discord, Support and Who are we.
Board designed and created by Nella Love.

This folder is a snapshot of the site as of 5 December 2026. It includes the teams, bingo tiles and drop lists, staff team, the 48-tile Tile Race board, Boss of the Week, hiscores, events and the Discord invite link.

## Run it on localhost

You need a small local web server. Opening `index.html` by double-clicking won't work properly, because browsers block the team helm images on `file://` pages.

With Python installed, open a terminal in this folder and run:

```
python -m http.server 8000
```

Then open <http://localhost:8000> in your browser.

Other options: the "Live Server" extension in VS Code, or `npx serve` if you have Node.js.

## Put it on GitHub Pages

1. Create a new repository on GitHub, for example `dragonkins-osrs`.
2. Upload everything in this folder to the repository's main branch, including the `icons` folder and the `.nojekyll` file.
3. In the repository, go to **Settings → Pages**. Under "Build and deployment", choose **Deploy from a branch**, pick `main` and `/ (root)`, then save.
4. After a minute the site is live at `https://<your-username>.github.io/dragonkins-osrs/`.

## How data works in this version

The live version on Claude kept one shared board for everyone. This standalone copy has no server, so:

- **Each browser keeps its own copy.** Stamps, drops, leaderboards, staff and settings are saved in that browser's local storage, starting from the snapshot. Other players won't see your changes.
- **Everyone is an admin.** The Edit board, Edit teams, Reset marks, staff, leaderboard and Discord controls are open to anyone using the page, because there are no accounts.
- **Event pictures** uploaded on the claude.ai site don't carry over; add them again by editing the event.
- **Team passwords still work** the same soft way as before. Team Dragon's password carries over.
- **Starting over:** to go back to the snapshot, open the browser console (F12) and run `DK_resetLocal()`.

To make it a shared live site again, the page needs a backend (for example Firebase or Supabase) in place of `local-db.js`. The rest of the page already talks to its data through that one file.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole site: layout, styles and code |
| `local-db.js` | Local data layer and the saved snapshot |
| `icons/` | The 66 boss icons used on the board |
| `helm-*.png` | The pieces that make the coloured team helms |
| `*.jpg`, `*.png` in the main folder | Artwork and backgrounds for each page |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

## Artwork

The boss icons and background images come from images supplied for the clan and from Old School RuneScape fan art. If you make the repository public, check that you're happy sharing them, and credit the artists where you can.
