import { useCallback, useEffect, useMemo, useState } from "react"
import { AuthContext } from "@/context/AuthContext"
import { apiFetch, ApiError, TOKEN_KEY, SESSION_EXPIRED_EVENT } from "@/lib/api"

/**
 * Keeps track of the logged-in user for the whole app.
 * The login token is saved in localStorage, so you stay logged in after a refresh
 * (until the token expires after 24 hours or you log out).
 */
export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // true while we check a saved token on page load
  const [isLoading, setIsLoading] = useState(() => !!localStorage.getItem(TOKEN_KEY))

  // On page load: if a token was saved, ask the backend who it belongs to.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return
    let cancelled = false
    apiFetch("/auth/me")
      .then((me) => { if (!cancelled) setUser(me) })
      .catch((err) => {
        // Token expired or invalid: forget it. (If the server is just down, keep it for next time.)
        if (err instanceof ApiError && err.status === 401) localStorage.removeItem(TOKEN_KEY)
      })
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [])

  // Any request that finds the login expired logs you out here too
  useEffect(() => {
    const handleExpired = () => setUser(null)
    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired)
  }, [])

  const login = useCallback(async (usernameOrEmail, password) => {
    const data = await apiFetch("/auth/login", {
      method: "POST",
      body: { username: usernameOrEmail.trim(), password },
    })
    localStorage.setItem(TOKEN_KEY, data.access_token)
    setUser(data.user)
    return data.user
  }, [])

  // Creates the account, then logs straight in.
  const register = useCallback(async ({ username, email, password, role }) => {
    await apiFetch("/auth/register", {
      method: "POST",
      body: { username: username.trim(), email: email.trim(), password, role },
    })
    return login(username, password)
  }, [login])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, isLoading, login, register, logout }),
    [user, isLoading, login, register, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
