import { createContext } from "react"

// Holds who is logged in, shared with every page. Filled in by AuthProvider.
export const AuthContext = createContext(null)
