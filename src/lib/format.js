// Number formatting shared by several pages.

/** Points with at most one decimal: 5 → "5", 2.5 → "2.5". */
export const formatPoints = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1))

/** Short gold amounts: 12000 → "12K", 1500000 → "1.5M", 1e9 → "1B". */
export const formatGp = (n) =>
  n >= 1e9 ? n / 1e9 + 'B' : n >= 1e6 ? n / 1e6 + 'M' : n >= 1e3 ? n / 1e3 + 'K' : String(n)

/** Full gold amounts: 1500000 → "1,500,000 gp". */
export const formatGpLong = (n) => Math.round(n).toLocaleString('en-US') + ' gp'

/** Big numbers in a short form: 1234 → "1.23K", 2500000 → "2.5M", 3.2e9 → "3.20B". */
export const formatShort = (n) =>
  n >= 1e9
    ? (n / 1e9).toFixed(n >= 1e11 ? 1 : 2) + 'B'
    : n >= 1e6
      ? (n / 1e6).toFixed(1) + 'M'
      : n >= 1e3
        ? (n / 1e3).toFixed(n < 1e5 ? 2 : 0) + 'K'
        : Math.round(n).toLocaleString()

/** A number with thousands separators, or "–" for 0 or nothing. */
export const formatCount = (n, decimals = 0) =>
  n ? Number(n).toLocaleString(undefined, { maximumFractionDigits: decimals }) : '–'
