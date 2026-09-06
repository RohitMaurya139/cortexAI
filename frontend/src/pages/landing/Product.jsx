import { Download, Image as ImageIcon, Presentation } from 'lucide-react'
import { Kicker } from '../../components/ui'

const ICONS = { download: Download, presentation: Presentation, image: ImageIcon }

const OUTPUTS = [
    { id: "pdf", icon: "download", title: "Quarterly report.pdf", meta: "Six sections · time-limited link" },
    { id: "ppt", icon: "presentation", title: "Product launch.pptx", meta: "Eight slides · cover to close" },
    { id: "img", icon: "image", title: "Generated image", meta: "Opens full-size in the thread" },
]

function Product() {
    return (
        <section id="product" className="scroll-mt-[90px] px-6 pt-[104px]">
            <div className="mx-auto max-w-[1200px]">
                <Kicker data-reveal className="mb-[18px]">The workspace</Kicker>
                <h2 data-reveal className="m-0 max-w-[26rem] text-[clamp(26px,3.4vw,42px)]">
                    Answers arrive where they belong
                </h2>
                <p data-reveal className="mt-5 max-w-[34rem] text-[16px] leading-[1.65] text-neutral-400">
                    A code request opens an editor with a live preview. A document request returns a
                    file. Not everything has to be a chat bubble.
                </p>

                <div className="mt-10 grid grid-cols-[repeat(auto-fit,minmax(min(100%,250px),1fr))] gap-4">
                    {OUTPUTS.map(({ id, icon, title, meta }) => {
                        const Icon = ICONS[icon]
                        return (
                            <div
                                key={id}
                                data-reveal
                                className="flex items-center gap-4 rounded-lg border border-stroke-soft bg-glass px-6 py-[22px]
                                           shadow-highlight backdrop-blur-[14px]
                                           transition-[transform,border-color] duration-300 ease-out-quint
                                           hover:-translate-y-[4px] hover:border-stroke"
                            >
                                <span className="flex h-[46px] w-[46px] flex-shrink-0 items-center justify-center rounded-md border border-stroke bg-glass-2 text-accent-300">
                                    <Icon width={21} height={21} aria-hidden="true" />
                                </span>
                                {/* min-w-0 releases the flex item's automatic minimum, which
                                    is min-content and therefore as wide as the longest word
                                    here — "report.pdf" measures 96px against the 20.8px this
                                    column has left at a 200px viewport, so without it the
                                    text does not wrap, it escapes the card and then the page.
                                    break-words is the second half and cannot be dropped:
                                    overflow-wrap only breaks a word that has a line to
                                    itself and still does not fit, so it never fires at any
                                    width where the copy already fits, and min-w-0 alone
                                    would just move the overflow inside the card. */}
                                <div className="min-w-0">
                                    <p className="m-0 break-words font-heading text-[15px] font-semibold tracking-[-.01em] text-text">{title}</p>
                                    <p className="mb-0 mt-[6px] break-words text-[13.5px] text-neutral-500">{meta}</p>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        </section>
    )
}

export default Product
