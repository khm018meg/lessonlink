// The subjects a user studies, and the course material (textbook, slides, notes) for each.
import { apiFetch, apiUpload } from "@/lib/api"

export const listSubjects = () => apiFetch("/subjects")

export const createSubject = (name) => apiFetch("/subjects", { method: "POST", body: { name } })

export const renameSubject = (id, name) => apiFetch(`/subjects/${id}`, { method: "PATCH", body: { name } })

export const deleteSubject = (id) => apiFetch(`/subjects/${id}`, { method: "DELETE" })

/** Uploads a PDF or .txt/.md file to a subject. onProgress gets 0..1. Returns the material. */
export const uploadMaterial = (subjectId, file, onProgress) =>
  apiUpload(`/subjects/${subjectId}/materials`, file, { method: "POST", onProgress })

export const deleteMaterial = (subjectId, materialId) =>
  apiFetch(`/subjects/${subjectId}/materials/${materialId}`, { method: "DELETE" })

// Remembers (in this browser) that someone chose "Skip for now" on the welcome page
const skipKey = (userId) => `lessonlink_skip_welcome_${userId}`
export const skipWelcome = (userId) => { try { localStorage.setItem(skipKey(userId), "1") } catch { /* storage off */ } }
export const hasSkippedWelcome = (userId) => { try { return localStorage.getItem(skipKey(userId)) === "1" } catch { return false } }

export const SUGGESTED_SUBJECTS = [
  "Mathematics", "Physics", "Chemistry", "Biology", "Computer Science",
  "English", "Literature", "History", "Geography", "Economics",
  "Business", "Psychology", "Art", "Music", "Philosophy", "Languages",
]
