import { useState, useEffect, useRef } from "react"
import { Link } from "react-router-dom"
import {
  Mic,
  Square,
  Pause,
  Play,
  Upload,
  Radio,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileAudio,
  X,
  RotateCcw
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import AudioPlayer from "@/components/lessons/AudioPlayer"
import { useModal } from "@/hooks/useModal"
import { confirmDialog } from "@/lib/confirmDialog"
import { createLesson, deleteLesson, uploadLessonAudio, formatDuration } from "@/lib/lessonsApi"


// Some browsers (e.g. for .m4a on Windows) give a file no type. Work it out from the extension
// so the file isn't wrongly rejected and the server knows what it is.
const TYPE_BY_EXTENSION = {
  m4a: "audio/mp4", mp3: "audio/mpeg", wav: "audio/wav", aac: "audio/aac",
  flac: "audio/flac", ogg: "audio/ogg", webm: "audio/webm", mp4: "video/mp4",
}

// Current time in ms. Only ever called from event handlers, never while rendering.
const now = () => Date.now()

const BAR_COUNT = 28
const FLAT_BARS = Array.from({ length: BAR_COUNT }, () => 6)

// Audio formats to try, best first. Chrome/Firefox use webm, Safari uses mp4.
const MIME_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]

function pickMimeType() {
  if (typeof MediaRecorder === "undefined") return null
  return MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) || ""
}

function subjectColorFor(subject) {
  if (subject.includes("Computer")) return "indigo"
  if (subject.includes("Econ")) return "amber"
  if (subject.includes("Bio")) return "emerald"
  return "rose"
}

// Gets an audio file's length in seconds by loading it into a hidden audio element.
function readFileDuration(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const el = document.createElement("audio")
    el.preload = "metadata"
    el.onloadedmetadata = () => {
      const d = el.duration
      URL.revokeObjectURL(url)
      resolve(Number.isFinite(d) ? d : 0)
    }
    el.onerror = () => {
      URL.revokeObjectURL(url)
      resolve(0)
    }
    el.src = url
  })
}

function friendlyError(err, source) {
  if (err?.name === "NotAllowedError") {
    return source === "screen"
      ? "Screen sharing was cancelled or blocked."
      : "Microphone access was blocked. Click the icon in your browser's address bar to allow the microphone, then try again."
  }
  if (err?.name === "NotFoundError") return "No microphone was found. Plug one in or check your system sound settings."
  if (err?.name === "NotReadableError") return "Your microphone is being used by another app. Close it and try again."
  return err?.message || "Something went wrong while starting the recording."
}

