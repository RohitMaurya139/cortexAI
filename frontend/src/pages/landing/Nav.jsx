import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { CortexCompact } from '../../components/brand/CortexMark'
import { Button } from '../../components/ui'
import { NAV_LINKS } from './content'
import { useViewport } from './motion'
import { useSignIn } from './useSignIn'

/* Sticky pill bar, three tiers wide to narrow.

   Every child of the pill is flex-shrink-0 and the pill is a single fixed
   row, so nothing here wraps or compresses: whatever does not fit escapes the
   rounded border first and the page second. Measured in Chrome against this
   project's tokens — brand 127.8 (29px mark + 10 gap + 98.8 wordmark),
   Sign in 79.1, Start free 125.3, toggle 44, cluster gap 8.8, nav gap 22,
   nav padding 22 + 13, header px-6 = 26.4 a side.

     >= 880  the inline links (~478px) fit alongside the brand and both
             buttons. Unchanged from the handoff.
     <  880  the links hand over to a 44x44 toggle and a drawer, and Sign in
             goes with them — the drawer is where the handoff puts it, so
             keeping a second copy in the bar only cost width. The nav's 22px
             gap goes too: it existed to hold the centred links off the brand,
             and the cluster's ml-auto does the separating on its own.
             Needs 22+127.8+125.3+8.8+44+13 = 340.9px, i.e. a 404px viewport.
     <  420  the wordmark drops and the 29px mark stands alone. This is why
             CortexCompact carries its own aria-label: it becomes the only
             accessible name the home link has. Needs 242.1px, so the bar
             holds to a ~305px viewport (~295 without a scrollbar).
     <  320  Start free follows Sign in into the drawer, as a primary block
             above it. The bar is down to mark + toggle = 108px and fits any
             screen from about 161px up, so there is no narrower tier to
             write. This is the Galaxy Fold cover screen at 280px; at 320
             itself Start free still has 15.0px of measured slack, so the
             breakpoint sits one real device below where it stops fitting.

   Two mechanisms on purpose. A tier that MOVES a control between the bar and
   the drawer is a structural change, so it reads a useViewport flag and React
   re-renders; the wordmark merely stops painting, so it is a CSS media variant
   and costs no render. Both are seeded from innerWidth on the first pass, so
   neither can flash the wrong tier. */
function Nav() {
    const { signIn, busy } = useSignIn()
    const { wide, narrow } = useViewport()
    const [menuOpen, setMenuOpen] = useState(false)
    const [wasWide, setWasWide] = useState(wide)

    // Crossing back above 880px force-closes the drawer, so reopening the
    // toggle after a resize down does not reveal a stale open panel. Adjusted
    // during render rather than in an effect: React re-renders before painting,
    // where an effect would commit an intermediate frame.
    if (wide !== wasWide) {
        setWasWide(wide)
        if (wide) setMenuOpen(false)
    }

    useEffect(() => {
        if (!menuOpen) return
        const onKey = (e) => { if (e.key === "Escape") setMenuOpen(false) }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [menuOpen])

    return (
        <header className="sticky top-0 z-60 px-6 pt-[18px]">
            <nav
                aria-label="Main"
                className={`mx-auto flex max-w-[1200px] items-center rounded-full border border-stroke
                            py-[11px] pl-5 pr-[13px] backdrop-blur-[20px]
                            shadow-[var(--shadow-highlight),0_18px_40px_-28px_#000]
                            ${wide ? "gap-[22px]" : "gap-0"}`}
                style={{ background: "color-mix(in srgb, var(--color-bg) 72%, transparent)" }}
            >
                <a href="#top" className="inline-flex flex-shrink-0 items-center gap-[10px] rounded-full">
                    <CortexCompact size={29} />
                    {/* CSS rather than a useViewport flag on purpose: nothing moves
                        and no state changes, so there is no reason to spend a React
                        render on it. The mark keeps its own aria-label, so the link
                        stays named once this is gone. */}
                    <span className="font-heading text-[16px] font-extrabold tracking-[-.02em] text-text
                                     max-[419px]:hidden">CortexAI</span>
                </a>

                {wide && (
                    <ul className="m-0 flex flex-1 list-none items-center justify-center gap-[2px] p-0">
                        {NAV_LINKS.map(({ href, label }) => (
                            <li key={href}>
                                <a
                                    href={href}
                                    className="block rounded-full px-[13px] py-2 text-[13.5px] font-medium text-neutral-400
                                               transition-[background-color,color] duration-200 hover:bg-glass hover:text-text"
                                >
                                    {label}
                                </a>
                            </li>
                        ))}
                    </ul>
                )}

                <div className="ml-auto flex flex-shrink-0 items-center gap-2">
                    {wide && (
                        <Button variant="ghost" size="pill-sm" onClick={signIn} disabled={busy}>
                            Sign in
                        </Button>
                    )}
                    {!narrow && (
                        <Button
                            variant="primary"
                            size="pill-nav"
                            lift
                            loading={busy}
                            onClick={signIn}
                            className="shadow-[0_8px_24px_-10px_var(--color-accent-600)]"
                        >
                            Start free
                        </Button>
                    )}

                    {!wide && (
                        <button
                            type="button"
                            aria-label={menuOpen ? "Close menu" : "Open menu"}
                            aria-expanded={menuOpen}
                            onClick={() => setMenuOpen(o => !o)}
                            className={`flex h-11 w-11 flex-shrink-0 cursor-pointer items-center justify-center rounded-full
                                        border border-stroke text-text transition-colors duration-200
                                        ${menuOpen ? "bg-glass-2 hover:bg-glass" : "bg-glass hover:bg-glass-2"}`}
                        >
                            {menuOpen ? <X width={18} height={18} /> : <Menu width={18} height={18} />}
                        </button>
                    )}
                </div>
            </nav>

            {menuOpen && !wide && (
                <div
                    className="mx-auto mt-[10px] max-w-[1200px] rounded-lg border border-stroke p-3 backdrop-blur-[20px]
                               shadow-[var(--shadow-highlight),0_26px_54px_-32px_#000]"
                    style={{ background: "color-mix(in srgb, var(--color-bg) 94%, transparent)" }}
                >
                    <ul className="m-0 flex list-none flex-col gap-[2px] p-0">
                        {NAV_LINKS.map(({ href, label }) => (
                            <li key={href}>
                                <a
                                    href={href}
                                    onClick={() => setMenuOpen(false)}
                                    className="block rounded-full px-[18px] py-[13px] text-[15px] font-medium text-neutral-300
                                               transition-colors duration-200 hover:bg-glass hover:text-text"
                                >
                                    {label}
                                </a>
                            </li>
                        ))}
                    </ul>
                    {/* Only below 320px, where the bar has no room for it. Primary
                        first, then Sign in — the drawer keeps the same order of
                        importance the bar has at every wider width. */}
                    {narrow && (
                        <Button
                            variant="primary"
                            size="block-strong"
                            className="mt-2 text-[15px] shadow-[0_8px_24px_-10px_var(--color-accent-600)]"
                            loading={busy}
                            onClick={() => { setMenuOpen(false); signIn() }}
                        >
                            Start free
                        </Button>
                    )}
                    <Button
                        variant="outline"
                        size="block"
                        className="mt-2 text-[15px]"
                        onClick={() => { setMenuOpen(false); signIn() }}
                        disabled={busy}
                    >
                        Sign in
                    </Button>
                </div>
            )}
        </header>
    )
}

export default Nav
