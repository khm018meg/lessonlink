import { useState, useEffect } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import {
  Mic,
  Play,
  Pause,
  Plus,
  Search,
  BookOpen,
  Sparkles,
  ArrowRight,
  Clock,
  Layers,
  HelpCircle,
  FileText,
  Trash2,
  Filter,
  CheckCircle2,
  Calendar,
  User,
  Volume2,
  ChevronRight,
  Loader2,
  AlertCircle,
  LogIn,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { confirmDialog } from "@/lib/confirmDialog"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import RecordLessonModal from "@/components/lessons/RecordLessonModal"
import LessonViewerModal from "@/components/lessons/LessonViewerModal"
import NoteFormatsShowcase from "@/components/lessons/NoteFormatsShowcase"
import AudioPlayer from "@/components/lessons/AudioPlayer"
import { useAuth } from "@/hooks/useAuth"
import { listLessons, deleteLesson, isNotesBusy, formatLessonDate } from "@/lib/lessonsApi"
import { NotesStatusBadge } from "@/components/lessons/NotesStatus"
import { listSubjects } from "@/lib/subjectsApi"

const REFRESH_WHILE_PROCESSING_MS = 4000


// Shown on Log in when a logged-out visitor presses Record Lesson
const RECORD_LOGIN_MESSAGE = "Log in to record a lesson. Your recordings are saved to your account."

export default function LandingPage() {
  const { user, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // The logged-in user's lessons, loaded from the backend
  const [library, setLibrary] = useState({ userId: null, items: [], error: null })
  const [reloadKey, setReloadKey] = useState(0)

  // Modal states
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false)
  // Opened straight away when coming from a report page's "Open the lesson"
  const [selectedLessonId, setSelectedLessonId] = useState(() => location.state?.openLessonId ?? null)

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedSubject, setSelectedSubject] = useState("All")

  // Which lesson card is showing its audio player
  const [playingLessonId, setPlayingLessonId] = useState(null)

  // The logged-in user's subjects (for the recorder and the filters)
  const [subjectList, setSubjectList] = useState({ userId: null, items: [] })
  useEffect(() => {
    if (!user) return
    let cancelled = false
    listSubjects()
      .then((items) => { if (!cancelled) setSubjectList({ userId: user.id, items }) })
      .catch(() => { if (!cancelled) setSubjectList({ userId: user.id, items: [] }) })
    return () => { cancelled = true }
  }, [user])
  const subjects = user && subjectList.userId === user.id ? subjectList.items : []
  const noSubjectsYet = !!user && subjectList.userId === user.id && subjects.length === 0
  // Filter pills: your subjects, plus any other subject names your lessons have
  const subjectFilters = ["All", ...new Set([...subjects.map((s) => s.name), ...library.items.map((l) => l.subject)])]

  // Load lessons whenever someone logs in (or after "Try again")
  useEffect(() => {
    if (!user) return
    let cancelled = false
    listLessons()
      .then((items) => { if (!cancelled) setLibrary({ userId: user.id, items, error: null }) })
      .catch((err) => { if (!cancelled) setLibrary({ userId: user.id, items: [], error: err.message }) })
    return () => { cancelled = true }
  }, [user, reloadKey])

  const lessons = user && library.userId === user.id ? library.items : []
  // The open lesson always comes from the latest list, so new notes show up in it automatically
  const selectedLesson = lessons.find((l) => l.id === selectedLessonId) || null
  const anyProcessing = lessons.some(isNotesBusy)

  // While any lesson's notes are being made, check for updates every few seconds
  useEffect(() => {
    if (!user || !anyProcessing) return
    const timer = setInterval(() => {
      listLessons()
        .then((items) => setLibrary((lib) => (lib.userId === user.id ? { ...lib, items, error: null } : lib)))
        .catch(() => {}) // a missed check is fine; the next one will try again
    }, REFRESH_WHILE_PROCESSING_MS)
    return () => clearInterval(timer)
  }, [user, anyProcessing])
  const isLibraryLoading = authLoading || (!!user && library.userId !== user.id)

  // Links like "My lessons" go to /#lessons from other pages: scroll there once the library has loaded
  useEffect(() => {
    if (!location.hash || isLibraryLoading) return
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "smooth" })
  }, [location.hash, location.key, isLibraryLoading])
  const libraryError = user && library.userId === user.id ? library.error : null

  const retryLoading = () => {
    setLibrary({ userId: null, items: [], error: null })
    setReloadKey((k) => k + 1)
  }

  // Recording needs an account (lessons are saved to it). Logged out -> go to login first.
  const openRecorder = () => {
    if (user) setIsRecordModalOpen(true)
    else navigate("/login", { state: { from: location, message: RECORD_LOGIN_MESSAGE } })
  }

  // Listen for global navbar event 'open-recorder'
  useEffect(() => {
    const handleOpen = () => {
      if (user) setIsRecordModalOpen(true)
      else navigate("/login", { state: { from: location, message: RECORD_LOGIN_MESSAGE } })
    }
    window.addEventListener("open-recorder", handleOpen)
    return () => window.removeEventListener("open-recorder", handleOpen)
  }, [user, navigate, location])

  const handleLessonCreated = (newLesson) => {
    setLibrary((lib) => ({ ...lib, items: [newLesson, ...lib.items] }))
  }

  const handleLessonUpdated = (updated) => {
    setLibrary((lib) => ({ ...lib, items: lib.items.map((l) => (l.id === updated.id ? updated : l)) }))
  }

  const handleDeleteLesson = async (id, e) => {
    e.stopPropagation()
    const ok = await confirmDialog("Delete this lesson and its recording? This can't be undone.", {
      confirmLabel: "Delete lesson", danger: true,
    })
    if (!ok) return
    try {
      await deleteLesson(id)
    } catch (err) {
      await confirmDialog(`Couldn't delete the lesson: ${err.message}`, { confirmLabel: "OK", cancelLabel: null })
      return
    }
    setLibrary((lib) => ({ ...lib, items: lib.items.filter((l) => l.id !== id) }))
    if (playingLessonId === id) setPlayingLessonId(null)
    if (selectedLessonId === id) setSelectedLessonId(null)
  }

  // Filtered lessons
  const filteredLessons = lessons.filter((lesson) => {
    const matchesSubject = selectedSubject === "All" || lesson.subject === selectedSubject

    const query = searchQuery.toLowerCase().trim()
    const matchesQuery =
      !query ||
      lesson.title.toLowerCase().includes(query) ||
      lesson.subject.toLowerCase().includes(query) ||
      (lesson.professor && lesson.professor.toLowerCase().includes(query)) ||
      (lesson.summary?.headline && lesson.summary.headline.toLowerCase().includes(query))

    return matchesSubject && matchesQuery
  })

  const showAudioPlayer = (lessonId, e) => {
    e.stopPropagation()
    setPlayingLessonId(lessonId)
  }

  return (
    <div className="w-full flex flex-col items-center">
      {/* ===================== HERO SECTION ===================== */}
      <section className="w-full relative overflow-hidden bg-gradient-to-b from-indigo-50/50 via-background to-background dark:from-indigo-950/20 dark:via-background dark:to-background border-b border-border/50 py-16 sm:py-24">
        {/* Subtle background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-tr from-indigo-500/10 via-violet-500/10 to-transparent blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 text-center space-y-8">
          {/* Tagline Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-200 dark:border-indigo-800/80 bg-indigo-50/80 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold shadow-xs">
            <span className="flex h-2 w-2 rounded-full bg-indigo-600 animate-pulse" />
            <span>AI-Powered Lesson Recorder & Note Generator</span>
          </div>

          {/* Main Headline */}
          <div className="max-w-4xl mx-auto space-y-4">
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-foreground leading-[1.12]">
              Record Any Lesson.{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-600">
                Get Any Type of Notes You Like.
              </span>
            </h1>
            <p className="text-base sm:text-xl text-muted-foreground max-w-2xl mx-auto font-normal leading-relaxed">
              Capture in-person classes, online lessons, or uploaded recordings. In a minute or two, our AI summarises key takeaways and crafts Cornell notes, interactive flashcards, or practice quizzes.
            </p>
          </div>

          {/* Call-to-action buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Button
              size="lg"
              onClick={openRecorder}
              className="gap-2.5 h-12 px-6 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-semibold shadow-lg shadow-rose-500/25 transition-all hover:scale-105 active:scale-95 text-sm sm:text-base"
            >
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
              </span>
              <Mic className="h-4 w-4" />
              <span>Start Recording New Lesson</span>
            </Button>

            <Button
              asChild
              variant="outline"
              size="lg"
              className="gap-2 h-12 px-6 rounded-xl text-sm sm:text-base border-border hover:bg-muted font-medium"
            >
              <a href="#lessons">
                <BookOpen className="h-4 w-4 text-indigo-600" />
                <span>Browse Recorded Lessons ({lessons.length})</span>
              </a>
            </Button>
          </div>

          {/* Value Props Pills */}
          <div className="pt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto text-left">
            <div className="p-3.5 rounded-xl border border-border/80 bg-card/60 backdrop-blur-xs flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 flex items-center justify-center shrink-0">
                <Mic className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-foreground">Live Recording</div>
                <div className="text-[11px] text-muted-foreground leading-snug">Mic, Zoom, or audio file</div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-border/80 bg-card/60 backdrop-blur-xs flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 flex items-center justify-center shrink-0">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-foreground">AI Summaries</div>
                <div className="text-[11px] text-muted-foreground leading-snug">Key points at a glance</div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-border/80 bg-card/60 backdrop-blur-xs flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300 flex items-center justify-center shrink-0">
                <Layers className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-foreground">Any Note Format</div>
                <div className="text-[11px] text-muted-foreground leading-snug">Cornell, flashcards, quiz</div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-border/80 bg-card/60 backdrop-blur-xs flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-foreground">Exam Readiness</div>
                <div className="text-[11px] text-muted-foreground leading-snug">Flashcards & practice quizzes</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== PREVIOUS RECORDED LESSONS ===================== */}
      <section id="lessons" className="scroll-mt-20 w-full py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/60 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Badge variant="secondary" className="text-xs font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                Your Lesson Library
              </Badge>
              <span className="text-xs text-muted-foreground">
                {lessons.length} {lessons.length === 1 ? "lesson" : "lessons"} saved
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Previous Recorded Lessons
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Every lesson you record or upload is saved here so you can listen to it again.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              onClick={openRecorder}
              className="gap-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white shadow-sm shadow-rose-500/20"
            >
              <Plus className="h-4 w-4" />
              <span>Record New Lesson</span>
            </Button>

          </div>
        </div>

        {noSubjectsYet && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-indigo-200 bg-indigo-50/60 dark:border-indigo-900 dark:bg-indigo-950/30">
            <div>
              <p className="font-semibold text-sm text-foreground">Choose your subjects</p>
              <p className="text-xs text-muted-foreground">
                Pick what you study and add your textbook, so notes can point to the pages your teacher mentions.
              </p>
            </div>
            <Button asChild size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white shrink-0">
              <Link to="/welcome">Set up subjects</Link>
            </Button>
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3 rounded-2xl border border-border shadow-xs">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search by title, subject or teacher..."
              aria-label="Search lessons"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 border-0 bg-muted/40 focus-visible:ring-1"
            />
          </div>

          {/* Subject Pills (wrap onto more lines rather than hiding behind a sideways scroll) */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 sm:pt-0 sm:justify-end sm:max-w-[60%]">
            {subjectFilters.map((subj) => (
              <button
                key={subj}
                onClick={() => setSelectedSubject(subj)}
                aria-pressed={selectedSubject === subj}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  selectedSubject === subj
                    ? "bg-indigo-600 text-white"
                    : "bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {subj}
              </button>
            ))}
          </div>
        </div>

        {/* Lessons Cards Grid */}
        {!user && !authLoading ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-border bg-card space-y-4">
            <div className="h-12 w-12 rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300 flex items-center justify-center mx-auto">
              <LogIn className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-foreground">Log in to see your lessons</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Your recordings are saved to your account, so you can listen to them from any device.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <Button asChild variant="outline" size="sm">
                <Link to="/signup" state={{ from: location }}>Create account</Link>
              </Button>
              <Button asChild size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white">
                <Link to="/login" state={{ from: location }}>Log in</Link>
              </Button>
            </div>
          </div>
        ) : isLibraryLoading ? (
          <div className="p-12 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            Loading your lessons…
          </div>
        ) : libraryError ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-rose-200 dark:border-rose-900 bg-card space-y-3">
            <AlertCircle className="h-8 w-8 text-rose-500 mx-auto" />
            <p className="text-sm text-foreground">Couldn&apos;t load your lessons: {libraryError}</p>
            <Button variant="outline" size="sm" onClick={retryLoading}>Try again</Button>
          </div>
        ) : filteredLessons.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-5">
            {filteredLessons.map((lesson) => {
              const isPlaying = playingLessonId === lesson.id

              return (
                <div
                  key={lesson.id}
                  onClick={() => setSelectedLessonId(lesson.id)}
                  className="group relative rounded-2xl border border-border bg-card p-6 shadow-xs hover:shadow-lg hover:border-indigo-500/50 transition-all duration-200 cursor-pointer flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* Top Row: Subject & Meta */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="secondary"
                          className="font-semibold text-xs bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                        >
                          {lesson.subject}
                        </Badge>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {lesson.duration}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatLessonDate(lesson.date)}
                        </span>
                        <button
                          onClick={(e) => handleDeleteLesson(lesson.id, e)}
                          title="Delete lesson"
                          aria-label="Delete lesson"
                          // Always visible on touch screens; on mouse devices it appears on hover or keyboard focus
                          className="[@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-1 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 rounded transition-all"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Lesson Title */}
                    <div>
                      <h3 className="text-lg font-bold text-foreground group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {lesson.title}
                      </h3>
                      {lesson.professor && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                          <User className="h-3 w-3" />
                          {lesson.professor}
                        </p>
                      )}
                    </div>

                    {/* Audio: a real player, loaded only when you press play */}
                    {lesson.hasAudio ? (
                      isPlaying ? (
                        <AudioPlayer lessonId={lesson.id} title={lesson.title} autoPlay />
                      ) : (
                        <button
                          onClick={(e) => showAudioPlayer(lesson.id, e)}
                          className="w-full p-2.5 rounded-xl border border-border/60 bg-muted/20 hover:bg-muted/40 flex items-center gap-3 transition-colors text-left"
                        >
                          <span className="h-7 w-7 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
                            <Play className="h-3.5 w-3.5 ml-0.5" />
                          </span>
                          <span className="flex-1 text-xs font-medium text-foreground">Play recording</span>
                          <span className="text-[11px] font-mono text-muted-foreground shrink-0">{lesson.duration}</span>
                        </button>
                      )
                    ) : (
                      <div className="p-2.5 rounded-xl border border-border/60 bg-muted/20 text-xs text-muted-foreground">
                        No recording saved for this lesson.
                      </div>
                    )}

                    {/* AI Summary Excerpt (only once real AI notes exist) */}
                    {lesson.summary?.headline && (
                      <div className="p-3 rounded-xl bg-muted/20 border border-border/50 text-xs text-foreground/80 leading-relaxed">
                        <span className="font-semibold text-indigo-600 dark:text-indigo-400 block mb-0.5 flex items-center gap-1">
                          <Sparkles className="h-3 w-3" />
                          AI Summary:
                        </span>
                        {lesson.summary.headline}
                      </div>
                    )}
                  </div>

                  {/* Bottom Row: Note types ready & CTA */}
                  <div className="pt-4 mt-4 border-t border-border/60 flex flex-wrap items-center justify-between gap-3">
                    {lesson.summary ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Notes:</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-md bg-muted text-foreground font-medium flex items-center gap-1">
                        <BookOpen className="h-3 w-3 text-indigo-500" /> Cornell
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-md bg-muted text-foreground font-medium flex items-center gap-1">
                        <Layers className="h-3 w-3 text-violet-500" /> {lesson.flashcards.length} Flashcards
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-md bg-muted text-foreground font-medium flex items-center gap-1">
                        <HelpCircle className="h-3 w-3 text-sky-500" /> {lesson.quiz.length} Qs Quiz
                      </span>
                    </div>
                    ) : (
                      <NotesStatusBadge lesson={lesson} />
                    )}

                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-950 gap-1 text-xs font-semibold p-0 h-auto"
                    >
                      <span>Open Lesson</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="p-12 text-center rounded-2xl border border-dashed border-border bg-card space-y-4">
            <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
              <Search className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-foreground">
                {lessons.length === 0 ? "No lessons yet" : "No lessons found"}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                {lessons.length === 0
                  ? "Record your first lesson and it will show up here."
                  : searchQuery
                    ? `No results matching "${searchQuery}"`
                    : "You haven't recorded any lessons in this category yet."}
              </p>
            </div>
            <div className="flex items-center justify-center gap-3">
              {searchQuery && (
                <Button variant="outline" size="sm" onClick={() => setSearchQuery("")}>
                  Clear Search
                </Button>
              )}
              <Button
                size="sm"
                onClick={openRecorder}
                className="bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5"
              >
                <Mic className="h-4 w-4" />
                <span>Record New Lesson</span>
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* ===================== ANY TYPE OF NOTES SHOWCASE ===================== */}
      <NoteFormatsShowcase />

      {/* ===================== HOW IT WORKS SECTION ===================== */}
      <section id="how-it-works" className="scroll-mt-16 w-full py-16 sm:py-24 border-t border-border/60 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <Badge variant="outline" className="text-xs font-semibold uppercase tracking-wider">
              3 Simple Steps
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              How LessonLink Works
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base">
              From noisy classroom to clear Cornell notes and flashcards in under two minutes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* Step 1 */}
            <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4 relative">
              <div className="h-12 w-12 rounded-xl bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300 flex items-center justify-center font-bold text-lg">
                1
              </div>
              <h3 className="font-bold text-lg text-foreground">Record or Upload</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Hit record using your device microphone during in-person classes, capture live audio from Zoom/Meet lessons, or upload existing audio/video files.
              </p>
              <div className="pt-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                <span>Mic • Browser Tab • MP3 / WAV</span>
              </div>
            </div>

            {/* Step 2 */}
            <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4 relative">
              <div className="h-12 w-12 rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300 flex items-center justify-center font-bold text-lg">
                2
              </div>
              <h3 className="font-bold text-lg text-foreground">AI Whisper Comprehension</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Whisper AI transcribes the speech, then picks out the key concepts, definitions and exam topics.
              </p>
              <div className="pt-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                <span>Whisper Speech-to-Text</span>
              </div>
            </div>

            {/* Step 3 */}
            <div className="p-6 rounded-2xl border border-border bg-card shadow-xs space-y-4 relative">
              <div className="h-12 w-12 rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300 flex items-center justify-center font-bold text-lg">
                3
              </div>
              <h3 className="font-bold text-lg text-foreground">Choose Any Note Type & Master</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Study in your preferred learning style: Cornell notes, active-recall flashcards, interactive practice tests, or executive summaries. Export to Markdown or print a lesson report anytime.
              </p>
              <div className="pt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <span>Markdown Export • Printable Report</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== BOTTOM CTA BANNER ===================== */}
      <section className="w-full py-16 sm:py-20 border-t border-border/60 bg-gradient-to-b from-indigo-500/5 via-violet-500/10 to-transparent">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Ready to Ace Your Next Exam?
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
            Join students who turn hours of lesson recordings into clear notes they actually remember.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Button
              size="lg"
              onClick={openRecorder}
              className="gap-2.5 h-12 px-7 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-semibold shadow-lg shadow-rose-500/25"
            >
              <Mic className="h-4 w-4" />
              <span>Record a Lesson Now — It&apos;s Free</span>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="gap-2 h-12 px-6 rounded-xl text-sm font-medium"
            >
              <a href="#lessons">View Your Lessons</a>
            </Button>
          </div>
        </div>
      </section>

      {/* ===================== MODALS ===================== */}
      <RecordLessonModal
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
        onLessonCreated={handleLessonCreated}
        subjects={subjects}
      />

      <LessonViewerModal
        key={selectedLesson?.id}
        lesson={selectedLesson}
        isOpen={!!selectedLesson}
        onClose={() => setSelectedLessonId(null)}
        onLessonUpdated={handleLessonUpdated}
      />
    </div>
  )
}
