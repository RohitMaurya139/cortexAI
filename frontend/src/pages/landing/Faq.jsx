import { ChevronDown } from 'lucide-react'
import { Kicker } from '../../components/ui'
import { FAQS } from './content'

/* Native <details>, so the answers are reachable without JS and the open state
   is the browser's. The chevron rotates 180deg on open via group-open. */
function Faq() {
    return (
        <section id="faq" className="scroll-mt-[90px] px-6 pt-[104px]">
            <div className="mx-auto grid max-w-[1200px] grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-11">
                <div>
                    <Kicker data-reveal className="mb-[18px]">Questions</Kicker>
                    <h2 data-reveal className="m-0 max-w-[16rem] text-[clamp(26px,3.4vw,42px)]">
                        Before you sign in
                    </h2>
                </div>

                <div className="flex flex-col gap-[10px]">
                    {FAQS.map((faq, i) => (
                        <details
                            key={faq.q}
                            data-reveal
                            open={i === 0}
                            className="group rounded-[20px] border border-stroke-soft bg-glass px-6 py-5 shadow-highlight backdrop-blur-[14px]"
                        >
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-heading text-[15px] font-semibold tracking-[-.01em] text-text">
                                {/* The question is wrapped rather than left as a bare text node
                                    so it can carry these two. As an anonymous flex item it still
                                    took min-width:auto, i.e. min-content, so a question wider
                                    than its column stopped wrapping and shoved the chevron out
                                    of the card and off the page instead. An explicit span is
                                    laid out identically to the anonymous item it replaces —
                                    both are block-level flex items — so nothing moves at any
                                    width where the question already fits. Same pairing as the
                                    output cards in Product.jsx: min-w-0 lets the item shrink,
                                    break-words breaks the one word that then cannot fit. */}
                                <span className="min-w-0 break-words">{faq.q}</span>
                                <ChevronDown
                                    width={20}
                                    height={20}
                                    aria-hidden="true"
                                    className="flex-shrink-0 text-accent-300 transition-transform duration-250 ease-out-quint group-open:rotate-180"
                                />
                            </summary>
                            <p className="mt-[14px] max-w-[38rem] text-[14.5px] leading-[1.65] text-neutral-400">
                                {faq.a}
                            </p>
                        </details>
                    ))}
                </div>
            </div>
        </section>
    )
}

export default Faq
