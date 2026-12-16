import { useEffect, useRef } from "react"

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Makes a hand-built pop-up behave like a real dialog while it's open:
 * - Escape calls onClose
 * - keyboard focus moves into the pop-up and Tab stays inside it
 * - the page behind can't scroll
 * - focus goes back to where it was when the pop-up closes
 * Returns a ref to put on the pop-up's panel.
 */
export function useModal(isOpen, onClose) {
  const panelRef = useRef(null)
  const onCloseRef = useRef(onClose)

  // Always call the latest onClose without re-running the effect below
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!isOpen) return
    const panel = panelRef.current
    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    panel?.focus()

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault()
        onCloseRef.current?.()
        return
      }
      if (e.key !== "Tab" || !panel) return
      // Keep Tab / Shift+Tab cycling through the pop-up's own buttons and fields
      const items = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      if (items.length === 0) {
        e.preventDefault()
        panel.focus()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (!panel.contains(active)) {
        e.preventDefault()
        first.focus()
      } else if (e.shiftKey && (active === first || active === panel)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [isOpen])

  return panelRef
}
