import { Loader2 } from "lucide-react"
import { cn } from "./cn"

/* Every button in the app comes from here.

   Ink on the gradient is var(--color-bg), never white: white measured 4.34:1
   against the vermilion end and failed; the near-black measures 5.36:1 there
   and 9.98:1 at the amber end. */
const VARIANTS = {
    // Exactly one primary action per view.
    primary:
        "bg-grad text-bg border-0 hover:brightness-[1.12] active:brightness-[.92]",
    secondary:
        "border border-stroke bg-glass backdrop-blur-[12px] text-text shadow-highlight hover:bg-glass-2",
    ghost:
        "border-0 bg-transparent text-neutral-300 hover:bg-glass hover:text-text",
    outline:
        "border border-stroke bg-glass-2 text-text hover:bg-glass",
    danger:
        "border border-danger/25 bg-danger-soft text-danger hover:bg-danger/20",
}

/* Two families of size.

   The pill sizes carry the landing page's exact padding from the reference and
   the system's 999px radius. The height sizes are the chat workspace's dense
   toolbar controls, which keep their 10px radius — turning those into circles
   would restyle a surface this task is not meant to touch. */
const SIZES = {
    // landing
    "pill-sm": "rounded-full px-[15px] py-[10px] text-[14px] font-body font-medium gap-2",
    "pill-nav": "rounded-full px-5 py-[11px] text-[13px] font-heading font-bold gap-2",
    "pill": "rounded-full px-[30px] py-[17px] text-[15px] font-heading font-bold gap-[9px]",
    "pill-glass": "rounded-full px-[26px] py-[17px] text-[15px] font-body font-medium gap-[9px]",
    "block": "w-full rounded-full px-4 py-[14px] text-[14.5px] font-body font-medium gap-2",
    "block-strong": "w-full rounded-full px-4 py-[14px] text-[13.5px] font-heading font-bold gap-2",
    // workspace
    sm: "h-8 px-3 text-xs gap-1.5 rounded-md font-medium",
    md: "h-9 px-3.5 text-sm gap-2 rounded-md font-medium",
    lg: "h-11 px-5 text-body gap-2 rounded-lg font-medium",
    icon: "h-9 w-9 rounded-md",
    "icon-sm": "h-8 w-8 rounded-md",
    touch: "h-11 w-11 rounded-lg",
}

export function Button({
    variant = "secondary",
    size = "md",
    loading = false,
    lift = false,
    disabled,
    className,
    children,
    ...props
}) {
    const isDisabled = disabled || loading

    return (
        <button
            disabled={isDisabled}
            aria-busy={loading || undefined}
            className={cn(
                "inline-flex cursor-pointer select-none items-center justify-center whitespace-nowrap",
                "transition-[background-color,border-color,color,box-shadow,filter,transform] duration-200 ease-out-quint",
                "disabled:pointer-events-none disabled:opacity-45",
                // Hover lifts 2px and brightens; active drops the lift rather
                // than pressing further, so a click reads as a release.
                lift && "hover:-translate-y-[2px] active:translate-y-0",
                VARIANTS[variant],
                SIZES[size],
                className
            )}
            {...props}
        >
            {loading && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
            {children}
        </button>
    )
}
