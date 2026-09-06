import { cn } from "./cn"

// Says what is empty, why, and what to do next - the three things a blank
// panel has to answer.
export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 text-center", className)}>
      {Icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-raised edge-highlight">
          <Icon size={18} className="text-ink-subtle" aria-hidden="true" />
        </div>
      )}
      <p className="text-h2 font-semibold text-ink">{title}</p>
      {description && (
        <p className="mt-1.5 max-w-[34ch] text-sm text-ink-subtle">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
