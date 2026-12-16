import { useEffect, useRef, useState } from "react"
import { Download, Loader2, AlertCircle } from "lucide-react"
import { getLessonAudio } from "@/lib/lessonsApi"

const EXTENSIONS = { "audio/webm": "webm", "audio/mp4": "m4a", "audio/ogg": "ogg", "audio/mpeg": "mp3", "audio/wav": "wav" }

/**
 * Plays a lesson recording.
 * Pass either `blob` (audio you already have) or `lessonId` (downloads it from the backend).
 */
export default function AudioPlayer({ lessonId, blob, title = "lesson", autoPlay = false, className = "" }) {
  const [state, setState] = useState({ url: null, type: "", error: null })
  const audioRef = useRef(null)

  // Get the audio and turn it into a playable URL. The URL is released again when the player goes away.
  useEffect(() => {
    let url = null
    let cancelled = false

    const load = async () => {
      try {
        const audio = blob || (lessonId != null ? await getLessonAudio(lessonId) : null)
        if (cancelled) return
        if (!audio) {
          setState({ url: null, type: "", error: "This lesson has no recording." })
          return
        }
        url = URL.createObjectURL(audio)
        setState({ url, type: audio.type, error: null })
      } catch (err) {
        console.error("Failed to load recording", err)
        if (!cancelled) {
          setState({
            url: null,
            type: "",
            error: err?.status === 404 ? "This lesson's recording is missing." : err?.message || "This recording couldn't be loaded.",
          })
        }
      }
    }
    load()

    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [lessonId, blob])

  // Chrome saves browser recordings without their total length, which breaks the
  // progress bar and seeking. Jumping to the very end makes Chrome work it out.
  const handleLoadedMetadata = () => {
    const el = audioRef.current
    if (el && el.duration === Infinity) {
      const reset = () => {
        el.removeEventListener("timeupdate", reset)
        el.currentTime = 0
        if (autoPlay) el.play().catch(() => {})
      }
      el.addEventListener("timeupdate", reset)
      el.currentTime = 1e101
    }
  }

  if (state.error) {
    return (
      <div className={`flex items-center gap-2 text-xs text-muted-foreground ${className}`}>
        <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
        <span>{state.error}</span>
      </div>
    )
  }

  if (!state.url) {
    return (
      <div className={`flex items-center gap-2 text-xs text-muted-foreground ${className}`}>
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Loading recording…</span>
      </div>
    )
  }

  const baseType = state.type.split(";")[0]
  const fileName = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "lesson"}.${EXTENSIONS[baseType] || "webm"}`

  return (
    <div className={`flex items-center gap-2 ${className}`} onClick={(e) => e.stopPropagation()}>
      <audio
        ref={audioRef}
        src={state.url}
        controls
        autoPlay={autoPlay}
        preload="metadata"
        onLoadedMetadata={handleLoadedMetadata}
        className="w-full h-10"
      />
      <a
        href={state.url}
        download={fileName}
        title="Download recording"
        className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
      >
        <Download className="h-4 w-4" />
      </a>
    </div>
  )
}
