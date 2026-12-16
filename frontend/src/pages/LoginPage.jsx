import { useEffect, useState } from "react"
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom"
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Mic,
  Presentation,
  Sparkles,
  Layers,
  LogIn
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/hooks/useAuth"
import { hasSkippedWelcome, listSubjects } from "@/lib/subjectsApi"
import logo from "@/assets/lessonlink-logo.svg"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,30}$/

function validate(mode, form) {
  const errors = {}
  if (mode === "login") {
    if (!form.identifier.trim()) errors.identifier = "Enter your username or email."
    if (!form.password) errors.password = "Enter your password."
    return errors
  }
  if (!USERNAME_PATTERN.test(form.username.trim())) {
    errors.username = "3–30 characters: letters, numbers, dots, dashes or underscores."
  }
  if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = "Enter a valid email address."
  if (form.password.length < 8) errors.password = "Use at least 8 characters."
  else if (form.confirm !== form.password) errors.confirm = "The passwords don't match."
  return errors
}

// id: the input's id, so clicking the label focuses it and screen readers read the label
function Field({ id, label, error, children, hint }) {
  return (
    <div>
      <label htmlFor={id} className="text-xs font-semibold text-foreground block mb-1.5">{label}</label>
      {children}
      {error ? (
        <p className="text-xs text-rose-600 dark:text-rose-400 mt-1">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground mt-1">{hint}</p>
      ) : null}
    </div>
  )
}

