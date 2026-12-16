import { AlertCircle, Headphones, Loader2, RotateCcw, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { NOTES_STEP_LABELS, isNotesBusy } from "@/lib/lessonsApi"

/** Small status chip for lesson cards (shown while a lesson has no notes yet). */
export function NotesStatusBadge({ lesson }) {
  if (isNotesBusy(lesson)) {
    return (
      <span className="text-[11px] px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-medium flex items-center gap-1">
        <Loader2 className="h-3 w-3 animate-spin" /> {NOTES_STEP_LABELS[lesson.processingStatus]}
      </span>
    )
  }
  if (lesson.processingStatus === "failed") {
    return (
      <span className="text-[11px] px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 font-medium flex items-center gap-1">
        <AlertCircle className="h-3 w-3" /> Notes failed · open to try again
      </span>
    )
  }
  return (
    <span className="text-[11px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-medium flex items-center gap-1">
      <Headphones className="h-3 w-3" /> Audio only · no notes yet
    </span>
  )
}

/** Big panel inside the lesson viewer when there are no notes to show yet. */
export function NotesStatusPanel({ lesson, onGenerate, isStarting, startError, aiUnavailable }) {
  const busy = isNotesBusy(lesson)
  const failed = lesson.processingStatus === "failed"

  return (
    <div className="max-w-md mx-auto text-center py-16 space-y-4">
      <div
        className={`h-12 w-12 rounded-2xl flex items-center justify-center mx-auto ${
          failed
            ? "bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-300"
            : "bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"
        }`}
      >
        {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : failed ? <AlertCircle className="h-6 w-6" /> : <Sparkles className="h-6 w-6" />}
      </div>

      {busy ? (
        <>
          <h3 className="font-bold text-base text-foreground">{NOTES_STEP_LABELS[lesson.processingStatus]}</h3>
          <p className="text-sm text-muted-foreground">
            This takes a few minutes, and longer for long lessons. You can close this window;
            the notes will appear on their own.
          </p>
        </>
      ) : failed ? (
        <>
          <h3 className="font-bold text-base text-foreground">The notes couldn&apos;t be made</h3>
          <p className="text-sm text-muted-foreground">{lesson.processingError || "Something went wrong."}</p>
        </>
      ) : (
        <>
          <h3 className="font-bold text-base text-foreground">No AI notes yet</h3>
          <p className="text-sm text-muted-foreground">
            Turn this recording into a summary, Cornell notes, flashcards, a quiz and a lesson report.
          </p>
        </>
      )}

      {startError && <p className="text-sm text-rose-600 dark:text-rose-400">{startError}</p>}

      {!busy && lesson.hasAudio && (
        <Button onClick={onGenerate} disabled={isStarting || aiUnavailable} className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white">
          {isStarting ? <Loader2 className="h-4 w-4 animate-spin" /> : failed ? <RotateCcw className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
          {failed ? "Try Again" : "Generate Notes"}
        </Button>
      )}
    </div>
  )
}
