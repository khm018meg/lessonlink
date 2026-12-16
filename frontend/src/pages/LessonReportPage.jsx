import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { AlertCircle, ArrowLeft, FlaskConical, Loader2, Printer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getLesson, hasNotes } from "@/lib/lessonsApi"
import logo from "@/assets/lessonlink-logo.svg"

const LETTERS = ["A", "B", "C", "D", "E", "F"]

function Section({ title, children, className = "" }) {
  return (
    <section className={`space-y-3 break-inside-avoid-page ${className}`}>
      <h2 className="text-sm font-bold uppercase tracking-wider text-indigo-700 border-b border-slate-200 pb-1.5">
        {title}
      </h2>
      {children}
    </section>
  )
}

function BulletList({ items }) {
  return (
    <ul className="space-y-1.5 list-disc pl-5 text-[15px] leading-relaxed">
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  )
}

/** A printable report for one lesson, built from its AI notes. Route: /lessons/:id/report */
export default function LessonReportPage() {
  const { id } = useParams()
  const [state, setState] = useState({ lesson: null, error: null, loading: true })
  const [includeTranscript, setIncludeTranscript] = useState(false)

  useEffect(() => {
    let cancelled = false
    getLesson(id)
      .then((lesson) => { if (!cancelled) setState({ lesson, error: null, loading: false }) })
      .catch((err) => {
        if (!cancelled) setState({ lesson: null, loading: false, error: err.status === 404 || err.status === 422 ? "This lesson wasn't found." : err.message })
      })
    return () => { cancelled = true }
  }, [id])

  // Name the PDF after the lesson when saving ("Save as PDF" uses the page title)
  useEffect(() => {
    if (!state.lesson || !hasNotes(state.lesson)) return // no report, so keep the normal title
    const previous = document.title
    document.title = `${state.lesson.title} – Lesson Report`
    return () => { document.title = previous }
  }, [state.lesson])

  const backLink = (
    <Button asChild variant="ghost" size="sm" className="gap-1.5">
      <Link to="/#lessons"><ArrowLeft className="h-4 w-4" /> Back to lessons</Link>
    </Button>
  )

  if (state.loading) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" /> Loading report…
      </div>
    )
  }

  if (state.error || !hasNotes(state.lesson)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <AlertCircle className="h-8 w-8 text-rose-500" />
        <p className="text-sm text-foreground max-w-sm">
          {state.error || "This lesson doesn't have AI notes yet, so there's no report to show. Open the lesson and generate notes first."}
        </p>
        <div className="flex items-center gap-2">
          {backLink}
          {state.lesson && (
            <Button asChild size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white">
              <Link to="/#lessons" state={{ openLessonId: state.lesson.id }}>Open the lesson</Link>
            </Button>
          )}
        </div>
      </div>
    )
  }

  const { lesson } = state
  const report = lesson.report || {}
  const generated = lesson.notesGeneratedAt
    ? new Date(lesson.notesGeneratedAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
    : null
  const meta = [
    lesson.subject,
    lesson.date && new Date(`${lesson.date}T00:00:00`).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }),
    lesson.duration && `${lesson.duration} long`,
    lesson.professor,
  ].filter(Boolean)

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 print:bg-white">
      {/* Toolbar (not printed) */}
      <div className="print:hidden sticky top-0 z-10 bg-background/90 backdrop-blur border-b border-border">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          {backLink}
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeTranscript}
                onChange={(e) => setIncludeTranscript(e.target.checked)}
                className="h-4 w-4 accent-indigo-600"
              />
              Include transcript
            </label>
            <Button onClick={() => window.print()} size="sm" className="gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white">
              <Printer className="h-4 w-4" /> Print / Save as PDF
            </Button>
          </div>
        </div>
      </div>

      {/* The report "paper" */}
      <article className="max-w-3xl mx-auto my-6 print:my-0 bg-white text-slate-900 shadow-sm print:shadow-none rounded-xl print:rounded-none p-8 sm:p-12 print:p-0 space-y-8">
        <header className="space-y-4 border-b-2 border-slate-900 pb-6">
          <div className="flex items-center justify-between gap-4">
            <img src={logo} alt="LessonLink" className="h-7" />
            <span className="text-xs font-semibold uppercase tracking-widest text-slate-500">Lesson Report</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight leading-tight">{lesson.title}</h1>
          <p className="text-sm text-slate-600">{meta.join(" · ")}</p>
          {lesson.notesTestMode && (
            <p className="flex items-center gap-2 text-sm font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              <FlaskConical className="h-4 w-4 shrink-0" /> Test mode: sample content, not real AI notes.
            </p>
          )}
        </header>

        <Section title="Overview">
          <p className="text-[15px] leading-relaxed">{report.overview || lesson.summary.headline}</p>
        </Section>

        {report.outline?.length > 0 && (
          <Section title="Lesson outline">
            <ol className="space-y-2.5">
              {report.outline.map((item, i) => (
                <li key={i} className="flex gap-3 text-[15px]">
                  <span className="font-mono text-xs font-semibold text-slate-500 w-12 shrink-0 pt-1">{item.time}</span>
                  <div>
                    <div className="font-semibold">{item.topic}</div>
                    <div className="text-slate-700 leading-relaxed">{item.summary}</div>
                  </div>
                </li>
              ))}
            </ol>
          </Section>
        )}

        <Section title="Key takeaways">
          <BulletList items={lesson.summary.keyPoints} />
        </Section>

        {report.actionItems && (
          <Section title="Homework, deadlines & announcements">
            {report.actionItems.length > 0 ? (
              <div className="rounded-lg border-l-4 border-amber-400 bg-amber-50 px-4 py-3">
                <BulletList items={report.actionItems} />
              </div>
            ) : (
              <p className="text-sm text-slate-500">None were mentioned in this lesson.</p>
            )}
          </Section>
        )}

        {lesson.summary.coreTerms?.length > 0 && (
          <Section title="Key terms">
            <dl className="grid sm:grid-cols-2 print:grid-cols-2 gap-x-6 gap-y-3">
              {lesson.summary.coreTerms.map((t, i) => (
                <div key={i} className="break-inside-avoid">
                  <dt className="font-semibold text-[15px]">{t.term}</dt>
                  <dd className="text-sm text-slate-700 leading-relaxed">{t.definition}</dd>
                </div>
              ))}
            </dl>
          </Section>
        )}

        <Section title="Cornell notes">
          <div className="border border-slate-300 rounded-lg overflow-hidden">
            {lesson.cornellNotes.cues.map((c, i) => (
              <div key={i} className="grid grid-cols-[30%_1fr] border-b border-slate-200 last:border-b-0 break-inside-avoid">
                <div className="p-3 bg-slate-50 font-semibold text-sm border-r border-slate-200">{c.cue}</div>
                <div className="p-3 text-sm leading-relaxed">{c.note}</div>
              </div>
            ))}
          </div>
          <p className="text-[15px] leading-relaxed"><span className="font-semibold">Summary: </span>{lesson.cornellNotes.summary}</p>
        </Section>

        {(report.reviewTopics?.length > 0 || report.furtherStudy?.length > 0) && (
          <div className="grid sm:grid-cols-2 print:grid-cols-2 gap-8">
            {report.reviewTopics?.length > 0 && (
              <Section title="Review before the exam"><BulletList items={report.reviewTopics} /></Section>
            )}
            {report.furtherStudy?.length > 0 && (
              <Section title="Further study"><BulletList items={report.furtherStudy} /></Section>
            )}
          </div>
        )}

        {lesson.flashcards.length > 0 && (
          <Section title={`Flashcards (${lesson.flashcards.length})`}>
            <div className="space-y-2">
              {lesson.flashcards.map((card, i) => (
                <div key={i} className="grid grid-cols-2 gap-4 text-sm border-b border-slate-100 pb-2 break-inside-avoid">
                  <div><span className="font-semibold">Q{i + 1}. </span>{card.question}</div>
                  <div className="text-slate-700">{card.answer}</div>
                </div>
              ))}
            </div>
          </Section>
        )}

        {lesson.quiz.length > 0 && (
          <Section title={`Practice quiz (${lesson.quiz.length} questions)`}>
            <ol className="space-y-4">
              {lesson.quiz.map((q, i) => (
                <li key={i} className="break-inside-avoid text-[15px]">
                  <div className="font-semibold">{i + 1}. {q.question}</div>
                  <ul className="mt-1.5 grid sm:grid-cols-2 print:grid-cols-2 gap-x-6 gap-y-1 text-sm">
                    {q.options.map((opt, j) => <li key={j}>{LETTERS[j]}) {opt}</li>)}
                  </ul>
                </li>
              ))}
            </ol>
            <div className="mt-6 pt-4 border-t border-dashed border-slate-300 break-inside-avoid">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Answer key</h3>
              <ol className="space-y-1.5 text-sm">
                {lesson.quiz.map((q, i) => (
                  <li key={i}>
                    <span className="font-semibold">{i + 1}. {LETTERS[q.correctIndex]}</span>
                    <span className="text-slate-700">: {q.explanation}</span>
                  </li>
                ))}
              </ol>
            </div>
          </Section>
        )}

        {includeTranscript && lesson.transcript.length > 0 && (
          <Section title="Transcript" className="print:break-before-page">
            <p className="text-xs text-slate-500">Made by speech recognition; may contain mistakes. Times are approximate.</p>
            <div className="space-y-2 text-sm leading-relaxed">
              {lesson.transcript.map((line, i) => (
                <p key={i}><span className="font-mono text-xs text-slate-500 mr-2">{line.time}</span>{line.text}</p>
              ))}
            </div>
          </Section>
        )}

        <footer className="pt-4 border-t border-slate-200 text-xs text-slate-500 leading-relaxed">
          Generated by LessonLink from the lesson recording{generated ? ` on ${generated}` : ""}. AI-generated notes can
          contain mistakes; check important details against the recording.
        </footer>
      </article>
    </div>
  )
}
