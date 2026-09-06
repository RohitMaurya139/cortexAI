import { cn } from "./cn"

const TONES = {
  neutral: "bg-raised text-ink-muted border-line",
  accent: "bg-accent-soft text-accent-ink border-accent-line",
  success: "bg-success-soft text-success border-success/25",
  warning: "bg-warning-soft text-warning border-warning/25",
  danger: "bg-danger-soft text-danger border-danger/25",
}

export function Badge({ tone = "neutral", className, children, ...props }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5",
        "text-label font-semibold uppercase",
        TONES[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}
