// Excel files for the Rank tracker. The SheetJS library is loaded from cdnjs, only when someone
// exports or imports.
const XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

let loading = null

/** The SheetJS library (window.XLSX). Rejects if it can't be loaded. */
export function loadXlsx() {
  if (window.XLSX) return Promise.resolve(window.XLSX)
  loading ||= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = XLSX_URL
    script.onload = () => (window.XLSX ? resolve(window.XLSX) : reject(new Error('No XLSX')))
    script.onerror = () => {
      loading = null
      script.remove()
      reject(new Error('XLSX did not load'))
    }
    document.head.appendChild(script)
  })
  return loading
}

/** One sheet called `sheetName` with these rows, as an .xlsx file. */
export function xlsxBlob(X, rows, sheetName) {
  const book = X.utils.book_new()
  X.utils.book_append_sheet(book, X.utils.json_to_sheet(rows), sheetName)
  return new Blob([X.write(book, { type: 'array', bookType: 'xlsx' })], { type: XLSX_TYPE })
}

/** The first sheet of an Excel file as rows keyed by its header row. */
export async function readXlsx(X, file) {
  const book = X.read(await file.arrayBuffer(), { type: 'array' })
  return X.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { defval: '' })
}

/** Saves a file to the visitor's downloads. */
export function downloadFile(filename, blob) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
