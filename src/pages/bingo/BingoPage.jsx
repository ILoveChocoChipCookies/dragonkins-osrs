import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAdmin } from '../../auth/admin.js'
import BingoLiveDialog from '../../components/BingoLiveDialog.jsx'
import SymbolPicker from '../../components/SymbolPicker.jsx'
import TeamHelm from '../../components/TeamHelm.jsx'
import UnlockDialog from '../../components/UnlockDialog.jsx'
import { UNLOCK_LOOKS } from '../../components/unlockLooks.js'
import { useCollection, useDoc, useStore, useStoreStatus } from '../../data/hooks.js'
import { saveDoc } from '../../data/save.js'
import { cleanBoardConfig, cleanColor, cleanMarks, cleanTeamIcons } from '../../data/schema.js'
import { boardLayout, markKey, randomLayout, scoreTeam } from '../../game/bingo.js'
import { clanSymbolUrl } from '../../game/clan.js'
import { useClanSymbolsShown, symbolFor } from '../../lib/clanSymbols.js'
import { formatPoints } from '../../lib/format.js'
import { isUnlocked } from '../../lib/passwords.js'
import { siteAsset } from '../../lib/siteAssets.js'
import BingoBoard from './BingoBoard.jsx'
import { AskDialog, DropDialog, TeamsDialog, TileDialog } from './BingoDialogs.jsx'
import { celebrate } from './celebrate.js'

function readTeam() {
  try {
    const v = localStorage.getItem('bingoTeam')
    return v !== null && +v >= 0 && +v < 20 ? +v : -1
  } catch {
    return -1
  }
}
function rememberTeam(t) {
  try {
    localStorage.setItem('bingoTeam', String(t))
  } catch {
    // Private browsing: the team is asked for again next time.
  }
}

/** What a stamp document holds. */
const stampDoc = (team, tile, drop) => ({ team, tile, drop, at: Date.now() })

/** The connection line under the event name (#status). */
function useConnectionText(store) {
  const status = useStoreStatus()
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    if (status !== 'loading') return
    const t = setTimeout(() => setSlow(true), 10000)
    return () => clearTimeout(t)
  }, [status])
  if (status === 'error') return 'Lost the connection to the shared board. Reload to try again.'
  if (status === 'ready') {
    return store.local ? (
      <>
        <b>Local copy</b> · changes are saved in this browser only.
      </>
    ) : (
      <>
        <b>Live</b> · every team sees stamps as they happen.
      </>
    )
  }
  return slow
    ? "The shared board can't be reached yet. You can still practise here."
    : 'Connecting to the shared board…'
}

