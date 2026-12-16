import { useState } from "react"
import { Link, Outlet, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Sparkles, Mic, BookOpen, Layers, HelpCircle, Menu, X, LogOut } from "lucide-react"
import HeaderAccount from "@/components/auth/HeaderAccount"
import { useAuth } from "@/hooks/useAuth"
import logo from "@/assets/lessonlink-logo.svg"

const NAV_LINKS = [
  { href: "#lessons", label: "Recorded Lessons", Icon: BookOpen },
  { href: "#note-types", label: "Note Types", Icon: Layers },
  { href: "#how-it-works", label: "How It Works", Icon: HelpCircle },
]

export default function PublicLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false) // phone-size menu

  const handleOpenRecorder = () => {
    window.dispatchEvent(new CustomEvent("open-recorder"))
  }

  const handleLogout = () => {
    setMenuOpen(false)
    logout()
    navigate("/", { replace: true })
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col antialiased selection:bg-primary/10 selection:text-primary">
      {/* Public Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/85 backdrop-blur-md transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo & Brand */}
          <Link
            to="/"
            className="flex items-center gap-2.5 shrink-0 font-bold tracking-tight text-lg hover:opacity-90 transition-opacity"
          >
            {/* Same logo as Log in, Welcome, My subjects and the report */}
            <img src={logo} alt="LessonLink" className="h-8" />
            <span className="text-[11px] text-muted-foreground font-normal leading-tight hidden xl:inline max-w-[7rem]">
              Record • Summarise • Master Any Lesson
            </span>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-4 xl:gap-6 whitespace-nowrap text-sm font-medium text-muted-foreground">
            {NAV_LINKS.map(({ href, label, Icon }) => (
              <a key={href} href={href} title={label} aria-label={label} className="hover:text-foreground transition-colors flex items-center gap-1.5">
                <Icon className="h-4 w-4" />
                <span className="hidden lg:inline">{label}</span>
              </a>
            ))}
          </nav>

          <HeaderAccount />
          {/* Header Action Buttons */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              onClick={handleOpenRecorder}
              variant="default"
              size="sm"
              aria-label="Record Lesson"
              className="gap-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white shadow-sm shadow-rose-500/25 transition-all active:scale-[0.98]"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
              </span>
              <Mic className="h-3.5 w-3.5" />
              <span className="hidden sm:inline font-semibold">Record Lesson</span>
            </Button>
            {/* Menu button (phones and small tablets only) */}
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className="md:hidden p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Phone-size menu: the page links plus, when logged in, My subjects and Log out */}
        {menuOpen && (
          <nav id="mobile-menu" className="md:hidden border-t border-border/60 bg-background px-4 py-2 text-sm font-medium">
            {NAV_LINKS.map(({ href, label, Icon }) => (
              <a
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 px-2 py-3 rounded-lg text-foreground hover:bg-muted"
              >
                <Icon className="h-4 w-4 text-muted-foreground" />
                {label}
              </a>
            ))}
            {user && (
              <>
                <Link
                  to="/subjects"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 px-2 py-3 rounded-lg text-foreground hover:bg-muted border-t border-border/60"
                >
                  <BookOpen className="h-4 w-4 text-muted-foreground" />
                  My subjects
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-2 py-3 rounded-lg text-foreground hover:bg-muted"
                >
                  <LogOut className="h-4 w-4 text-muted-foreground" />
                  Log out ({user.username})
                </button>
              </>
            )}
          </nav>
        )}
      </header>

      {/* Main Content Area - Full width */}
      <main className="flex-1 w-full">
        <Outlet />
      </main>

      {/* Public Footer */}
      <footer className="w-full border-t border-border/60 bg-muted/20 py-10 text-sm text-muted-foreground">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-border/40">
            <div className="space-y-3 md:col-span-1">
              <img src={logo} alt="LessonLink" className="h-7" />
              <p className="text-xs text-muted-foreground leading-relaxed">
                Turn any lesson or audio recording into structured Cornell notes, flashcards, executive summaries, and practice quizzes.
              </p>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-3">AI Note Types</h4>
              <ul className="space-y-2 text-xs">
                <li>Cornell Method Notes</li>
                <li>Executive Summaries</li>
                <li>Active Recall Flashcards</li>
                <li>Exam Practice Quizzes</li>
                <li>Key Concepts</li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-3">Recording Capabilities</h4>
              <ul className="space-y-2 text-xs">
                <li>Live Classroom Microphone</li>
                <li>Online Meeting & Screen Audio</li>
                <li>Audio File Upload (MP3, WAV, M4A)</li>
                <li>Whisper Multi-language Transcription</li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground mb-3">Platform</h4>
              <ul className="space-y-2 text-xs">
                <li>Export to Markdown</li>
                <li>Printable Lesson Reports</li>
                <li>Subjects & Textbook PDFs</li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <p>© {new Date().getFullYear()} LessonLink. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-medium">
                <Sparkles className="h-3 w-3" /> Powered by Advanced AI
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
