import { GitFork } from 'lucide-react'
import { RING_NODES } from './content'

/* Seven signal dots travel hub → node, one a second on a 7s cycle; the node
   chip and its spoke light as the signal lands.

   Nothing in the mark is measured in absolute pixels any more, so the box is
   genuinely fluid — no scale() hack, no clip, and it centres in its column
   instead of overhanging it.

   TRAVEL — each dot hangs off a rotor arm (.rr-arm) whose top-left corner is
   pinned to the hub centre and which is rotated by i·360/n degrees. Inside
   that rotated frame the travel is one radial translateY(-100%) for all seven,
   and the arm is exactly one ring radius tall (height:38% of the ring). So
   sg0..sg6 collapse to a single `sg` keyframe and the only per-node datum is
   an angle. See index.css for why the percentage has to live on the arm and
   not on the dot.

   SIZE — .router-ring is a query container defining --ring-u = one design
   pixel (100cqi / 360). Every fixed length below is calc(N * var(--ring-u))
   with N the design px straight from the handoff, so ring radius, hub and
   chips rescale TOGETHER — the handoff's geometry rule — and the nodes cannot
   collide at any width. Three editing rules, all in the index.css comment and
   all silent when broken: never consume --ring-u on .router-ring itself; never
   @property --ring-u; never give .router-ring padding or a border.

   Left fixed on purpose, because they are material constants rather than
   geometry: the chips' 1px border, the hub's inset 1px --shadow-highlight, and
   backdrop-blur-[10px] (shared with the nav's 20px and the flow cards' 14px).
   And never clamp a single dimension — a min font-size on the chips while
   everything else scales is exactly what makes them collide and escape the
   box. Give the ring more room instead (see the note at the end of this file). */
