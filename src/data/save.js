/**
 * Saves a document. The store shows the change at once and undoes it if the database refuses;
 * this returns false in that case instead of throwing, for pages that only need to know.
 */
export async function saveDoc(store, path, data) {
  try {
    await store.set(path, data)
    return true
  } catch {
    return false
  }
}
