import { cn } from "./cn"

/* The glass surface — the system's depth vocabulary, used instead of flat
   fills: 5% white over the ground, a hairline stroke, the inset top highlight
   and a 14px backdrop blur. `strong` is the 8% step for raised elements. */
export function GlassPanel({ as: Tag = "div", strong = false, className, children, ...props }) {
    return (
        <Tag
            className={cn(
                "rounded-lg border shadow-highlight backdrop-blur-[14px]",
                strong ? "border-stroke bg-glass-2" : "border-stroke-soft bg-glass",
                className
            )}
            {...props}
        >
            {children}
        </Tag>
    )
}

/* Section kicker — 11.5px Unbounded, .16em tracking, uppercase, in accent-300.
   `muted` is the 10.5px neutral variant used inside cards. */
export function Kicker({ muted = false, tone, className, children, ...props }) {
    return (
        <p
            className={cn(
                "m-0 font-heading font-semibold uppercase tracking-[.16em]",
                muted ? "text-[10.5px]" : "text-[11.5px]",
                tone ?? (muted ? "text-neutral-500" : "text-accent-300"),
                className
            )}
            {...props}
        >
            {children}
        </p>
    )
}

/* Anything countable is set in JetBrains Mono — a credit value, a token count,
   a filename. Never in Unbounded or Sora. */
export function Mono({ as: Tag = "span", className, children, ...props }) {
    return (
        <Tag className={cn("font-mono", className)} {...props}>{children}</Tag>
    )
}

/* Hairline rule. Horizontal by default. */
export function Rule({ vertical = false, className, ...props }) {
    return (
        <div
            aria-hidden="true"
            className={cn(vertical ? "w-px self-stretch" : "h-px w-full", "bg-stroke-soft", className)}
            {...props}
        />
    )
}
