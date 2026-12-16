import { useEffect, useRef } from "react"
import { createRoot } from "react-dom/client"
import { AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"

/**
 * A styled replacement for the browser's confirm() and alert() pop-ups.
 *   if (!(await confirmDialog("Delete this lesson?", { confirmLabel: "Delete", danger: true }))) return
 *   await confirmDialog("Couldn't delete the lesson.", { confirmLabel: "OK", cancelLabel: null })  // alert
 * Resolves true if confirmed, false if cancelled (Cancel, Escape or clicking outside).
 */
export function confirmDialog(message, { title, confirmLabel = "OK", cancelLabel = "Cancel", danger = false } = {}) {
  return new Promise((resolve) => {
    const container = document.createElement("div")
    document.body.appendChild(container)
    const root = createRoot(container)
    const previouslyFocused = document.activeElement

    const finish = (result) => {
      root.unmount()
      container.remove()
      previouslyFocused?.focus?.()
      resolve(result)
    }

    root.render(
      <ConfirmBox
        title={title}
        message={message}
        confirmLabel={confirmLabel}
        cancelLabel={cancelLabel}
        danger={danger}
        onDone={finish}
      />
    )
  })
}

function ConfirmBox({ title, message, confirmLabel, cancelLabel, danger, onDone }) {
  const panelRef = useRef(null)
  const confirmRef = useRef(null)
  const cancelRef = useRef(null)

  useEffect(() => {
    // For risky actions start on Cancel, so pressing Enter by accident doesn't delete anything
    if (danger && cancelRef.current) cancelRef.current.focus()
    else confirmRef.current?.focus()
    // Capture on window so an open pop-up underneath doesn't also react to these keys
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault()
        e.stopPropagation()
        onDone(cancelLabel ? false : true)
      } else if (e.key === "Tab") {
        e.stopPropagation()
        const buttons = [...(panelRef.current?.querySelectorAll("button") || [])]
        if (buttons.length === 0) return
        const i = buttons.indexOf(document.activeElement)
        const next = e.shiftKey ? (i <= 0 ? buttons.length - 1 : i - 1) : (i + 1) % buttons.length
        e.preventDefault()
        buttons[next].focus()
      }
    }
    window.addEventListener("keydown", handleKeyDown, true)
    return () => window.removeEventListener("keydown", handleKeyDown, true)
  }, [onDone, cancelLabel, danger])

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 animate-in fade-in-0 duration-150"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onDone(cancelLabel ? false : true) }}
    >
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={title ? "confirm-dialog-title" : undefined}
        aria-describedby="confirm-dialog-message"
        className="w-full max-w-sm bg-card text-foreground border border-border rounded-2xl shadow-2xl p-5 space-y-4"
      >
        <div className="flex gap-3">
          {danger && (
            <div className="h-9 w-9 shrink-0 rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-300 flex items-center justify-center">
              <AlertTriangle className="h-4 w-4" />
            </div>
          )}
          <div className="space-y-1 pt-1">
            {title && <h2 id="confirm-dialog-title" className="font-semibold text-base">{title}</h2>}
            <p id="confirm-dialog-message" className="text-sm text-muted-foreground">{message}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          {cancelLabel && (
            <Button ref={cancelRef} variant="outline" size="sm" onClick={() => onDone(false)}>
              {cancelLabel}
            </Button>
          )}
          <Button
            ref={confirmRef}
            size="sm"
            onClick={() => onDone(true)}
            className={danger ? "bg-rose-600 hover:bg-rose-700 text-white" : "bg-indigo-600 hover:bg-indigo-700 text-white"}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
