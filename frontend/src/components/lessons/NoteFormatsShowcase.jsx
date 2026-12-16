import { useState } from "react"
import {
  BookOpen,
  Layers,
  HelpCircle,
  FileText,
  Sparkles,
  CheckCircle2,
  Brain,
  TableProperties
} from "lucide-react"
import { Badge } from "@/components/ui/badge"

const NOTE_FORMATS = [
  {
    id: "cornell",
    name: "Cornell Notes",
    tagline: "Academic Gold Standard",
    icon: TableProperties,
    description: "Two-column system: the left column has questions and cues for active recall, the right column has the detailed notes, and a summary sits at the bottom.",
    sample: {
      type: "cornell",
      cues: [
        { cue: "What is photosynthesis?", note: "Plants use light energy to turn carbon dioxide and water into glucose and oxygen. It happens in the chloroplasts." },
        { cue: "Light-dependent stage", note: "Takes place in the thylakoid membranes. Light splits water (photolysis), releasing oxygen and making ATP and reduced NADP." },
        { cue: "Calvin cycle", note: "Takes place in the stroma. ATP and reduced NADP from the first stage are used to fix CO2 into glucose." }
      ],
      summary: "Photosynthesis has two linked stages: the light-dependent reactions make ATP and reduced NADP, and the Calvin cycle uses them to make glucose."
    }
  },
  {
    id: "summary",
    name: "Executive Summary",
    tagline: "Fast Review & Takeaways",
    icon: FileText,
    description: "A short, dense summary for quick revision before a test. Leaves out the waffle and keeps the key ideas.",
    sample: {
      type: "summary",
      headline: "The lesson explained how plants turn light energy into chemical energy in glucose.",
      takeaways: [
        "Chlorophyll in the chloroplasts absorbs mainly red and blue light.",
        "The rate of photosynthesis is limited by light intensity, CO2 concentration and temperature.",
        "The glucose made is used for respiration, or stored as starch."
      ],
      formulas: [
        "6CO2 + 6H2O → C6H12O6 + 6O2"
      ]
    }
  },
  {
    id: "flashcards",
    name: "Active Recall Flashcards",
    tagline: "Long-Term Retention",
    icon: Layers,
    description: "Question-and-answer cards made from the lesson, so you can test yourself instead of rereading.",
    sample: {
      type: "flashcards",
      cards: [
        { q: "Where in the chloroplast does the Calvin cycle happen?", a: "In the stroma." },
        { q: "What is photolysis?", a: "Splitting water using light energy, which releases oxygen, protons and electrons." },
        { q: "Name three limiting factors of photosynthesis.", a: "Light intensity, carbon dioxide concentration and temperature." }
      ]
    }
  },
  {
    id: "quiz",
    name: "Self-Check Practice Quiz",
    tagline: "Instant Exam Readiness",
    icon: HelpCircle,
    description: "Multiple-choice questions that test how well you understood the lesson, each with an explanation of the right answer.",
    sample: {
      type: "quiz",
      question: "A plant is in bright light at 25 °C but the rate of photosynthesis stops rising. What is most likely limiting it?",
      options: [
        "Light intensity",
        "Carbon dioxide concentration",
        "The amount of chlorophyll made overnight",
        "The size of the roots"
      ],
      correct: 1,
      explanation: "Light and temperature are already high, so the factor in shortest supply is most likely carbon dioxide."
    }
  }
]

