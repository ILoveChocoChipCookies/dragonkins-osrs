// Team and player icons (OSRS clan symbols), chosen by each team and stored in teamicons/*.
// The pictures come from the OSRS Wiki. The icons are left out if the Wiki can't be reached.
import { useSyncExternalStore } from 'react'
import { CLAN_SYMBOLS, clanSymbolUrl } from '../game/clan.js'

let wikiReachable = true
const listeners = new Set()
if (typeof Image !== 'undefined') {
  const probe = new Image()
  probe.onerror = () => {
    wikiReachable = false
    listeners.forEach((listener) => listener())
  }
  probe.src = clanSymbolUrl('Skull')
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** False once the clan symbol pictures turned out to be unreachable. */
export const useClanSymbolsShown = () =>
  useSyncExternalStore(
    subscribe,
    () => wikiReachable,
    () => wikiReachable,
  )

/**
 * The clan symbol chosen for a key, or "". Keys in teamicons: "t3" for bingo team 3, "p3" for
 * Nella Says player 3, "r3" for Tile Race player 3 (the race uses "t" keys when it races the
 * bingo teams).
 */
export const symbolFor = (icons, key) => (CLAN_SYMBOLS.includes(icons?.[key]) ? icons[key] : '')
