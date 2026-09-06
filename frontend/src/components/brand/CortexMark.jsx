import { useId } from 'react'
import {
    Code, FileText, GitFork, Globe, Image as ImageIcon,
    MessageCircle, Presentation, ScanEye
} from 'lucide-react'
import { cn } from '../ui'

/* ============================================================================
   CortexAI mark — a C wrapping a ring of the seven engines around a router hub.

   Three tiers, because one drawing cannot serve 200px and 16px:

     Full     >= 170px   C + hub + 7 icon chips + wires
     Medium   32-170px   C + hub + 7 dots
     Compact  <  32px    C + hub

   Below 32px the dot ring renders at ~3.4px with sub-2px gaps and aliases into
   a smudge, so it is dropped rather than shrunk. Use <CortexMark size> and the
   right tier is chosen for you.

   Gradient ids are generated per instance: two marks on one page sharing a
   literal id makes the second one inherit the first one's stops.
   ========================================================================= */

const STOPS = {
    dark: ["#F34427", "#FFA33E"],
    // Darker stops for white backgrounds — the on-light variant from the handoff.
    light: ["#C4390F", "#C97A18"],
}

/* ── Compact — nav (29px) and footer (26px) ────────────────────────────── */
export function CortexCompact({ size = 24, tone = "dark", animated = true, className, title = "CortexAI" }) {
    const id = useId()
    const [from, to] = STOPS[tone]

    return (
        <svg
            width={size} height={size} viewBox="0 0 24 24" fill="none"
            role="img" aria-label={title} className={className}
        >
            <defs>
                <linearGradient id={id} x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
                    <stop stopColor={from} /><stop offset="1" stopColor={to} />
                </linearGradient>
            </defs>
            <path d="M17.23 5.3 A8.5 8.5 0 1 0 17.23 18.7" fill="none" stroke={`url(#${id})`} strokeWidth="2.9" />
            <circle cx="12" cy="12" r="2.9" fill={`url(#${id})`} className={animated ? "animate-hub" : undefined} />
        </svg>
    )
}

/* ── Medium — 32-170px, adds the seven-dot ring ────────────────────────── */
const DOTS = [
    [12, 6.7], [7.86, 8.7], [6.83, 13.18], [9.7, 16.78],
    [14.3, 16.78], [17.17, 13.18], [16.14, 8.7],
]

export function CortexMedium({ size = 64, tone = "dark", animated = true, className, title = "CortexAI" }) {
    const id = useId()
    const [from, to] = STOPS[tone]

    return (
        <svg
            width={size} height={size} viewBox="0 0 24 24" fill="none"
            role="img" aria-label={title} className={className}
        >
            <defs>
                <linearGradient id={id} x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
                    <stop stopColor={from} /><stop offset="1" stopColor={to} />
                </linearGradient>
            </defs>
            <path d="M17.23 5.3 A8.5 8.5 0 1 0 17.23 18.7" fill="none" stroke={`url(#${id})`} strokeWidth="2.9" />
            <g fill="#FFBD1A">
                {DOTS.map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.5" />)}
            </g>
            <circle cx="12" cy="12" r="2.9" fill={`url(#${id})`} className={animated ? "animate-hub" : undefined} />
        </svg>
    )
}

/* ── Full — >= 170px, the seven icon chips and their wires ─────────────────
   Ring geometry: R = 29.4 viewBox units, seven nodes 51.43deg apart from 12
   o'clock. Adjacent centre spacing is 2*R*sin(pi/7) = 0.8678*R, which has to
   stay clear of the chip diameter. At the 200px default: R 46px, chips 32px,
   spacing 39.9px — a 7.9px gap. Chips and hub are sized from `size` for that
   reason: scaling the box alone would leave them fixed and collide. */
const NODES = [
    { x: 50, y: 27, icon: MessageCircle, label: "Chat" },
    { x: 32.02, y: 35.66, icon: Code, label: "Code" },
    { x: 27.58, y: 55.12, icon: Globe, label: "Search" },
    { x: 40.02, y: 70.72, icon: FileText, label: "PDF" },
    { x: 59.98, y: 70.72, icon: Presentation, label: "Slides" },
    { x: 72.42, y: 55.12, icon: ImageIcon, label: "Image" },
    { x: 67.98, y: 35.66, icon: ScanEye, label: "Vision" },
]

const WIRES = [
    [64, 34.56], [40.99, 45.65], [35.3, 70.55], [51.23, 90.52],
    [76.77, 90.52], [92.7, 70.55], [87.01, 45.65],
]

export function CortexFull({ size = 200, animated = true, className, title = "CortexAI" }) {
    const id = useId()
    const scale = size / 200
    const chip = 32 * scale
    const hub = 36 * scale
    const glyph = Math.round(14 * scale)
    const hubGlyph = Math.round(17 * scale)

    return (
        <div
            className={cn("relative shrink-0", className)}
            style={{ width: size, height: size }}
            role="img"
            aria-label={title}
        >
            <svg viewBox="0 0 128 128" className="absolute inset-0 h-full w-full" aria-hidden="true">
                <defs>
                    <linearGradient id={id} x1="18" y1="18" x2="110" y2="110" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#F34427" /><stop offset="1" stopColor="#FFA33E" />
                    </linearGradient>
                </defs>
                <path d="M96 23 A52 52 0 1 0 96 105" fill="none" stroke={`url(#${id})`} strokeWidth="15" />
                <g stroke="var(--color-accent)" strokeWidth="1.6" strokeOpacity=".42">
                    {WIRES.map(([x2, y2]) => <line key={`${x2}-${y2}`} x1="64" y1="64" x2={x2} y2={y2} />)}
                </g>
            </svg>

            <span
                className={cn(
                    "bg-grad absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2",
                    "items-center justify-center rounded-full text-bg",
                    animated && "animate-hub"
                )}
                style={{ width: hub, height: hub }}
            >
                <GitFork width={hubGlyph} height={hubGlyph} />
            </span>

            {NODES.map(({ x, y, icon: Icon, label }) => (
                <span
                    key={label}
                    className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-stroke bg-surface text-accent-300"
                    style={{ left: `${x}%`, top: `${y}%`, width: chip, height: chip }}
                >
                    <Icon width={glyph} height={glyph} />
                </span>
            ))}
        </div>
    )
}

/* ── Tier dispatcher ───────────────────────────────────────────────────── */
export function CortexMark({ size = 24, ...props }) {
    if (size >= 170) return <CortexFull size={size} {...props} />
    if (size >= 32) return <CortexMedium size={size} {...props} />
    return <CortexCompact size={size} {...props} />
}

/* ── Lockup: mark + wordmark ───────────────────────────────────────────── */
export function CortexWordmark({ size = 29, textSize = 16, className, ...props }) {
    return (
        <span className={cn("inline-flex flex-shrink-0 items-center gap-[10px]", className)}>
            <CortexMark size={size} {...props} />
            <span
                className="font-heading font-extrabold tracking-[-.02em] text-text"
                style={{ fontSize: textSize }}
            >
                CortexAI
            </span>
        </span>
    )
}

export default CortexMark
