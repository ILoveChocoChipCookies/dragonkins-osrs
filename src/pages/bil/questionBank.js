// The Billionaire question bank (data/bil-bank.json, about 2,000 questions from OSRS Wiki facts).
// It is fetched once, when someone first opens the page.
import { cleanQuestionBank } from '../../game/billionaire.js'
import { siteAsset } from '../../lib/siteAssets.js'

let bank = null
let loading = null

/** The bank if it has loaded, otherwise null. */
export const loadedBank = () => bank

/** Loads the bank. Resolves to the questions, or null if they didn't load (a later call retries). */
export function loadBank() {
  if (!loading) {
    loading = fetch(siteAsset('data/bil-bank.json'))
      .then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        return r.json()
      })
      .then((b) => {
        bank = cleanQuestionBank(b)
        return bank
      })
      .catch(() => {
        loading = null
        return null
      })
  }
  return loading
}
