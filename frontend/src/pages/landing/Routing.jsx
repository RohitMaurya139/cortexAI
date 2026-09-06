import { ChevronDown, Code, GitFork } from 'lucide-react'
import { Kicker } from '../../components/ui'
import RouterRing from './RouterRing'

function Routing() {
    return (
        <section id="routing" className="relative scroll-mt-[90px] overflow-hidden px-6 pt-[104px]">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-20 -ml-[410px] h-[560px] w-[820px] opacity-90 blur-[70px]"
                style={{ background: "radial-gradient(ellipse at center, var(--color-accent-900), transparent 64%)" }}
            />

            <div className="relative mx-auto max-w-[1200px]">
                <Kicker data-reveal className="mb-[18px]">How routing works</Kicker>
                <h2 data-reveal className="m-0 max-w-[28rem] text-[clamp(26px,3.4vw,42px)]">
                    One message in, the right specialist out
                </h2>
                <p data-reveal className="mt-5 max-w-[34rem] text-[16px] leading-[1.65] text-neutral-400">
                    A router reads the request before anything else runs, then hands it on.
                    Attaching a file decides it outright — and you can always skip the router and
                    pick an agent yourself.
                </p>

                <div className="mt-[52px] grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] items-center gap-11">
                    <RouterRing />

                    <div className="flex flex-col gap-3">
                        <div data-reveal className="rounded-[22px] border border-stroke-soft bg-glass px-6 py-5 shadow-highlight backdrop-blur-[14px]">
                            <Kicker muted>You typed</Kicker>
                            <p className="mt-[11px] text-[16px] leading-[1.5] text-text">
                                “Build a responsive pricing page for my SaaS.”
                            </p>
                        </div>

                        <div data-reveal className="flex justify-center text-accent-400">
                            <ChevronDown width={22} height={22} aria-hidden="true" />
                        </div>

                        <div
                            data-reveal
                            className="bg-grad flex items-center gap-4 rounded-[22px] p-px shadow-[0_18px_44px_-22px_var(--color-accent-600)]"
                        >
                            <div className="flex w-full items-center gap-4 rounded-[21px] bg-bg px-6 py-5">
                                <span className="bg-grad flex h-[46px] w-[46px] flex-shrink-0 items-center justify-center rounded-full text-bg">
                                    <GitFork width={21} height={21} aria-hidden="true" />
                                </span>
                                <div>
                                    <Kicker muted tone="text-accent-300">Router · 0 credits</Kicker>
                                    <p className="mt-2 text-[14.5px] leading-[1.45] text-neutral-300">
                                        Reads it as a build request, not a question
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div data-reveal className="flex justify-center text-accent-2-400">
                            <ChevronDown width={22} height={22} aria-hidden="true" />
                        </div>

                        <div
                            data-reveal
                            className="flex items-center gap-4 rounded-[22px] border border-accent-2-700 bg-accent-2-900 px-6 py-5 shadow-highlight"
                        >
                            <span className="flex h-[46px] w-[46px] flex-shrink-0 items-center justify-center rounded-full bg-accent-2-400 text-bg">
                                <Code width={21} height={21} aria-hidden="true" />
                            </span>
                            <div>
                                <Kicker muted tone="text-accent-2-300">Code agent · 10 credits</Kicker>
                                <p className="mt-2 text-[14.5px] leading-[1.45] text-accent-2-100">
                                    index.html · style.css · script.js, open in the editor
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}

export default Routing
