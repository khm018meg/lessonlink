// Stores lesson recordings in the browser's built-in database (IndexedDB).
// localStorage only holds a few MB of text, but IndexedDB can hold large audio files.
// Recordings stay on this computer, in this browser, until they're deleted.

const DB_NAME = "lessonlink"
const STORE = "recordings"

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run(mode, action) {
  const db = await openDb()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      const request = action(tx.objectStore(STORE))
      tx.oncomplete = () => resolve(request?.result)
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

/** Saves an audio Blob under the given id. */
export function saveAudio(id, blob) {
  return run("readwrite", (store) => store.put(blob, id))
}

/** Returns the audio Blob for this id, or undefined if there isn't one. */
export function getAudio(id) {
  return run("readonly", (store) => store.get(id))
}

/** Deletes the audio for this id (does nothing if it doesn't exist). */
export function deleteAudio(id) {
  return run("readwrite", (store) => store.delete(id))
}

/** Turns seconds into "4:05" or "1:02:09". */
export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, "0")
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`
}