function RouterRing() {
    return (
        <div
            data-reveal
            /* CHANGED: h-[360px] w-[360px] → a fluid box that never exceeds its
               column. self-center is load-bearing insurance: aspect-ratio only
               supplies the block size while it is automatic, and a grid item's
               default stretch alignment would override it — Routing.jsx's
               items-center happens to prevent that today, this makes the ring
               independent of it. A non-square ring would scale the SVG by
               min(w,h), the chips' top by height and the arms by height while
               left scales by width: three different radii. */
            className="router-ring relative mx-auto aspect-square w-full max-w-[360px] self-center"
            role="img"
            aria-label="A router in the centre sends each request out to one of seven specialist agents: chat, code, search, PDF, slides, image and vision."
        >
            {/* UNCHANGED — the viewBox already makes the circle and spokes fluid. */}
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
                <circle
                    cx="50" cy="50" r="38" fill="none"
                    stroke="var(--color-stroke)" strokeWidth="0.3" strokeDasharray="1.2 2.4"
                />
                {RING_NODES.map(({ label, x2, y2 }, i) => (
                    <line
                        key={label}
                        x1="50" y1="50" x2={x2} y2={y2}
                        stroke="var(--color-accent-2-400)"
                        strokeWidth=".6"
                        strokeLinecap="round"
                        style={{ strokeOpacity: .14, animation: `sp var(--pulse) linear infinite ${i}s` }}
                    />
                ))}
            </svg>

            {/* The arm carries the whole animation (rotate · travel · pop · fade)
                and is invisible and zero-width; the dot inside is static and sits
                on the arm's pivot. --rr-a is written unrounded on purpose: it is
                exact, and pre-rounding to 51.43 lands the dots ~0.02px off. */}
            {RING_NODES.map(({ label }, i) => (
                <span
                    key={`signal-${label}`}
                    aria-hidden="true"
                    className="rr-arm"
                    style={{
                        '--rr-a': `${(i * 360) / RING_NODES.length}deg`,
                        animation: `sg var(--pulse) cubic-bezier(.4,0,.5,1) infinite ${i}s`,
                    }}
                >
                    {/* CHANGED: h-[10px] w-[10px] → --ring-u, and the 16/4px glow
                        with it — the dot is the brightest thing in the mark, so a
                        fixed glow on a shrinking ring reads as bloom, not as a dot.
                        left-0 top-0 puts its border box on the arm's pivot and the
                        -translate-*-1/2 pair (Tailwind 4 emits the individual
                        `translate` property) centres it there; the dot carries no
                        `transform`, so nothing composes with the arm's. */}
                    <span
                        className="absolute left-0 top-0 h-[calc(10*var(--ring-u))] w-[calc(10*var(--ring-u))]
                                   -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-2-400"
                        style={{ boxShadow: "0 0 calc(16*var(--ring-u)) calc(4*var(--ring-u)) var(--color-accent-2-600)" }}
                    />
                </span>
            ))}

            {/* CHANGED: h-[104px] w-[104px] → --ring-u, plus gap-1 (this project's
                --spacing-1 is 4.4px, not Tailwind's 4px), the 60/-8px glow, the
                icon and the label. The hub MUST scale: left at 104px it goes from
                38% of the ring radius at 360px to 51% at a 320px viewport, and
                once the fixed 60px glow is counted, to 89% — the dot would emerge
                at the chip and the spokes would read as stubs. That is exactly the
                collision the handoff warns about. tracking-[.12em] is em-based and
                follows the font size for free. The width/height attributes stay as
                a no-CSS fallback; a class beats an SVG presentation attribute. */}
            <div className="bg-grad absolute left-1/2 top-1/2 flex h-[calc(104*var(--ring-u))] w-[calc(104*var(--ring-u))]
                            -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center
                            gap-[calc(4.4*var(--ring-u))] rounded-full text-bg
                            shadow-[0_0_calc(60*var(--ring-u))_calc(-8*var(--ring-u))_var(--color-accent-500),var(--shadow-highlight)]">
                <GitFork className="h-[calc(24*var(--ring-u))] w-[calc(24*var(--ring-u))]" width={24} height={24} aria-hidden="true" />
                <span className="font-heading text-[calc(10*var(--ring-u))] font-bold uppercase tracking-[.12em]">Router</span>
            </div>

            {/* CHANGED: gap-[6px] px-[13px] py-[7px] text-[12.5px] and the icon →
                --ring-u. left/top stay percentages of the ring — already fluid,
                and they are the same numbers the spokes and the dots' angles are
                derived from. border stays 1px and backdrop-blur stays 10px on
                purpose (see the file header). shrink-0 on the icon is free
                insurance and visually inert: whitespace-nowrap already means
                nothing shrinks. */}
            {RING_NODES.map(({ icon: Icon, label, left, top }, i) => (
                <span
                    key={label}
                    className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-[calc(6*var(--ring-u))]
                               whitespace-nowrap rounded-full border border-stroke-soft bg-glass
                               px-[calc(13*var(--ring-u))] py-[calc(7*var(--ring-u))] text-[calc(12.5*var(--ring-u))]
                               font-medium text-neutral-400 backdrop-blur-[10px]"
                    style={{
                        left: `${left}%`,
                        top: `${top}%`,
                        animation: `nd var(--pulse) linear infinite ${i}s`,
                    }}
                >
                    <Icon className="h-[calc(13*var(--ring-u))] w-[calc(13*var(--ring-u))] shrink-0" width={13} height={13} aria-hidden="true" />{label}
                </span>
            ))}
        </div>
    )
}

export default RouterRing

/* ── sizing, for whoever narrows this column next ────────────────────────
   #routing is px-6, and this project overrides --spacing-6 to 26.4px, so the
   ring is min(viewport - 52.8, 360)px and the fluid regime starts below a
   412.8px viewport. Chip type = 12.5 × ring/360: 11.71px at a 390px viewport,
   10.67px at 360px, 9.28px at 320px, against the flat 10px that today's
   scale(.8) renders at every width below 420px. So the fluid ring is bigger
   and more legible above a 340.8px viewport and slightly smaller below it.
   If that bottom end matters, give the ring room — do NOT clamp the font:
   max-[380px]:px-[16px] on <section id="routing"> yields a 288px ring at a
   320px viewport, k = 0.8 exactly, i.e. pixel-identical to what scale(.8)
   renders today but in a 288px layout box instead of a 360px one. Use the
   arbitrary 16px, not px-4 — px-4 is --spacing-4 = 17.6px here and lands on
   284.8px / k = 0.79. It re-pads the whole section, not just the ring.

   container-type: inline-size destroys content-based inline sizing. The ring
   is safe today because it is w-full inside a definite grid track
   (repeat(auto-fit, minmax(min(100%,380px), 1fr))), which never consults the
   item's max-content contribution. Make it a flex item, an inline-block, or a
   grid item in an auto/max-content track and it collapses to zero width. */
