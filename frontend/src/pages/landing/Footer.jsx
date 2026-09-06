import { CortexCompact } from '../../components/brand/CortexMark'
import { Kicker } from '../../components/ui'
import { FOOTER_COLUMNS } from './content'
import { useSignIn } from './useSignIn'

const LINK = "text-[13.5px] text-accent-300 transition-colors duration-200 hover:text-accent-200"

function Footer() {
    const { signIn, busy } = useSignIn()

    return (
        <footer className="mt-20 border-t border-stroke-soft px-6 py-11">
            <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-9">
                <div className="max-w-[22rem]">
                    {/* Compact at 26px — under the 32px floor, so the dot ring is
                        dropped rather than aliased into a smudge. */}
                    <span className="inline-flex items-center gap-[10px]">
                        <CortexCompact size={26} />
                        <span className="font-heading text-[15px] font-extrabold tracking-[-.02em] text-text">
                            CortexAI
                        </span>
                    </span>
                    <p className="mt-4 text-[13.5px] leading-[1.65] text-neutral-500">
                        Seven specialist agents and a router that decides which one your request needs.
                    </p>
                </div>

                <div className="flex flex-wrap gap-11">
                    {FOOTER_COLUMNS.map(({ title, links }) => (
                        <div key={title}>
                            <Kicker muted className="mb-[14px]">{title}</Kicker>
                            <ul className="m-0 flex list-none flex-col gap-[10px] p-0">
                                {links.map(({ href, label, action }) => (
                                    <li key={label}>
                                        {action ? (
                                            <button
                                                type="button"
                                                onClick={signIn}
                                                disabled={busy}
                                                className={`cursor-pointer ${LINK}`}
                                            >
                                                {label}
                                            </button>
                                        ) : (
                                            <a href={href} className={LINK}>{label}</a>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>

            <div className="mx-auto mt-9 flex max-w-[1200px] flex-wrap justify-between gap-3 border-t border-stroke-soft pt-[22px]">
                <p className="m-0 text-[13px] text-neutral-500">CortexAI</p>
                <p className="m-0 text-[13px] text-neutral-500">Google sign-in · payments by Razorpay</p>
            </div>
        </footer>
    )
}

export default Footer
