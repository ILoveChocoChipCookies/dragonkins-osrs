import { clanSymbolUrl } from '../game/clan.js'
import { useClanSymbolsShown } from '../lib/clanSymbols.js'

/**
 * The helmet badge drawn in a team's colour, with its clan symbol if it chose one. Other props
 * (className, title, data-*) go to the <i>.
 */
export default function TeamHelm({ color, symbol = '', className = '', style, ...props }) {
  const shown = useClanSymbolsShown() && symbol
  const css = { '--c': color, ...style }
  if (shown) css['--s'] = `url('${clanSymbolUrl(symbol)}')`
  return (
    <i
      className={'helm' + (className ? ' ' + className : '')}
      style={css}
      data-sym={shown ? '' : undefined}
      {...props}
    />
  )
}
