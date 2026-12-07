// The site's stylesheets (public/css/), in load order. All of them are global and the order
// matters. They're linked at run time rather than imported, so the image paths
// inside them (../images/…) keep pointing at public/images/.
import { siteAsset } from './siteAssets.js'

export const SITE_STYLES = [
  'base',
  'site',
  'home',
  'billionaire',
  'calendar',
  'leaderboards',
  'discord',
  'support',
  'events',
  'race',
  'members',
  'ranks',
  'says',
  'bingo',
  'dialogs',
].map((name) => `css/${name}.css`)

/** Adds the stylesheets to the page. Resolves once they have all loaded (or failed). */
export function loadSiteStyles(doc = document) {
  return Promise.all(
    SITE_STYLES.map(
      (path) =>
        new Promise((resolve) => {
          const link = doc.createElement('link')
          link.rel = 'stylesheet'
          link.href = siteAsset(path)
          link.onload = link.onerror = resolve
          doc.head.append(link)
        }),
    ),
  )
}