/** One page for both logging in (/login) and creating an account (/signup). */
export default function LoginPage({ mode = "login" }) {
  const { user, isLoading, login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const isSignup = mode === "signup"

  const [form, setForm] = useState({ identifier: "", username: "", email: "", password: "", confirm: "", role: "student" })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // Browser tab title for this page
  useEffect(() => {
    const previous = document.title
    document.title = `${isSignup ? "Sign up" : "Log in"} – LessonLink`
    return () => { document.title = previous }
  }, [isSignup])

  // Where to go after logging in: the page they originally wanted, or the home page.
  const redirectTo = location.state?.from?.pathname || "/"
  // Sent here from somewhere else (Record Lesson, a members-only page)? Say why.
  const notice = location.state?.message || (location.state?.from ? "Please log in to continue." : null)

  // Already logged in? Skip this page. (Not while submitting: handleSubmit decides
  // where a fresh login or sign-up goes, e.g. /welcome for a new account.)
  if (!isLoading && user && !isSubmitting) return <Navigate to={redirectTo} replace />

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    setErrors((errs) => ({ ...errs, [field]: undefined }))
    setServerError(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const found = validate(mode, form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setIsSubmitting(true)
    setServerError(null)
    try {
      if (isSignup) {
        await register({ username: form.username, email: form.email, password: form.password, role: form.role })
        navigate("/welcome", { replace: true }) // new account: choose subjects first
        return
      }
      const loggedIn = await login(form.identifier, form.password)
      // No subjects yet (and the welcome page wasn't skipped)? Show it first.
      const subjects = await listSubjects().catch(() => null)
      if (subjects && subjects.length === 0 && !hasSkippedWelcome(loggedIn.id)) {
        navigate("/welcome", { replace: true })
        return
      }
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setServerError(err.message)
      // Only reset on failure: on success we're leaving this page, and resetting it
      // would let the "already logged in" redirect above override navigate("/welcome").
      setIsSubmitting(false)
    }
  }

  const passwordInput = (
    <div className="relative">
      <Input
        id="auth-password"
        type={showPassword ? "text" : "password"}
        autoComplete={isSignup ? "new-password" : "current-password"}
        placeholder={isSignup ? "At least 8 characters" : "Your password"}
        value={form.password}
        onChange={update("password")}
        aria-invalid={!!errors.password}
        className="h-11 pr-10"
      />
      <button
        type="button"
        onClick={() => setShowPassword((s) => !s)}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-muted-foreground hover:text-foreground"
        aria-label={showPassword ? "Hide password" : "Show password"}
      >
        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  )

  const roleButton = (value, Icon, label) => (
    <button
      type="button"
      onClick={() => setForm((f) => ({ ...f, role: value }))}
      aria-pressed={form.role === value}
      className={`flex items-center justify-center gap-2 h-11 rounded-lg border text-sm font-medium transition-all ${
        form.role === value
          ? "border-indigo-600 bg-indigo-50/60 text-indigo-700 ring-2 ring-indigo-500/20 dark:bg-indigo-950/40 dark:text-indigo-300"
          : "border-border text-muted-foreground hover:bg-muted/50"
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  )

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background text-foreground">
      {/* Left: brand panel (large screens only) */}
      <div className="hidden lg:flex relative flex-col justify-between p-12 overflow-hidden bg-gradient-to-br from-violet-600 via-indigo-600 to-sky-500 text-white">
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-sky-300/20 blur-3xl" />

        <Link to="/" className="relative inline-flex items-center gap-2 text-sm font-medium text-white/80 hover:text-white w-fit">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>

        <div className="relative space-y-6 max-w-md">
          <h2 className="text-4xl font-bold tracking-tight leading-tight">
            Every lesson, recorded and ready when you need it.
          </h2>
          <ul className="space-y-3 text-white/90">
            <li className="flex items-center gap-3"><Mic className="h-5 w-5 shrink-0" /> Record lessons in class or online</li>
            <li className="flex items-center gap-3"><Layers className="h-5 w-5 shrink-0" /> Keep all your lessons in one library</li>
            <li className="flex items-center gap-3"><Sparkles className="h-5 w-5 shrink-0" /> AI notes, flashcards and quizzes for every lesson</li>
          </ul>
        </div>

        <p className="relative text-xs text-white/60">© {new Date().getFullYear()} LessonLink</p>
      </div>

      {/* Right: form */}
      <div className="flex flex-col items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-sm space-y-7">
          <div className="space-y-5">
            <div className="flex items-center justify-between lg:hidden">
              <Link to="/" className="inline-block">
                <img src={logo} alt="LessonLink" className="h-8" />
              </Link>
              <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
                <ArrowLeft className="h-4 w-4" /> Back to home
              </Link>
            </div>
            <img src={logo} alt="LessonLink" className="h-9 hidden lg:block" />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                {isSignup ? "Create your account" : "Welcome back"}
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                {isSignup ? "Start recording and organising your lessons." : "Log in to see your lessons."}
              </p>
            </div>
          </div>

          {/* Log in / Sign up switch */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-muted text-sm font-semibold">
            <Link
              to="/login"
              state={location.state}
              replace
              className={`text-center py-2 rounded-lg transition-all ${!isSignup ? "bg-card shadow-xs text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              Log in
            </Link>
            <Link
              to="/signup"
              state={location.state}
              replace
              className={`text-center py-2 rounded-lg transition-all ${isSignup ? "bg-card shadow-xs text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              Sign up
            </Link>
          </div>

          {notice && !serverError && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200 text-sm">
              <LogIn className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {serverError && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200 text-sm">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {isSignup ? (
              <>
                <Field id="auth-username" label="Username" error={errors.username}>
                  <Input
                    id="auth-username"
                    autoComplete="username"
                    placeholder="e.g. alex_smith"
                    value={form.username}
                    onChange={update("username")}
                    aria-invalid={!!errors.username}
                    className="h-11"
                    autoFocus
                  />
                </Field>
                <Field id="auth-email" label="Email" error={errors.email}>
                  <Input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={update("email")}
                    aria-invalid={!!errors.email}
                    className="h-11"
                  />
                </Field>
                <Field id="auth-password" label="Password" error={errors.password}>{passwordInput}</Field>
                <Field id="auth-confirm" label="Confirm password" error={errors.confirm}>
                  <Input
                    id="auth-confirm"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Type it again"
                    value={form.confirm}
                    onChange={update("confirm")}
                    aria-invalid={!!errors.confirm}
                    className="h-11"
                  />
                </Field>
                <Field
                  label="I am a…"
                  hint="Teacher features are coming soon. For now a teacher account works the same as a student one."
                >
                  <div role="group" aria-label="I am a" className="grid grid-cols-2 gap-2.5">
                    {roleButton("student", GraduationCap, "Student")}
                    {roleButton("teacher", Presentation, "Teacher (soon)")}
                  </div>
                </Field>
              </>
            ) : (
              <>
                <Field id="auth-identifier" label="Username or email" error={errors.identifier}>
                  <Input
                    id="auth-identifier"
                    autoComplete="username"
                    placeholder="Username or you@example.com"
                    value={form.identifier}
                    onChange={update("identifier")}
                    aria-invalid={!!errors.identifier}
                    className="h-11"
                    autoFocus
                  />
                </Field>
                <Field id="auth-password" label="Password" error={errors.password}>{passwordInput}</Field>
              </>
            )}

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-500 hover:opacity-95 text-white font-semibold shadow-md shadow-indigo-500/25"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSignup ? "Create account" : "Log in"}
            </Button>
          </form>

          <p className="text-sm text-center text-muted-foreground">
            {isSignup ? "Already have an account? " : "New to LessonLink? "}
            <Link
              to={isSignup ? "/login" : "/signup"}
              state={location.state}
              replace
              className="font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
            >
              {isSignup ? "Log in" : "Create an account"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