export default function BingoPage() {
  const store = useStore()
  const { isAdmin } = useAdmin()
  const config = useDoc('board/config', cleanBoardConfig)
  const marks = useCollection('marks', cleanMarks)
  const icons = useCollection('teamicons', cleanTeamIcons)
  const symbolsShown = useClanSymbolsShown()
  const connection = useConnectionText(store)
  const layout = boardLayout(config.layout)
  const on = config.live !== false

  const [chosen, setChosen] = useState(readTeam)
  const [editingWanted, setEditing] = useState(false)
  const [message, setMessage] = useState('')
  const [spoken, setSpoken] = useState('')
  const [lastStamp, setLastStamp] = useState(null)
  const [dialog, setDialog] = useState(null)
  const board = useRef(null)
  const fx = useRef(null)
  const teamsNav = useRef(null)

  const editing = editingWanted && isAdmin
  const unlocked = (t) => isUnlocked('bingo', t, config.teams[t]?.pw)
  const team = chosen >= 0 && chosen < config.teams.length && unlocked(chosen) ? chosen : -1
  const symbolOf = (k) => symbolFor(icons, 't' + k)
  const score = scoreTeam(layout, marks.marks, team)
  const has = (t, i) => marks.marks.has(markKey(t, i))

  function adminOnly() {
    if (isAdmin) return true
    setMessage('Only admins can do that.')
    return false
  }

  async function saveConfig(next) {
    const ok = await saveDoc(store, 'board/config', next)
    setMessage(ok ? 'Saved for everyone.' : 'Only the board owner or editors can change the board.')
  }

  function selectTeam(t) {
    setChosen(t)
    rememberTeam(t)
  }
  function chooseTeam(t) {
    if (unlocked(t)) return selectTeam(t)
    setDialog({ unlock: t })
  }

  function clickTile(i) {
    if (editing) return setDialog({ tile: i })
    if (!on) return setMessage('This event has ended, so the board is locked.')
    if (team < 0) {
      setMessage('Pick your team first.')
      teamsNav.current.scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }
    if (has(team, i) && !isAdmin) {
      return setMessage(
        'Only admins can remove a stamp. Ask an admin if you stamped this by mistake.',
      )
    }
    const drops = config.tiles[i].drops || []
    if (!has(team, i) && drops.length) {
      return setDialog({ drop: { tile: i, title: config.tiles[i].label, drops } })
    }
    stamp(i, '')
  }

  async function stamp(i, drop) {
    const t = team
    const k = markKey(t, i)
    const adding = !has(t, i)
    if (adding) {
      setLastStamp(i)
      if (drop) setMessage(`Stamped with ${drop}.`)
      const after = new Set(marks.marks).add(k)
      try {
        const said = celebrate({
          board: board.current,
          fx: fx.current,
          tile: i,
          layout,
          before: score,
          after: scoreTeam(layout, after, t),
          stamped: (x) => after.has(markKey(t, x)),
          color: cleanColor(config.teams[t]?.color || '#5a9ce8'),
          teamName: config.teams[t]?.name,
        })
        if (said) setSpoken(said)
      } catch (x) {
        console.error(x)
      }
    }
    try {
      if (adding) await store.set('marks/' + k, stampDoc(t, i, drop))
      else await store.remove('marks/' + k)
    } catch (e) {
      setMessage(
        e && e.code === 'invalid_argument'
          ? 'You can view this board but not stamp it. Ask the owner for Contributor access.'
          : "That stamp didn't save. Try again in a moment.",
      )
    }
  }

  async function resetMarks() {
    try {
      for (const k of marks.marks) await store.remove('marks/' + k)
      setMessage('All marks cleared.')
    } catch {
      setMessage('Only the board owner or editors can reset the marks.')
    }
  }

  const standings = config.teams
    .map((t, i) => ({ t, i, ...scoreTeam(layout, marks.marks, i) }))
    .sort((a, b) => b.pts - a.pts || b.tiles - a.tiles)
  const feed = [...marks.info.entries()]
    .filter(([k, v]) => v.drop && marks.marks.has(k))
    .sort((a, b) => b[1].at - a[1].at)
    .slice(0, 10)
    .map(([k, v]) => {
      const [t, i] = k.split('-').map(Number)
      return { k, v, tm: config.teams[t], tl: config.tiles[i] }
    })
    .filter((r) => r.tm && r.tl)

  const hint =
    !on && !editing
      ? 'This event has ended. The board shows the final results.'
      : editing
        ? 'Editing: click a tile to change its name, icon and drops.'
        : team < 0
          ? 'Pick your team to start stamping. Locked teams ask for a password.'
          : `Stamping as ${config.teams[team].name}. Click a tile to mark it done.${isAdmin ? ' Click again to undo.' : ' Only admins can remove a stamp.'}`

  return (
    <div id="v-bingo">
      <nav className="crumb" aria-label="Breadcrumb">
        <Link to="/events">Events</Link> › Bingo
      </nav>
      <header>
        <div className="hero">
          <h1>BINGO</h1>
          <p id="event">{config.event || ''}</p>
          <div id="status">{connection}</div>
        </div>
        <small className="credit maker">Board designed and created by Nella Love</small>
      </header>

      <nav className="teams" id="teams" aria-label="Choose your team" ref={teamsNav}>
        {config.teams.map((t, i) => (
          <button
            key={i}
            className="chip"
            style={{ '--c': cleanColor(t.color) }}
            data-t={i}
            aria-pressed={i === team ? 'true' : 'false'}
            onClick={() => chooseTeam(i)}
          >
            <TeamHelm color={cleanColor(t.color)} symbol={symbolOf(i)} />
            {t.name}
            {t.pw && !unlocked(i) && (
              <svg aria-label="locked">
                <use href="#i-lock" />
              </svg>
            )}
          </button>
        ))}
      </nav>
      <div style={{ textAlign: 'center', margin: '-4px 0 10px' }}>
        <button
          className="symb"
          type="button"
          id="symB"
          data-symfor="t"
          hidden={!(symbolsShown && team >= 0)}
          onClick={() => setDialog('symbol')}
        >
          {team >= 0 && (
            <TeamHelm color={cleanColor(config.teams[team].color)} symbol={symbolOf(team)} />
          )}
          Change team icon
        </button>
      </div>
      <p className="hint" id="hint">
        {hint}
      </p>

      <main>
        <section aria-label="Bingo board" style={{ position: 'relative' }}>
          <BingoBoard
            ref={board}
            config={config}
            layout={layout}
            marks={marks}
            team={team}
            score={score}
            editing={editing}
            lastStamp={lastStamp}
            symbolOf={symbolOf}
            onTile={clickTile}
          />
          <div className="bfx" id="bfx" aria-hidden="true" ref={fx} />
          <div className="sr" id="bfxSay" role="status" aria-live="polite">
            {spoken}
          </div>
          <p className="sample">
            The board shows 25 of the 64 boss tiles. “Edit board” shows all 64 so you can rename a
            tile, change its icon or set its drops. “Randomise board” picks a new 25, keeping each
            row&apos;s difficulty.
          </p>
        </section>

        <aside>
          <h2>Leaderboard</h2>
          <ol className={'lb' + (standings.length > 8 ? ' many' : '')} id="lb">
            {standings.map((r, k) => (
              <li key={r.i} className={k === 0 && r.pts > 1 ? 'lead' : ''}>
                <span className="rk">{k + 1}</span>
                <Swatch color={cleanColor(r.t.color)} symbol={symbolOf(r.i)} />
                <span className="nm">
                  {r.t.name}
                  <small>
                    {r.tiles} tile{r.tiles === 1 ? '' : 's'} · {r.bingos} bingo
                    {r.bingos === 1 ? '' : 's'}
                  </small>
                </span>
                <span className="pt">{formatPoints(r.pts)}</span>
              </li>
            ))}
          </ol>
          <p className="rules">
            Tiles in the top row are worth 1 point, and each row down is worth 1.5 more (up to 11.5
            on the bottom row). +5 for each full row, column or diagonal.
          </p>
          <p className="adminnote" id="adminNote" hidden={isAdmin}>
            Board, team and reset controls are for admins only.
          </p>
          <div className="tools" id="tools" hidden={!isAdmin}>
            <button
              className="btn"
              id="editBtn"
              aria-pressed={editing ? 'true' : 'false'}
              onClick={() => {
                if (!editing && !adminOnly()) return
                setEditing(!editing)
              }}
            >
              {editing ? 'Done editing' : 'Edit board'}
            </button>
            <button
              className="btn gold"
              id="shuffleBtn"
              onClick={() => adminOnly() && setDialog('shuffle')}
            >
              Randomise board
            </button>
            <button className="btn" id="teamsBtn" onClick={() => adminOnly() && setDialog('teams')}>
              Edit teams
            </button>
            <button className="btn" id="liveBtn" onClick={() => adminOnly() && setDialog('live')}>
              {on ? 'Stop event' : 'Start event'}
            </button>
            <button
              className="btn danger"
              id="resetBtn"
              onClick={() => adminOnly() && setDialog('reset')}
            >
              Reset marks
            </button>
          </div>
          <p id="msg" role="status">
            {message}
          </p>
          <h2 className="feedh">Recent drops</h2>
          <ol className="feed" id="feed">
            {feed.length ? (
              feed.map(({ k, v, tm, tl }) => (
                <li key={k}>
                  <img src={siteAsset(`icons/${tl.icons[0]}.png`)} alt="" />
                  <div>
                    <b style={{ '--c': cleanColor(tm.color) }}>{tm.name}</b> <span>{tl.label}</span>
                    <br />
                    {v.drop}
                  </div>
                </li>
              ))
            ) : (
              <li className="empty">No drops logged yet.</li>
            )}
          </ol>
        </aside>
      </main>

      <UnlockDialog
        ids="pw"
        game="bingo"
        look={UNLOCK_LOOKS.bingo}
        target={
          dialog?.unlock != null
            ? {
                index: dialog.unlock,
                name: config.teams[dialog.unlock]?.name,
                hash: config.teams[dialog.unlock]?.pw,
              }
            : null
        }
        onClose={() => setDialog(null)}
        onUnlocked={(t) => {
          setDialog(null)
          selectTeam(t)
        }}
      />
      <DropDialog
        drop={dialog?.drop || null}
        onClose={() => setDialog(null)}
        onPick={(drop) => stamp(dialog.drop.tile, drop)}
      />
      <TileDialog
        edit={
          dialog?.tile != null && editing
            ? { index: dialog.tile, tile: config.tiles[dialog.tile] }
            : null
        }
        onClose={() => setDialog(null)}
        onSave={(tile) => {
          const tiles = [...config.tiles]
          tiles[dialog.tile] = tile
          saveConfig({ ...config, tiles })
        }}
      />
      <TeamsDialog
        open={dialog === 'teams' && isAdmin}
        config={config}
        onClose={() => setDialog(null)}
        onError={setMessage}
        onSave={(changes) => saveConfig({ ...config, ...changes })}
      />
      <AskDialog
        id="shufDlg"
        open={dialog === 'shuffle' && isAdmin}
        onClose={() => setDialog(null)}
        onYes={() => {
          setEditing(false)
          saveConfig({ ...config, layout: randomLayout() })
        }}
        row={{ justifyContent: 'flex-end' }}
        no="Cancel"
        yes="Randomise"
        yesClass="gold"
      >
        <h3>Randomise the bingo board?</h3>
        <p>
          Picks 25 new tiles for the 5×5 board from all 64. Each row keeps its difficulty: row 1
          uses the easiest tiles, row 5 the hardest, and every tile keeps its points. Marks on tiles
          that leave the board stop counting, so press Reset marks first if the event hasn&apos;t
          started.
        </p>
      </AskDialog>
      <AskDialog
        id="confirmDlg"
        open={dialog === 'reset' && isAdmin}
        onClose={() => setDialog(null)}
        onYes={resetMarks}
        no="Keep marks"
        yes="Reset"
        yesClass="danger"
      >
        <h3>Reset all marks?</h3>
        <p>This clears every team&apos;s stamped tiles. The board and teams stay.</p>
      </AskDialog>
      <BingoLiveDialog
        open={dialog === 'live' && isAdmin}
        on={on}
        onClose={() => setDialog(null)}
        onYes={() => saveConfig({ ...config, live: !on })}
      />
      <SymbolPicker
        target={
          dialog === 'symbol' && team >= 0
            ? {
                key: 't' + team,
                name: config.teams[team].name,
                color: cleanColor(config.teams[team].color),
                current: symbolOf(team),
              }
            : null
        }
        onClose={() => setDialog(null)}
      />
    </div>
  )
}

/** The leaderboard's colour swatch: a helm in a <span class="sw helm">. */
function Swatch({ color, symbol }) {
  const shown = useClanSymbolsShown() && symbol
  const style = { '--c': color }
  if (shown) style['--s'] = `url('${clanSymbolUrl(symbol)}')`
  return <span className="sw helm" style={style} data-sym={shown ? '' : undefined} />
}
