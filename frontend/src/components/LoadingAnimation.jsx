import { useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'

// The agents that produce a file stream no tokens, so the wait is longer and
// worth naming rather than leaving as a generic spinner.
const AGENT_LABELS = {
    pdf: "Writing your document",
    ppt: "Building your slides",
    vision: "Generating your image",
    coding: "Writing code",
    search: "Searching the web",
    pdfRag: "Reading your PDF",
    imageAnalyzer: "Looking at your image",
}

const FALLBACK = ["Thinking", "Working on it"]

function LoadingAnimation({ label: agent }) {
    const [index, setIndex] = useState(0)

    useEffect(() => {
        // Only cycles while the agent is unknown; once it is named the label is
        // stable and shifting text would just be noise.
        if (agent) return
        const interval = setInterval(() => setIndex(i => (i + 1) % FALLBACK.length), 2400)
        return () => clearInterval(interval)
    }, [agent])

    const label = AGENT_LABELS[agent] ?? FALLBACK[index]

    return (
        <div className="flex gap-3" role="status" aria-live="polite">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-accent-line bg-accent-soft">
                <Sparkles size={13} className="animate-pulse text-accent-ink" aria-hidden="true" />
            </div>

            <div className="flex items-center gap-2 pt-1">
                <span className="text-sm text-ink-subtle">{label}</span>
                <span className="flex gap-1" aria-hidden="true">
                    {[0, 150, 300].map((delay) => (
                        <span
                            key={delay}
                            className="h-1 w-1 animate-bounce rounded-full bg-ink-subtle"
                            style={{ animationDelay: `${delay}ms`, animationDuration: "1s" }}
                        />
                    ))}
                </span>
            </div>
        </div>
    )
}

export default LoadingAnimation
