// React access to the data. Wrap the app in <StoreContext.Provider value={store}>, then:
//   const config = useDoc('board/config', cleanBoardConfig)
//   const marks = useCollection('marks', cleanMarks)
// Components re-render when their data changes, including changes from other visitors.
import { createContext, useContext, useMemo, useSyncExternalStore } from 'react'

export const StoreContext = createContext(null)

/** Where the data comes from: { kind: "local" | "live", client } (client is null for the local copy). */
export const SourceContext = createContext({ kind: 'local', client: null })
export const useDataSource = () => useContext(SourceContext)

export function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore: no store. Wrap the app in <StoreContext.Provider>.')
  return store
}

/** "loading", "ready" or "error". */
export function useStoreStatus() {
  const store = useStore()
  const read = () => store.status
  return useSyncExternalStore(store.subscribe, read, read)
}

/** A document, passed through `clean` (a function from schema.js). Missing documents are undefined. */
export function useDoc(path, clean) {
  const store = useStore()
  const read = () => store.get(path)
  const data = useSyncExternalStore(store.subscribe, read, read)
  return useMemo(() => (clean ? clean(data) : data), [data, clean])
}

/** A collection's documents ([{ id, path, data }]), passed through `clean` if given. */
export function useCollection(collection, clean) {
  const store = useStore()
  const read = () => store.list(collection)
  const docs = useSyncExternalStore(store.subscribe, read, read)
  return useMemo(() => (clean ? clean(docs) : docs), [docs, clean])
}
