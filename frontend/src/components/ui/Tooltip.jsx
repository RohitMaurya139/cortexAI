import { cn } from "./cn"

// CSS-only: appears on hover and on keyboard focus within the wrapper. Purely
// visual - the trigger still needs its own aria-label, which is what a screen
// reader actually announces.
export function Tooltip({ label, side = "right", children, className }) {
  const position =
    side === "right"
      ? "left-full top-1/2 -translate-y-1/2 ml-2"
      : "bottom-full left-1/2 -translate-x-1/2 mb-2"

  return (
    <div className={cn("relative group/tip", className)}>
      {children}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute z-50 whitespace-nowrap rounded-md border border-line-strong",
          "bg-overlay px-2 py-1 text-xs font-medium text-ink shadow-md",
          "opacity-0 scale-95 transition-[opacity,transform] duration-150 ease-out-quint",
          "group-hover/tip:opacity-100 group-hover/tip:scale-100",
          "group-focus-within/tip:opacity-100 group-focus-within/tip:scale-100",
          position
        )}
      >
        {label}
      </span>
    </div>
  )
}
