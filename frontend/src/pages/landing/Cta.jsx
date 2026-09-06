import { ArrowRight } from 'lucide-react'
import { Button } from '../../components/ui'
import { useSignIn } from './useSignIn'

function Cta() {
    const { signIn, busy, error } = useSignIn()

    return (
        <section className="px-6 pt-[104px]">
            <div
                data-reveal
                className="relative mx-auto max-w-[1200px] overflow-hidden rounded-lg border border-stroke bg-glass
                           px-10 py-[76px] text-center backdrop-blur-[18px]
                           shadow-[var(--shadow-highlight),0_40px_90px_-50px_#000]"
            >
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                    style={{
                        maskImage: "radial-gradient(ellipse 88% 92% at 50% 42%, #000 30%, transparent 86%)",
                        WebkitMaskImage: "radial-gradient(ellipse 88% 92% at 50% 42%, #000 30%, transparent 86%)",
                    }}
                >
                    <div className="grid-floor" />
                </div>

                <div
                    aria-hidden="true"
                    className="animate-orb pointer-events-none absolute -top-[180px] left-1/2 -ml-[350px] h-[440px] w-[700px] opacity-[.55] blur-[60px]"
                    style={{
                        background: "radial-gradient(ellipse at center, var(--color-accent-700), transparent 66%)",
                        animationDuration: "12s",
                    }}
                />

                <div className="relative">
                    <h2 className="m-0 text-[clamp(26px,4vw,48px)]">Seven specialists are waiting</h2>
                    <p className="mx-auto mt-5 max-w-[34rem] text-[16px] leading-[1.65] text-neutral-300">
                        Sign in with Google and the first hundred credits are already in the account.
                    </p>

                    <div className="mt-[34px] flex flex-wrap justify-center gap-[11px]">
                        <Button
                            variant="primary"
                            size="pill"
                            lift
                            loading={busy}
                            onClick={signIn}
                            className="px-8 shadow-[0_14px_40px_-14px_var(--color-accent-500)]"
                        >
                            Start free — 100 credits
                            {!busy && <ArrowRight width={18} height={18} aria-hidden="true" />}
                        </Button>
                        <Button
                            variant="outline"
                            size="pill-glass"
                            lift
                            className="px-7"
                            onClick={signIn}
                            disabled={busy}
                        >
                            Sign in
                        </Button>
                    </div>

                    {error && <p role="alert" className="mt-4 text-[13.5px] text-danger">{error}</p>}
                </div>
            </div>
        </section>
    )
}

export default Cta
