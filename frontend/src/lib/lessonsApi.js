// Everything the frontend does with lessons goes through these functions.
// Lessons and recordings are stored by the backend, per logged-in user.
import { apiFetch, apiFetchBlob, apiUpload } from "@/lib/api"

const EXTENSIONS = { "audio/webm": "webm", "audio/mp4": "m4a", "audio/ogg": "ogg", "audio/mpeg": "mp3", "audio/wav": "wav" }

export const listLessons = () => apiFetch("/lessons")

export const createLesson = (lesson) => apiFetch("/lessons", { method: "POST", body: lesson })

export const deleteLesson = (id) => apiFetch(`/lessons/${id}`, { method: "DELETE" })

/** Uploads the recording for a lesson. onProgress gets 0..1. Returns the updated lesson. */
export function uploadLessonAudio(id, blob, onProgress) {
  const ext = EXTENSIONS[(blob.type || "").split(";")[0]] || "webm"
  return apiUpload(`/lessons/${id}/audio`, blob, { fileName: `recording.${ext}`, onProgress })
}

/** Downloads a lesson's recording as a Blob. */
export const getLessonAudio = (id) => apiFetchBlob(`/lessons/${id}/audio`)

/** Turns seconds into "4:05" or "1:02:09". */
export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, "0")
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`
}

/** Turns a lesson date like "2026-12-13" into "13 Dec 2026". */
export function formatLessonDate(date) {
  if (!date) return ""
  const d = new Date(`${date}T00:00:00`)
  return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
}

export const getLesson = (id) => apiFetch(`/lessons/${id}`)

/** Starts making (or re-making) AI notes for a lesson. Returns the lesson with processingStatus "queued". */
export const generateNotes = (id) => apiFetch(`/lessons/${id}/notes`, { method: "POST" })

/** { mode: "real" | "test" | "off" } */
export const getAiStatus = () => apiFetch("/ai/status")

// While notes are being made, a lesson's processingStatus is one of these
export const NOTES_BUSY_STATUSES = ["queued", "transcribing", "writing_notes"]
export const isNotesBusy = (lesson) => NOTES_BUSY_STATUSES.includes(lesson?.processingStatus)
export const hasNotes = (lesson) => !!(lesson?.summary && lesson?.cornellNotes)

export const NOTES_STEP_LABELS = {
  queued: "Getting ready…",
  transcribing: "Transcribing the recording…",
  writing_notes: "Writing notes, flashcards and quiz…",
}
