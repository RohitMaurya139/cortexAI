import { Paperclip } from 'lucide-react'
import { Kicker, Mono, cn } from '../../components/ui'
import { AGENTS } from './content'

/* Seven cards on repeat(auto-fit, minmax(min(100%,260px), 1fr)). Code and
   Vision each span two columns so the seven fill nine cells with no dead slot
   at the end of the grid. Do not equalise them. */
function AgentCard({ agent }) {
    const Icon = agent.icon
    const span = agent.span === 2 ? "sm:col-span-2" : undefined

    if (agent.variant === "gradient") {
        return (
            <article
                data-reveal
                className={cn(
                    "bg-grad relative rounded-lg p-px shadow-[0_24px_60px_-30px_var(--color-accent-600)]",
                    "transition-transform duration-300 ease-out-quint hover:-translate-y-[5px]",
                    span
                )}
            >
                <div className="box-border h-full rounded-[25px] bg-bg p-[26px]">
                    <div className="flex items-start justify-between gap-3">
                        <span className="bg-grad flex h-[46px] w-[46px] items-center justify-center rounded-md text-bg">
                            <Icon width={21} height={21} aria-hidden="true" />
                        </span>
                        <Mono className="rounded-full bg-accent-900 px-[11px] py-1 text-[11px] text-accent-200">
                            {agent.cost}
                        </Mono>
                    </div>
                    <h3 className="mt-[22px] text-[20px]">{agent.name}</h3>
                    <p className="mt-[10px] max-w-[34rem] text-[14.5px] leading-[1.6] text-neutral-300">{agent.body}</p>
                </div>
            </article>
        )
    }

    if (agent.variant === "signal") {
        return (
            <article
                data-reveal
                className={cn(
                    "rounded-lg border border-accent-2-700 bg-accent-2-900 p-[26px] shadow-highlight",
                    "transition-transform duration-300 ease-out-quint hover:-translate-y-[5px]",
                    span
                )}
            >
                <div className="flex items-start justify-between gap-3">
                    <span className="flex h-[46px] w-[46px] items-center justify-center rounded-md bg-accent-2-400 text-bg">
                        <Icon width={21} height={21} aria-hidden="true" />
                    </span>
                    <Mono
                        className="rounded-full px-[11px] py-1 text-[11px] text-accent-2-200"
                        style={{ background: "color-mix(in srgb, #000 30%, transparent)" }}
                    >
                        {agent.cost}
                    </Mono>
                </div>
                <h3 className="mt-[22px] text-[20px] text-accent-2-100">{agent.name}</h3>
                <p className="mt-[10px] max-w-[34rem] text-[14.5px] leading-[1.6] text-accent-2-200">{agent.body}</p>
                {agent.note && (
                    <p
                        className="mt-[18px] inline-flex items-center gap-[7px] rounded-full px-[13px] py-[5px] text-[13px] font-medium text-accent-2-200"
                        style={{ background: "color-mix(in srgb, #000 30%, transparent)" }}
                    >
                        {/* anywhere, NOT break-words, and the difference is the whole fix.
                            This pill is inline-flex, so its width is shrink-to-fit —
                            min(max-content, available) floored by its content's MIN-CONTENT
                            contribution. Per css-text-3, overflow-wrap:break-word does not
                            change min-content; it only breaks a word once the line is
                            already too narrow. So on the fixed-width boxes (the output
                            cards, the FAQ summaries) break-words is right and min-w-0 does
                            the shrinking, but here there is no outer width to shrink into:
                            the pill sized itself to its longest word and hung 65.6px past
                            the card. overflow-wrap:anywhere is the one value that DOES
                            reduce min-content, so the pill can finally narrow.
                            No effect above the width where it used to overflow: line
                            breaking is identical to break-word, and max-content is
                            untouched, so min(max-content, available) is the same number. */}
                        <Paperclip width={13} height={13} aria-hidden="true" />
                        <span className="[overflow-wrap:anywhere]">{agent.note}</span>
                    </p>
                )}
            </article>
        )
    }

    return (
        <article
            data-reveal
            className={cn(
                "rounded-lg border border-stroke-soft bg-glass p-[26px] shadow-highlight backdrop-blur-[14px]",
                "transition-[transform,border-color,background-color] duration-300 ease-out-quint",
                "hover:-translate-y-[5px] hover:border-stroke hover:bg-glass-2",
                span
            )}
        >
            <div className="flex items-start justify-between gap-3">
                <span className="flex h-[46px] w-[46px] items-center justify-center rounded-md border border-stroke bg-glass-2 text-accent-300">
                    <Icon width={21} height={21} aria-hidden="true" />
                </span>
                <Mono className="rounded-full bg-accent-2-900 px-[11px] py-1 text-[11px] text-accent-2-300">
                    {agent.cost}
                </Mono>
            </div>
            <h3 className="mt-[22px] text-[20px]">{agent.name}</h3>
            <p className="mt-[10px] text-[14.5px] leading-[1.6] text-neutral-400">{agent.body}</p>
        </article>
    )
}

function Agents() {
    return (
        <section id="agents" className="scroll-mt-[100px] px-6 pt-[104px]">
            <div className="mx-auto max-w-[1200px]">
                <Kicker data-reveal className="mb-[18px]">The specialists</Kicker>
                <h2 data-reveal className="m-0 max-w-[24rem] text-[clamp(26px,3.4vw,42px)]">
                    Each one does a single job
                </h2>
                <p data-reveal className="mt-5 max-w-[34rem] text-[16px] leading-[1.65] text-neutral-400">
                    Every agent is unlocked on every account, free ones included. What differs is
                    what a request costs to run.
                </p>

                <div className="mt-11 grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-4">
                    {AGENTS.map(agent => <AgentCard key={agent.id} agent={agent} />)}
                </div>
            </div>
        </section>
    )
}

export default Agents
