// Talks to the FastAPI backend. In development, Vite forwards /api/... to http://127.0.0.1:8000
// (see the "proxy" setting in vite.config.js), so no full URLs are needed here.

export const TOKEN_KEY = "lessonlink_token"

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

// FastAPI sends errors as {"detail": "..."} or, for invalid input, {"detail": [{msg: "..."}, ...]}
function readErrorMessage(data, status) {
  const detail = data?.detail
  if (typeof detail === "string") return detail
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d) => d.msg?.replace(/^Value error, /, "")).filter(Boolean).join(". ")
  }
  if (status >= 500) return "The server had a problem. Try again in a moment."
  return "Something went wrong. Please try again."
}

// A request sent with a saved token got 401: the login has expired or is invalid.
// Forget the token and tell AuthProvider (which logs you out, so members-only pages go to Log in).
export const SESSION_EXPIRED_EVENT = "lessonlink-session-expired"
const SESSION_EXPIRED_MESSAGE = "Your login has expired. Please log in again."

function isSessionExpired(status, sentToken, path) {
  return status === 401 && sentToken && !path.startsWith("/auth/login")
}

function endSession() {
  localStorage.removeItem(TOKEN_KEY)
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
}

/**
 * Sends a request to the backend and returns the JSON response.
 * Automatically adds the login token if there is one. Throws ApiError on failure.
 */
export async function apiFetch(path, { method = "GET", body, headers = {} } = {}) {
  const token = localStorage.getItem(TOKEN_KEY)
  let response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError("Can't reach LessonLink right now. Check your connection and try again.", 0)
  }

  // Vite answers with 502/504 or HTML when the backend isn't running
  const isJson = response.headers.get("content-type")?.includes("application/json")
  if (!isJson && !response.ok && response.status >= 500) {
    throw new ApiError("Can't reach LessonLink right now. Check your connection and try again.", response.status)
  }

  const data = isJson ? await response.json() : null
  if (isSessionExpired(response.status, token, path)) {
    endSession()
    throw new ApiError(SESSION_EXPIRED_MESSAGE, 401)
  }
  if (!response.ok) throw new ApiError(readErrorMessage(data, response.status), response.status)
  return data
}

/**
 * Uploads a file as multipart form data (field name "file"), reporting progress.
 * onProgress receives a number from 0 to 1. Returns the JSON response.
 */
export function apiUpload(path, file, { method = "PUT", fileName = "recording", onProgress } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open(method, `/api${path}`)
    const token = localStorage.getItem(TOKEN_KEY)
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`)

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total)
    }
    xhr.onload = () => {
      let data = null
      try { data = JSON.parse(xhr.responseText) } catch { /* not JSON */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data)
      else if (isSessionExpired(xhr.status, token, path)) {
        endSession()
        reject(new ApiError(SESSION_EXPIRED_MESSAGE, 401))
      } else if (!data && xhr.status >= 500) reject(new ApiError("Can't reach LessonLink right now. Check your connection and try again.", xhr.status))
      else reject(new ApiError(readErrorMessage(data, xhr.status), xhr.status))
    }
    xhr.onerror = () => reject(new ApiError("The upload failed. Check your connection and try again.", 0))

    const form = new FormData()
    form.append("file", file, file.name || fileName)
    xhr.send(form)
  })
}

/** Downloads a file (e.g. a recording) as a Blob, with the login token attached. */
export async function apiFetchBlob(path) {
  const token = localStorage.getItem(TOKEN_KEY)
  let response
  try {
    response = await fetch(`/api${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  } catch {
    throw new ApiError("Can't reach LessonLink right now. Check your connection and try again.", 0)
  }
  if (isSessionExpired(response.status, token, path)) {
    endSession()
    throw new ApiError(SESSION_EXPIRED_MESSAGE, 401)
  }
  if (!response.ok) {
    const data = response.headers.get("content-type")?.includes("application/json") ? await response.json() : null
    throw new ApiError(readErrorMessage(data, response.status), response.status)
  }
  return response.blob()
}
