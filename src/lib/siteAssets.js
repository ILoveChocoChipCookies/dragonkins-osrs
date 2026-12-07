/**
 * Address of a file in public/, such as `images/bg2.jpg` or `icons/b18.png`. Files in public/ are
 * copied to the site as they are, at the site root. Use this helper instead of writing '/images/…'
 * by hand, so the paths stay easy to find.
 * @param {string} path  path inside public/, without a leading slash
 * @returns {string}
 */
export function siteAsset(path) {
  return `/${path.replace(/^\/+/, '')}`
}
