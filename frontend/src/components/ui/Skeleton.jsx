import { cn } from "./cn"

export function Skeleton({ className }) {
  return <div className={cn("skeleton rounded-md bg-raised", className)} aria-hidden="true" />
}

// Stands in for the conversation list while it loads, so the sidebar has shape
// immediately instead of collapsing to an empty column and jumping.
export function ConversationSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-1 px-2" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-2.5 px-2.5 py-2.5">
          <Skeleton className="h-7 w-7 shrink-0 rounded-md" />
          <Skeleton className="h-3 flex-1" style={{ maxWidth: `${70 - i * 8}%` }} />
        </div>
      ))}
    </div>
  )
}
