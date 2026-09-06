import { Check } from 'lucide-react'
import { Button, Kicker, Mono } from '../../components/ui'
import { CREDIT_COSTS, PLANS } from './content'
import { useSignIn } from './useSignIn'

/* Every card opens with a 23px reserved row.

   On Pro that row holds the "Best value" badge; on Free and Starter it is an
   empty spacer. This is what keeps the three kickers, headings and prices on
   the same baselines. "Best value" in Unbounded measures 108px and the kicker
   115px — 233px cannot share a 208px line, so they must not compete for one.
   Do not remove the spacer or move the badge inline. */
const RESERVED_ROW = 23

function Features({ items }) {
    return (
        <ul className="m-0 mt-[26px] flex flex-1 list-none flex-col gap-3 p-0">
            {items.map(item => (
                <li key={item} className="flex gap-[10px] text-[14.5px] text-neutral-300">
                    <Check width={17} height={17} aria-hidden="true" className="mt-[2px] flex-shrink-0 text-accent-2-400" />
                    {item}
                </li>
            ))}
        </ul>
    )
}

function PlanCard({ plan, onAction, busy }) {
    if (plan.featured) {
        return (
            <div
                data-reveal
                className="relative overflow-hidden rounded-lg bg-stroke shadow-[0_30px_70px_-34px_var(--color-accent-500)]"
            >
                {/* The rotating conic border. overflow:hidden on the parent is what
                    clips it back into a border rather than a spinning square. */}
                <div
                    aria-hidden="true"
                    className="animate-spin-slow absolute left-1/2 top-1/2 -ml-[75%] -mt-[75%] aspect-square w-[150%]"
                    style={{
                        background: "conic-gradient(from 0deg, transparent 0deg, var(--color-accent-2-400) 40deg, var(--color-accent-400) 90deg, transparent 150deg, transparent 360deg)",
                    }}
                />
                <div className="relative z-2 m-px box-border flex h-full flex-col rounded-[25px] bg-bg p-8">
                    <div className="flex justify-end" style={{ height: RESERVED_ROW }}>
                        <span className="bg-grad rounded-full px-[13px] py-[5px] font-heading text-[9.5px] font-bold uppercase tracking-[.1em] text-bg shadow-[0_6px_18px_-8px_var(--color-accent-500)]">
                            {plan.badge}
                        </span>
                    </div>
                    <Kicker muted tone="text-accent-300">{plan.kicker}</Kicker>
                    <h3 className="mt-[14px] text-[21px]">{plan.name}</h3>
                    <p className="mt-5 flex items-baseline gap-[9px]">
                        <span className="font-heading text-[38px] font-bold leading-none tracking-[-.03em] text-text">{plan.price}</span>
                        <span className="text-[14px] text-neutral-400">{plan.credits}</span>
                    </p>
                    <Features items={plan.features} />
                    <Button variant="primary" size="block-strong" className="mt-[26px]" onClick={onAction} loading={busy}>
                        {plan.cta}
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <div
            data-reveal
            className="flex flex-col rounded-lg border border-stroke-soft bg-glass p-8 shadow-highlight backdrop-blur-[14px]"
        >
            {/* Empty spacer, not decoration — it holds the shared baseline. */}
            <div aria-hidden="true" style={{ height: RESERVED_ROW }} />
            <Kicker muted>{plan.kicker}</Kicker>
            <h3 className="mt-[14px] text-[21px]">{plan.name}</h3>
            <p className="mt-5 flex items-baseline gap-[9px]">
                <span className="font-heading text-[38px] font-bold leading-none tracking-[-.03em] text-text">{plan.price}</span>
                <span className="text-[14px] text-neutral-500">{plan.credits}</span>
            </p>
            <Features items={plan.features} />
            <Button variant="outline" size="block" className="mt-[26px]" onClick={onAction} disabled={busy}>
                {plan.cta}
            </Button>
        </div>
    )
}

function Pricing() {
    const { signIn, busy } = useSignIn()

    return (
        <section id="pricing" className="relative scroll-mt-[90px] overflow-hidden px-6 pt-[104px]">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-[160px] top-10 h-[520px] w-[520px] rounded-full opacity-70 blur-[70px]"
                style={{ background: "radial-gradient(circle, var(--color-accent-2-900), transparent 66%)" }}
            />

            <div className="relative mx-auto max-w-[1200px]">
                <Kicker data-reveal className="mb-[18px]">Credits</Kicker>
                <h2 data-reveal className="m-0 max-w-[24rem] text-[clamp(26px,3.4vw,42px)]">
                    Pay for what you actually run
                </h2>
                <p data-reveal className="mt-5 max-w-[34rem] text-[16px] leading-[1.65] text-neutral-400">
                    Top-ups are one-off purchases, not a recurring charge. Every account starts with
                    100 credits, and a quick question never costs what a generated project does.
                </p>

                <div className="mt-11 grid grid-cols-[repeat(auto-fit,minmax(min(100%,248px),1fr))] gap-4">
                    {PLANS.map(plan => (
                        <PlanCard key={plan.id} plan={plan} onAction={signIn} busy={busy} />
                    ))}
                </div>

                <div
                    data-reveal
                    className="mt-4 rounded-lg border border-stroke-soft bg-glass px-8 py-[26px] shadow-highlight backdrop-blur-[14px]"
                >
                    <Kicker muted className="mb-[18px]">What a request costs</Kicker>
                    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-x-8 gap-y-[10px]">
                        {CREDIT_COSTS.map(([label, cost]) => (
                            <div
                                key={label}
                                className="flex items-baseline justify-between gap-3 border-b border-stroke-soft pb-[9px]"
                            >
                                <span className="text-[14.5px] text-neutral-400">{label}</span>
                                <Mono className="text-[15px] text-accent-2-300">{cost}</Mono>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    )
}

export default Pricing
