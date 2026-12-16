import { Link, useNavigate } from "react-router-dom"
import { BookOpen, LogIn, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"

/**
 * The account area for page headers:
 * - logged out: a "Log in" button
 * - logged in:  your initial + name (jumps to your lessons) and a "Log out" button
 */
export default function HeaderAccount() {
  const { user, isLoading, logout } = useAuth()
  const navigate = useNavigate()

  // While a saved login is being checked, show nothing (avoids "Log in" flashing up)
  if (isLoading) return <div className="w-20" aria-hidden />

  if (!user) {
    return (
      <Button asChild variant="ghost" size="sm" className="gap-1.5">
        <Link to="/login">
          <LogIn className="h-4 w-4" />
          <span>Log in</span>
        </Link>
      </Button>
    )
  }

  const handleLogout = () => {
    logout()
    navigate("/", { replace: true })
  }

  return (
    <div className="flex items-center gap-1">
      <Link
        to="/#lessons"
        title={`${user.username} (${user.email}): go to my lessons`}
        className="flex items-center gap-2 rounded-full pl-1 pr-2.5 py-1 hover:bg-muted transition-colors"
      >
        <span className="h-7 w-7 rounded-full bg-gradient-to-br from-violet-600 to-sky-500 text-white text-xs font-bold flex items-center justify-center">
          {user.username.charAt(0).toUpperCase()}
        </span>
        <span className="hidden xl:inline text-sm font-semibold text-foreground max-w-[10rem] truncate">
          {user.username}
        </span>
      </Link>
      {/* On phones these two live in the header's menu instead */}
      <Button asChild variant="ghost" size="sm" className="hidden md:inline-flex gap-1.5 text-muted-foreground hover:text-foreground" title="My subjects" aria-label="My subjects">
        <Link to="/subjects">
          <BookOpen className="h-4 w-4" />
          <span className="hidden xl:inline">My subjects</span>
        </Link>
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleLogout}
        className="hidden md:inline-flex gap-1.5 text-muted-foreground hover:text-foreground"
        title="Log out"
        aria-label="Log out"
      >
        <LogOut className="h-4 w-4" />
        <span className="hidden sm:inline">Log out</span>
      </Button>
    </div>
  )
}
