import { useRef } from 'react'
import { ArrowRight } from 'lucide-react'
import { Button } from '../../components/ui'
import ProductPanel from './ProductPanel'
import { MARQUEE, STATS } from './content'
import { useCursorGlow, useViewport } from './motion'
import { useSignIn } from './useSignIn'

function MarqueeRow() {
    // Two copies with translateX(-50%): the shift is half the TOTAL width, so a
    // gap sitting *between* the copies would be counted and the loop would land
    // short. The gap lives inside each copy as padding-right, and the container
    // gap is 0 — then -50% is exactly one copy.
    const copy = (hidden) => (
        <span aria-hidden={hidden || undefined} className="inline-flex items-center gap-[14px] pr-[14px]">
            {MARQUEE.map(name => (
                <span
                    key={name}
                    className="whitespace-nowrap rounded-full bg-glass px-[18px] py-2 font-heading text-[12.5px]
                               font-semibold tracking-[.02em] text-neutral-300"
                >
                    {name}
                </span>
            ))}
        </span>
    )

    return (
        <div
            data-reveal
            className="mx-auto mt-9 max-w-[1080px] overflow-hidden"
            style={{
                maskImage: "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)",
                WebkitMaskImage: "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)",
            }}
        >
            <div className="animate-marquee flex w-max gap-0">
                {copy(false)}
                {copy(true)}
            </div>
        </div>
    )
}

function Hero() {
    const { signIn, busy, error } = useSignIn()
    const { showFloaters } = useViewport()
    const heroRef = useRef(null)
    const glowRef = useRef(null)

    useCursorGlow(heroRef, glowRef)

    return (
        <section id="top" ref={heroRef} className="relative overflow-hidden px-6 pt-[72px]">
            {/* grid floor, radial-masked */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{
                    maskImage: "radial-gradient(ellipse 95% 78% at 50% 32%, #000 34%, transparent 88%)",
                    WebkitMaskImage: "radial-gradient(ellipse 95% 78% at 50% 32%, #000 34%, transparent 88%)",
                }}
            >
                <div className="grid-floor" />
            </div>

            {/* cursor-following glow */}
            <div
                ref={glowRef}
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 -ml-[260px] -mt-[260px] h-[520px] w-[520px]
                           rounded-full opacity-[.22] blur-[50px] transition-transform duration-[350ms] ease-out-quint"
                style={{ background: "radial-gradient(circle, var(--color-accent-500), transparent 62%)" }}
            />

            {/* drifting orbs */}
            <div
                aria-hidden="true"
                className="animate-orb pointer-events-none absolute -top-[260px] left-1/2 -ml-[500px] h-[640px] w-[1000px]
                           opacity-80 blur-[80px]"
                style={{ background: "radial-gradient(ellipse at center, var(--color-accent-800), transparent 62%)" }}
            />
            <div
                aria-hidden="true"
                className="animate-orb pointer-events-none absolute -right-[180px] top-[120px] h-[520px] w-[520px]
                           rounded-full opacity-[.38] blur-[70px]"
                style={{
                    background: "radial-gradient(circle, var(--color-accent-2-800), transparent 66%)",
                    animationDuration: "18s",
                    animationDirection: "reverse",
                }}
            />

            <div className="relative mx-auto max-w-[1080px] text-center">
                {/* break-words, and only break-words. The clamp bottoms out at 30px,
                    where "experts" measures ~140px against the 97.2px this column has
                    at a 160px viewport, so the word overflowed the section and was the
                    last thing on the page still widening it. overflow-wrap:break-word
                    breaks a word ONLY once it has a line to itself and still does not
                    fit, so it cannot fire at any width where the headline fits — which
                    is why the display face must not get `anywhere` (Agents.jsx needs
                    that one, but it reduces min-content and would let a headline break
                    mid-word far more readily). It inherits, so the text-sheen span is
                    covered too; background-clip:text keeps working across line boxes. */}
                <h1
                    data-reveal
                    className="m-0 break-words text-[clamp(30px,5vw,60px)] leading-[1.02] tracking-[-.03em]"
                >
                    Ask anything.
                    <br />
                    <span className="text-sheen">Seven experts answer.</span>
                </h1>

                <p data-reveal className="mx-auto mt-7 max-w-[40rem] text-[17.5px] leading-[1.65] text-neutral-300">
                    Write code, search the live web, read your PDFs, build slides, generate images.
                    CortexAI reads what you asked for and hands it to the specialist built for that
                    job — then streams the answer back, word by word.
                </p>

                <p data-reveal className="mx-auto mt-[14px] max-w-[34rem] text-[15px] leading-[1.6] text-neutral-500">
                    No tool picker. No tab switching. One conversation.
                </p>

                <div data-reveal className="mt-9 flex flex-wrap justify-center gap-[11px]">
                    <Button
                        variant="primary" size="pill" lift loading={busy} onClick={signIn}
                        className="shadow-[0_14px_40px_-14px_var(--color-accent-500)] hover:shadow-[0_20px_50px_-14px_var(--color-accent-500)]"
                    >
                        Start free — 100 credits
                        {!busy && <ArrowRight width={18} height={18} aria-hidden="true" />}
                    </Button>
                    <Button variant="secondary" size="pill-glass" lift onClick={signIn} disabled={busy}>
                        Sign in with Google
                    </Button>
                </div>

                {error && <p role="alert" className="mt-4 text-[13.5px] text-danger">{error}</p>}

                <p data-reveal className="mt-[22px] text-[13.5px] text-neutral-500">
                    No card required · credits refunded when a request fails
                </p>
            </div>

            <ProductPanel showFloaters={showFloaters} />

            {/* stat strip — 1px gaps over a stroke background make the hairlines */}
            <div
                data-reveal
                className="relative mx-auto mt-11 grid max-w-[1080px] grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))]
                           gap-px overflow-hidden rounded-lg border border-stroke bg-stroke-soft"
            >
                {STATS.map(({ value, label }) => (
                    <div key={label} className="bg-glass px-[26px] py-6 backdrop-blur-[14px]">
                        <p className="m-0 font-heading text-[30px] font-bold tracking-[-.03em] text-text">
                            <span data-count={value}>{value}</span>
                        </p>
                        <p className="mb-0 mt-[6px] text-[13.5px] text-neutral-400">{label}</p>
                    </div>
                ))}
            </div>

            <MarqueeRow />
        </section>
    )
}

export default Hero
