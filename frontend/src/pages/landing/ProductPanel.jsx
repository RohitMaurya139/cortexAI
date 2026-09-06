import { ArrowUp, GitFork, RotateCcw, Sparkles, Zap } from 'lucide-react'
import { useStream } from './motion'

const STREAM_TEXT = "Three tiers, collapsing to one column under 640px. The middle tier is marked as recommended"

/* Syntax colouring is data rather than markup so the block stays readable. */
const CODE = [
    [["<section ", "tag"], ["class", "attr"], ["=", "punct"], ['"pricing"', "str"], [">", "tag"]],
    [["  <h2>", "tag"], ["Simple pricing", "plain"], ["</h2>", "tag"]],
    [["  <div ", "tag"], ["class", "attr"], ["=", "punct"], ['"tiers"', "str"], [">", "tag"]],
    [["    <article ", "tag"], ["class", "attr"], ["=", "punct"], ['"tier"', "str"], ["/>", "tag"]],
    [["  </div>", "tag"]],
    [["</section>", "tag"]],
]

const TOKEN = {
    tag: "text-accent-300",
    attr: "text-accent-2-300",
    punct: "text-neutral-400",
    str: "text-neutral-200",
    plain: "text-neutral-300",
}

function FloatingCard({ side, label, value, unit, children, style }) {
    return (
        <div
            aria-hidden="true"
            className="animate-float-card absolute z-3 flex flex-col rounded-[20px] border border-stroke p-[15px_17px]
                       backdrop-blur-[18px] shadow-[var(--shadow-highlight),0_26px_50px_-24px_#000]"
            style={{
                background: "color-mix(in srgb, var(--color-bg) 78%, transparent)",
                ...(side === "left" ? { left: -14, top: 96 } : { right: -10, bottom: 66 }),
                ...style,
            }}
        >
            <span className="text-[10.5px] font-medium uppercase tracking-[.11em] text-neutral-500">{label}</span>
            <span className="mt-[7px] font-heading text-[22px] font-bold tracking-[-.02em] text-text">
                {value}{" "}
                <span className="font-body text-[13px] font-medium text-neutral-400">{unit}</span>
            </span>
            <span className="mt-[7px]">{children}</span>
        </div>
    )
}

function ProductPanel({ showFloaters }) {
    const streamed = useStream(STREAM_TEXT)

    return (
        <div data-reveal className="relative mx-auto mt-[60px] max-w-[1080px]">
            <div
                className="relative z-2 rounded-lg border border-stroke bg-glass p-[14px] backdrop-blur-[24px]
                           shadow-[var(--shadow-highlight),0_50px_100px_-40px_#000]"
            >
                <div
                    className="relative overflow-hidden rounded-[20px] border border-stroke-soft"
                    style={{ background: "color-mix(in srgb, var(--color-bg) 82%, transparent)" }}
                >
                    <div
                        aria-hidden="true"
                        className="animate-scan pointer-events-none absolute inset-x-0 top-0 z-3 h-4 opacity-[.22]"
                        style={{ background: "linear-gradient(180deg, transparent, var(--color-accent-2-700), transparent)" }}
                    />

                    {/* window chrome */}
                    <div className="flex items-center gap-[10px] border-b border-stroke-soft px-[18px] py-[13px]">
                        <span className="flex gap-[6px]" aria-hidden="true">
                            {[0, 1, 2].map(i => <span key={i} className="h-[10px] w-[10px] rounded-full bg-neutral-700" />)}
                        </span>
                        <span className="font-mono text-[12px] text-neutral-500">cortexai · responsive pricing page</span>
                        <span className="ml-auto inline-flex items-center gap-[7px] rounded-full bg-accent-2-900 px-[11px] py-1 text-[12px] font-medium text-accent-2-300">
                            <span className="h-[6px] w-[6px] rounded-full bg-accent-2-400" aria-hidden="true" />
                            68 credits
                        </span>
                    </div>

                    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-0">
                        {/* conversation */}
                        <div className="flex flex-col gap-4 border-r border-stroke-soft p-[22px]">
                            <div className="bg-grad max-w-[80%] self-end rounded-[18px_18px_6px_18px] px-4 py-[11px] text-[14px] leading-[1.5] text-bg">
                                Build a responsive SaaS pricing page with three tiers.
                            </div>

                            <div className="inline-flex select-none items-center gap-[9px] self-start rounded-full border border-accent-700 bg-accent-900 px-[14px] py-[7px] text-[12px] font-medium text-accent-200">
                                <GitFork width={13} height={13} aria-hidden="true" />
                                Router → <span className="text-accent-2-300">Code agent</span>
                            </div>

                            <div className="flex min-h-[76px] gap-3">
                                <span className="bg-grad flex h-[30px] w-[30px] flex-shrink-0 items-center justify-center rounded-full text-bg">
                                    <Sparkles width={14} height={14} aria-hidden="true" />
                                </span>
                                <p className="m-0 text-[14px] leading-[1.6] text-neutral-300">
                                    {streamed}
                                    <span
                                        aria-hidden="true"
                                        className="animate-caret ml-[2px] inline-block h-[1em] w-[2px] translate-y-[.15em] rounded-full bg-accent-2-400"
                                    />
                                </p>
                            </div>

                            <div className="mt-auto flex items-center gap-2 rounded-full border border-stroke-soft bg-glass py-[9px] pl-4 pr-[9px]">
                                <span className="flex-1 text-[14px] text-neutral-500">Ask anything…</span>
                                <span className="inline-flex items-center gap-[6px] rounded-full bg-glass-2 px-[11px] py-[5px] text-[12px] font-medium text-neutral-300">
                                    <Zap width={12} height={12} aria-hidden="true" />Auto
                                </span>
                                <span className="bg-grad flex h-8 w-8 items-center justify-center rounded-full text-bg">
                                    <ArrowUp width={15} height={15} aria-hidden="true" />
                                </span>
                            </div>
                        </div>

                        {/* editor */}
                        <div style={{ background: "color-mix(in srgb, #000 22%, transparent)" }}>
                            <div className="flex gap-[6px] border-b border-stroke-soft px-[14px] py-[11px]">
                                <span className="rounded-full bg-glass-2 px-3 py-1 font-mono text-[11px] text-text">index.html</span>
                                <span className="px-3 py-1 font-mono text-[11px] text-neutral-500">style.css</span>
                                <span className="px-3 py-1 font-mono text-[11px] text-neutral-500">script.js</span>
                            </div>
                            <pre className="m-0 overflow-x-auto px-[18px] py-4 font-mono text-[12.5px] leading-[1.85] text-neutral-400">
                                <code>
                                    {CODE.map((line, i) => (
                                        <span key={i} className="block">
                                            {line.map(([text, kind], j) => (
                                                <span key={j} className={TOKEN[kind]}>{text}</span>
                                            ))}
                                        </span>
                                    ))}
                                </code>
                            </pre>
                        </div>
                    </div>
                </div>
            </div>

            {/* Only above 1180px — narrower than that they overlap the panel. */}
            {showFloaters && (
                <>
                    <FloatingCard side="left" label="This request" value="10" unit="credits">
                        <span className="flex items-center gap-[6px] text-[12px] text-accent-2-300">
                            <RotateCcw width={12} height={12} aria-hidden="true" />Refunded on failure
                        </span>
                    </FloatingCard>

                    <FloatingCard
                        side="right" label="Routed in" value="1" unit="step"
                        style={{ animationDuration: "9s", animationDirection: "reverse" }}
                    >
                        <span className="flex gap-[5px]">
                            <span className="h-[5px] w-[22px] rounded-full bg-accent-2-400" />
                            <span className="h-[5px] w-[22px] rounded-full bg-glass-2" />
                            <span className="h-[5px] w-[22px] rounded-full bg-glass-2" />
                        </span>
                    </FloatingCard>
                </>
            )}
        </div>
    )
}

export default ProductPanel
