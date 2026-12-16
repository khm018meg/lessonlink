import { useContext } from "react"
import { AuthContext } from "@/context/AuthContext"

/**
 * Use in any component to get the logged-in user and the login/logout functions:
 *   const { user, login, register, logout } = useAuth()
 */
export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error("useAuth must be used inside <AuthProvider>")
  return auth
}