export default function NoteFormatsShowcase() {
  const [selectedFormat, setSelectedFormat] = useState("cornell")
  const current = NOTE_FORMATS.find(f => f.id === selectedFormat) || NOTE_FORMATS[0]

  return (
    <section id="note-types" className="scroll-mt-16 py-16 sm:py-24 border-t border-border/60 bg-muted/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <Badge variant="secondary" className="gap-1.5 px-3 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            Any Note Type You Like
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            One Lesson. <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">Every Study Style.</span>
          </h2>
          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
            Different brains learn differently. LessonLink turns your recording into whichever study system matches your workflow — switch between formats anytime.
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center justify-center gap-2 flex-wrap">
          {NOTE_FORMATS.map((fmt) => {
            const Icon = fmt.icon
            const isSelected = selectedFormat === fmt.id
            return (
              <button
                key={fmt.id}
                onClick={() => setSelectedFormat(fmt.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  isSelected
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25 scale-[1.02]"
                    : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{fmt.name}</span>
              </button>
            )
          })}
        </div>

        {/* Dynamic Interactive Preview Card */}
        <div className="max-w-4xl mx-auto rounded-2xl border border-border bg-card shadow-xl overflow-hidden">
          {/* Card Top Info */}
          <div className="p-5 sm:p-6 border-b border-border bg-muted/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base text-foreground">{current.name}</span>
                <span className="text-xs px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-medium">
                  {current.tagline}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1 max-w-xl">
                {current.description}
              </p>
            </div>
            <div className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-1.5 self-start sm:self-center">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Generated from 1 audio recording</span>
            </div>
          </div>

          {/* Card Body by format */}
          <div className="p-6">
            {current.sample.type === "cornell" && (
              <div className="border border-border rounded-xl overflow-hidden divide-y divide-border text-xs">
                <div className="grid grid-cols-12 bg-muted/50 font-bold p-3 uppercase tracking-wider text-muted-foreground divide-x divide-border">
                  <div className="col-span-4">Cues & Prompts</div>
                  <div className="col-span-8 pl-3">Notes</div>
                </div>
                {current.sample.cues.map((c, i) => (
                  <div key={i} className="grid grid-cols-12 p-3 divide-x divide-border">
                    <div className="col-span-4 font-semibold text-indigo-600 dark:text-indigo-400">{c.cue}</div>
                    <div className="col-span-8 pl-3 text-foreground/90">{c.note}</div>
                  </div>
                ))}
                <div className="p-3.5 bg-muted/20">
                  <span className="font-bold uppercase text-[10px] tracking-wider text-muted-foreground block mb-0.5">Summary</span>
                  <p className="text-foreground/90">{current.sample.summary}</p>
                </div>
              </div>
            )}

            {current.sample.type === "summary" && (
              <div className="space-y-4 text-xs">
                <div className="p-3.5 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/60 font-medium text-foreground">
                  {current.sample.headline}
                </div>
                <div className="space-y-2">
                  <div className="font-bold uppercase tracking-wider text-muted-foreground text-[11px]">Key Principles</div>
                  {current.sample.takeaways.map((t, i) => (
                    <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-lg border border-border/80 bg-muted/15">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span className="text-foreground/90">{t}</span>
                    </div>
                  ))}
                </div>
                <div className="p-3 bg-muted/40 rounded-lg border border-border font-mono text-center text-sm font-bold text-foreground">
                  {current.sample.formulas[0]}
                </div>
              </div>
            )}

            {current.sample.type === "flashcards" && (
              <div className="grid sm:grid-cols-3 gap-3">
                {current.sample.cards.map((c, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-gradient-to-br from-card to-muted/20 flex flex-col justify-between h-44 shadow-xs"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">Card 0{i + 1}</span>
                      <p className="font-semibold text-xs text-foreground mt-1">{c.q}</p>
                    </div>
                    <div className="border-t border-border pt-2 text-[11px] text-muted-foreground">
                      <strong className="text-foreground">Answer:</strong> {c.a}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {current.sample.type === "quiz" && (
              <div className="space-y-3 text-xs max-w-xl mx-auto">
                <div className="font-semibold text-sm text-foreground">{current.sample.question}</div>
                <div className="space-y-2">
                  {current.sample.options.map((opt, i) => (
                    <div
                      key={i}
                      className={`p-3 rounded-lg border text-xs flex items-center justify-between ${
                        i === current.sample.correct
                          ? "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-medium"
                          : "border-border bg-muted/10 text-muted-foreground"
                      }`}
                    >
                      <span>{opt}</span>
                      {i === current.sample.correct && (
                        <span className="text-[10px] font-bold text-emerald-600 uppercase bg-emerald-100 dark:bg-emerald-900 px-1.5 py-0.5 rounded">
                          Correct
                        </span>
                      )}
                    </div>
                  ))}
                </div>
                <div className="p-3 bg-muted/30 rounded-lg text-muted-foreground text-[11px]">
                  💡 <strong>Explanation:</strong> {current.sample.explanation}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