export default function RecordLessonModal({ isOpen, onClose, onLessonCreated, subjects = [] }) {
  const [step, setStep] = useState("setup") // 'setup' | 'recording' | 'saving' | 'failed' | 'done'
  const [isAsking, setIsAsking] = useState(false) // waiting for the browser's microphone / sharing prompt
  const [title, setTitle] = useState("")
  // The chosen subject's id; until one is picked, the first of your subjects ("" = General lecture)
  const [pickedSubjectId, setPickedSubjectId] = useState(null)
  const subjectId = pickedSubjectId ?? (subjects[0]?.id ?? "")
  const selectedSubject = subjects.find((s) => s.id === subjectId) || null
  const subject = selectedSubject ? selectedSubject.name : "General Lecture"
  const [professor, setProfessor] = useState("")
  const [audioSource, setAudioSource] = useState("mic") // 'mic' | 'screen' | 'upload'
  const [error, setError] = useState(null)

  // Upload
  const [uploadFile, setUploadFile] = useState(null)
  const fileInputRef = useRef(null)

  // Recording
  const [isPaused, setIsPaused] = useState(false)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [levels, setLevels] = useState(FLAT_BARS)

  // Saving / result
  const [uploadProgress, setUploadProgress] = useState(0)
  const [failedUpload, setFailedUpload] = useState(null) // { blob, seconds } kept so nothing is lost
  const [savedLesson, setSavedLesson] = useState(null)
  const [savedBlob, setSavedBlob] = useState(null)

  const recorderRef = useRef(null)
  const streamsRef = useRef([])        // every stream we opened, so we can turn them all off
  const chunksRef = useRef([])
  const audioCtxRef = useRef(null)
  const rafRef = useRef(null)
  const tickRef = useRef(null)
  const startedAtRef = useRef(0)       // when recording last started/resumed
  const accumulatedRef = useRef(0)     // recorded time before the last pause (ms)
  const discardRef = useRef(false)     // true = throw the recording away instead of saving

  const currentElapsed = () =>
    accumulatedRef.current + (recorderRef.current?.state === "recording" ? now() - startedAtRef.current : 0)

  // Turns off the microphone/screen share, the level meter and the timer.
  const releaseDevices = () => {
    if (tickRef.current) clearInterval(tickRef.current)
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    tickRef.current = null
    rafRef.current = null
    streamsRef.current.forEach((stream) => stream.getTracks().forEach((track) => track.stop()))
    streamsRef.current = []
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close().catch(() => {})
    }
    audioCtxRef.current = null
  }

  const resetState = () => {
    setStep("setup")
    setTitle("")
    setProfessor("")
    setError(null)
    setUploadFile(null)
    setIsPaused(false)
    setElapsedMs(0)
    setLevels(FLAT_BARS)
    setUploadProgress(0)
    setFailedUpload(null)
    setSavedLesson(null)
    setSavedBlob(null)
  }

  // If the modal is removed mid-recording, throw the recording away and free the mic.
  useEffect(() => {
    return () => {
      discardRef.current = true
      if (recorderRef.current && recorderRef.current.state !== "inactive") recorderRef.current.stop()
      releaseDevices()
    }
  }, [])

  const handleModalClose = async () => {
    if (step === "recording") {
      const discard = await confirmDialog("Stop recording and discard it? The audio won't be saved.", {
        confirmLabel: "Discard recording", cancelLabel: "Keep recording", danger: true,
      })
      if (!discard) return
      discardRef.current = true
      if (recorderRef.current && recorderRef.current.state !== "inactive") recorderRef.current.stop()
      releaseDevices()
    }
    if (step === "saving") return // wait until saving finishes
    if (step === "failed") {
      const lose = await confirmDialog("This recording hasn't been saved. Close and lose it? (You can download it first.)", {
        confirmLabel: "Close and lose it", danger: true,
      })
      if (!lose) return
    }
    resetState()
    onClose()
  }

  // Escape closes (same checks as the X button), focus stays inside, page behind doesn't scroll
  const panelRef = useModal(isOpen, handleModalClose)

  // Saves the lesson to the backend: first its details, then the recording file.
  const saveLesson = async (blob, seconds) => {
    if (!blob || blob.size === 0) {
      setError("Nothing was recorded. Check that the right microphone is selected and try again.")
      setStep("setup")
      return
    }
    setError(null)
    setUploadProgress(0)
    setStep("saving")

    const lessonTitle =
      title.trim() ||
      `Lesson recording – ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`

    let created = null
    try {
      created = await createLesson({
        title: lessonTitle,
        subject,
        subjectId: selectedSubject ? selectedSubject.id : null,
        subjectColor: subjectColorFor(subject),
        professor: professor.trim() || null,
        date: new Date().toISOString().split("T")[0],
        durationSeconds: Math.round(seconds),
        duration: formatDuration(seconds),
        durationMinutes: Math.round(seconds / 60),
        // No AI notes yet: these get filled in once real transcription is added.
      })
      const lesson = await uploadLessonAudio(created.id, blob, setUploadProgress)

      onLessonCreated(lesson)
      setSavedLesson(lesson)
      setSavedBlob(blob)
      setFailedUpload(null)
      setStep("done")
    } catch (err) {
      console.error("Failed to save lesson", err)
      // Don't leave a lesson without its recording behind
      if (created) deleteLesson(created.id).catch(() => {})
      setFailedUpload({ blob, seconds })
      setError(err.message || "The recording couldn't be saved.")
      setStep("failed")
    }
  }

  // Draws the live level meter from the real audio coming in.
  const startLevelMeter = (stream) => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 128
      analyser.smoothingTimeConstant = 0.6
      ctx.createMediaStreamSource(stream).connect(analyser)
      audioCtxRef.current = ctx

      const data = new Uint8Array(analyser.frequencyBinCount)
      let frame = 0
      const draw = () => {
        rafRef.current = requestAnimationFrame(draw)
        if (frame++ % 3 !== 0) return
        analyser.getByteFrequencyData(data)
        setLevels(
          Array.from({ length: BAR_COUNT }, (_, i) => 6 + Math.round((data[i + 1] / 255) * 50))
        )
      }
      draw()
    } catch (err) {
      console.warn("Level meter unavailable", err)
    }
  }

  const startRecording = async () => {
    setError(null)
    // Browsers only allow the microphone on https:// pages or on the computer running the app (localhost)
    if (!window.isSecureContext) {
      setError(
        "Recording isn't allowed on this connection: browsers only allow the microphone on secure (https) pages " +
        "or on the computer running LessonLink. Choose Upload Audio to add a recording instead."
      )
      return
    }
    const mimeType = pickMimeType()
    if (mimeType === null || !navigator.mediaDevices) {
      setError("Your browser can't record audio. Try the latest Chrome, Edge, Firefox or Safari.")
      return
    }

    setIsAsking(true)
    try {
      let recordStream
      if (audioSource === "screen") {
        if (!navigator.mediaDevices.getDisplayMedia) {
          throw new Error("Your browser can't record tab audio. Use Chrome or Edge, or record with the microphone.")
        }
        const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
        streamsRef.current.push(display)
        const audioTracks = display.getAudioTracks()
        if (audioTracks.length === 0) {
          throw new Error('No audio was shared. Pick a browser tab and turn on "Share tab audio", then try again.')
        }
        recordStream = new MediaStream(audioTracks)
      } else {
        recordStream = await navigator.mediaDevices.getUserMedia({ audio: true })
        streamsRef.current.push(recordStream)
      }

      // If the mic is unplugged or the user clicks "Stop sharing", save what we have.
      recordStream.getAudioTracks().forEach((track) => {
        track.onended = () => stopRecording()
      })

      const recorder = new MediaRecorder(recordStream, mimeType ? { mimeType } : undefined)
      chunksRef.current = []
      discardRef.current = false
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data)
      }
      recorder.onstop = () => {
        releaseDevices()
        if (discardRef.current) return
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || mimeType || "audio/webm" })
        saveLesson(blob, accumulatedRef.current / 1000)
      }
      recorderRef.current = recorder

      recorder.start(1000) // hand over audio every second, so nothing is lost if something fails
      accumulatedRef.current = 0
      startedAtRef.current = now()
      setElapsedMs(0)
      setIsPaused(false)
      tickRef.current = setInterval(() => setElapsedMs(currentElapsed()), 250)
      startLevelMeter(recordStream)
      setStep("recording")
    } catch (err) {
      console.error("Could not start recording", err)
      releaseDevices()
      setError(friendlyError(err, audioSource))
    } finally {
      setIsAsking(false)
    }
  }

  const togglePause = () => {
    const recorder = recorderRef.current
    if (!recorder) return
    if (recorder.state === "recording") {
      recorder.pause()
      accumulatedRef.current += now() - startedAtRef.current
      setIsPaused(true)
      setLevels(FLAT_BARS)
    } else if (recorder.state === "paused") {
      startedAtRef.current = now()
      recorder.resume()
      setIsPaused(false)
    }
    setElapsedMs(currentElapsed())
  }

  const stopRecording = () => {
    const recorder = recorderRef.current
    if (!recorder || recorder.state === "inactive") return
    if (recorder.state === "recording") {
      accumulatedRef.current += now() - startedAtRef.current
    }
    setElapsedMs(accumulatedRef.current)
    setStep("saving")
    recorder.stop() // saving continues in recorder.onstop
  }

  const handleFileChosen = (chosen) => {
    setError(null)
    if (!chosen) return
    let file = chosen
    if (!file.type) {
      const guessed = TYPE_BY_EXTENSION[file.name.split(".").pop().toLowerCase()]
      if (guessed) file = new File([file], file.name, { type: guessed })
    }
    if (!file.type.startsWith("audio/") && !file.type.startsWith("video/")) {
      setError("That file isn't an audio file. Choose an MP3, WAV, M4A or similar.")
      return
    }
    setUploadFile(file)
    if (!title.trim()) setTitle(file.name.replace(/\.[^.]+$/, ""))
  }

  const saveUpload = async () => {
    if (!uploadFile) return
    setStep("saving")
    const seconds = await readFileDuration(uploadFile)
    await saveLesson(uploadFile, seconds)
  }

  if (!isOpen) return null

  const sourceButton = (id, Icon, label, hint) => (
    <button
      type="button"
      onClick={() => { setAudioSource(id); setError(null) }}
      aria-pressed={audioSource === id}
      className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
        audioSource === id
          ? "border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20"
          : "border-border hover:bg-muted/50 text-muted-foreground"
      }`}
    >
      <Icon className="h-5 w-5 mb-1.5" />
      <span className="text-xs font-semibold">{label}</span>
      <span className="text-[10px] opacity-75">{hint}</span>
    </button>
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in-0 duration-200">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="record-lesson-title"
        tabIndex={-1}
        className="relative w-full max-w-2xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] outline-none"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
          <div className="flex items-center gap-2.5">
            <div className={`h-8 w-8 rounded-lg text-white flex items-center justify-center ${step === "done" ? "bg-emerald-600" : "bg-red-600"}`}>
              {step === "done" ? <CheckCircle2 className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </div>
            <div>
              <h2 id="record-lesson-title" className="font-semibold text-base text-foreground">
                {step === "setup" && "Record a New Lesson"}
                {step === "recording" && (isPaused ? "Recording Paused" : "Recording…")}
                {step === "saving" && "Saving Your Recording…"}
                {step === "failed" && "Recording Not Saved Yet"}
                {step === "done" && "Lesson Saved"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {step === "setup" && "Choose where the audio comes from and name your lesson."}
                {step === "recording" && "Keep this tab open until you press Stop & Save."}
                {step === "saving" && "Uploading to your account. Keep this tab open."}
                {step === "failed" && "Your audio is still here. Try again or download it."}
                {step === "done" && "Your recording is in your lesson library."}
              </p>
            </div>
          </div>
          <button
            onClick={handleModalClose}
            disabled={step === "saving"}
            aria-label="Close"
            className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted transition-colors disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200 text-sm">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: SETUP */}
          {step === "setup" && (
            <div className="space-y-5">
              <div>
                <p id="audio-source-label" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
                  Audio Source
                </p>
                <div role="group" aria-labelledby="audio-source-label" className="grid grid-cols-3 gap-2.5">
                  {sourceButton("mic", Mic, "Microphone", "In-person lesson")}
                  {sourceButton("screen", Radio, "Browser Tab", "Zoom / Meet / Video")}
                  {sourceButton("upload", Upload, "Upload Audio", "MP3, WAV, M4A")}
                </div>
                {audioSource === "screen" && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Your browser will ask what to share. Pick the <strong>tab</strong> with the lesson and turn on{" "}
                    <strong>&ldquo;Share tab audio&rdquo;</strong>. Works in Chrome and Edge.
                  </p>
                )}
              </div>

              <div className="space-y-3.5">
                <div>
                  <label htmlFor="lesson-title" className="text-xs font-semibold text-foreground block mb-1">Lesson Title</label>
                  <Input
                    id="lesson-title"
                    placeholder="e.g. Photosynthesis"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="h-10 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="lesson-subject" className="text-xs font-semibold text-foreground block mb-1">Subject / Course</label>
                    <select
                      id="lesson-subject"
                      value={subjectId}
                      onChange={(e) => setPickedSubjectId(e.target.value === "" ? "" : Number(e.target.value))}
                      className="w-full h-10 rounded-lg border border-input bg-background px-3 py-1 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      {subjects.map((sub) => (
                        <option key={sub.id} value={sub.id}>{sub.name}</option>
                      ))}
                      <option value="">General (no subject)</option>
                    </select>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      {selectedSubject?.materials?.length
                        ? `Notes will use your ${selectedSubject.name} material for page references.`
                        : subjects.length === 0
                          ? <>No subjects yet. <Link to="/subjects" className="text-indigo-600 hover:underline">Add your subjects</Link></>
                          : <><Link to="/subjects" className="text-indigo-600 hover:underline">Add material</Link> to get page references in your notes.</>}
                    </p>
                  </div>

                  <div>
                    <label htmlFor="lesson-teacher" className="text-xs font-semibold text-foreground block mb-1">
                      Teacher (optional)
                    </label>
                    <Input
                      id="lesson-teacher"
                      placeholder="e.g. Mr Smith"
                      value={professor}
                      onChange={(e) => setProfessor(e.target.value)}
                      className="h-10 text-sm"
                    />
                  </div>
                </div>
              </div>

              {audioSource === "upload" && (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { e.preventDefault(); handleFileChosen(e.dataTransfer.files?.[0]) }}
                  className="border-2 border-dashed border-border rounded-xl p-6 text-center bg-muted/20 hover:bg-muted/40 transition-colors cursor-pointer"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*,video/mp4,video/webm,.m4a"
                    className="hidden"
                    onChange={(e) => handleFileChosen(e.target.files?.[0])}
                  />
                  {uploadFile ? (
                    <>
                      <FileAudio className="h-8 w-8 text-indigo-600 mx-auto mb-2" />
                      <p className="text-sm font-medium text-foreground truncate">{uploadFile.name}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {(uploadFile.size / (1024 * 1024)).toFixed(1)} MB · click to choose a different file
                      </p>
                    </>
                  ) : (
                    <>
                      <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm font-medium text-foreground">Click to choose or drag an audio file here</p>
                      <p className="text-xs text-muted-foreground mt-1">MP3, WAV, M4A, AAC, OGG or WebM</p>
                    </>
                  )}
                </div>
              )}

              <div className="flex justify-end pt-1">
                {audioSource === "upload" ? (
                  <Button
                    onClick={saveUpload}
                    disabled={!uploadFile}
                    className="gap-2 h-10 px-5 bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    <Upload className="h-4 w-4" />
                    <span className="font-semibold">Save Lesson</span>
                  </Button>
                ) : (
                  <Button
                    onClick={startRecording}
                    disabled={isAsking}
                    className="gap-2 h-10 px-5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white shadow-md shadow-rose-500/25"
                  >
                    {isAsking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mic className="h-4 w-4" />}
                    <span className="font-semibold">
                      {isAsking ? (audioSource === "screen" ? "Choose a tab to share…" : "Allow the microphone…") : "Start Recording"}
                    </span>
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* STEP 2: RECORDING */}
          {step === "recording" && (
            <div className="flex flex-col items-center justify-center py-6 space-y-6 text-center">
              <div className="relative flex items-center justify-center">
                <span className={`absolute inline-flex h-20 w-20 rounded-full bg-red-500/20 ${isPaused ? "" : "animate-ping"}`}></span>
                <div className={`h-14 w-14 rounded-full text-white flex items-center justify-center shadow-lg ${isPaused ? "bg-amber-500 shadow-amber-500/40" : "bg-red-600 shadow-red-500/40"}`}>
                  {audioSource === "screen" ? <Radio className="h-7 w-7" /> : <Mic className="h-7 w-7" />}
                </div>
              </div>

              <div>
                <div className="text-4xl font-mono font-bold tracking-tight text-foreground">
                  {formatDuration(elapsedMs / 1000)}
                </div>
                <div className="flex items-center justify-center gap-2 mt-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${isPaused ? "bg-amber-500" : "bg-red-500 animate-pulse"}`}></span>
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {isPaused ? "Paused" : "Recording"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  <strong className="text-foreground">{title.trim() || "Untitled lesson"}</strong> ({subject})
                </p>
              </div>

              {/* Live level meter: moves with the actual sound */}
              <div className="w-full max-w-md h-16 bg-muted/40 rounded-xl p-3 flex items-center justify-center gap-1.5 border border-border overflow-hidden">
                {levels.map((height, i) => (
                  <div
                    key={i}
                    style={{ height: `${height}px` }}
                    className="w-1.5 bg-gradient-to-t from-red-600 to-indigo-600 rounded-full transition-all duration-75"
                  />
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground -mt-3">
                If the bars don&apos;t move when someone speaks, the wrong microphone may be selected.
              </p>

              <div className="flex items-center gap-3 pt-2">
                <Button onClick={togglePause} variant="outline" size="sm" className="gap-2 h-10 px-4">
                  {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                  <span>{isPaused ? "Resume" : "Pause"}</span>
                </Button>

                <Button
                  onClick={stopRecording}
                  size="sm"
                  className="gap-2 h-10 px-5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white shadow-md shadow-rose-500/25"
                >
                  <Square className="h-4 w-4 fill-white" />
                  <span className="font-semibold">Stop & Save</span>
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: SAVING */}
          {step === "saving" && (
            <div className="flex flex-col items-center justify-center py-12 space-y-4 text-center">
              <Loader2 className="h-10 w-10 text-indigo-600 animate-spin" />
              <div className="w-full max-w-xs space-y-1.5">
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-violet-600 to-sky-500 rounded-full transition-all duration-200"
                    style={{ width: `${Math.round(uploadProgress * 100)}%` }}
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  {uploadProgress < 1 ? `Uploading… ${Math.round(uploadProgress * 100)}%` : "Finishing up…"}
                </p>
              </div>
            </div>
          )}

          {/* STEP 3b: UPLOAD FAILED (the recording is kept in memory) */}
          {step === "failed" && failedUpload && (
            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  Your recording ({formatDuration(failedUpload.seconds)})
                </p>
                <AudioPlayer blob={failedUpload.blob} title={title.trim() || "lesson-recording"} />
                <p className="text-xs text-muted-foreground mt-2">
                  Use the download button to keep a copy on your computer, just in case.
                </p>
              </div>
              <div className="flex justify-end gap-2.5">
                <Button variant="outline" onClick={handleModalClose}>Discard</Button>
                <Button
                  onClick={() => saveLesson(failedUpload.blob, failedUpload.seconds)}
                  className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                  Try Again
                </Button>
              </div>
            </div>
          )}

          {/* STEP 4: DONE */}
          {step === "done" && savedLesson && (
            <div className="space-y-5">
              <div className="flex items-center gap-3 p-4 rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40">
                <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-foreground truncate">{savedLesson.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {savedLesson.duration} · {savedLesson.subject}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  Listen back
                </p>
                <AudioPlayer blob={savedBlob} title={savedLesson.title} />
              </div>

              <p className="text-xs text-muted-foreground">
                Saved to your account, so you can play it from any browser after logging in.{" "}
                {savedLesson.processingStatus === "queued"
                  ? "AI notes are being made now. They'll appear in your library in a few minutes."
                  : "Open the lesson from your library to generate AI notes."}
              </p>

              <div className="flex justify-end gap-2.5">
                <Button variant="outline" onClick={resetState}>Record Another</Button>
                <Button onClick={handleModalClose} className="bg-indigo-600 hover:bg-indigo-700 text-white">Done</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
