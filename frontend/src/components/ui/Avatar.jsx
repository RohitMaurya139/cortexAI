import { useState } from "react"
import { User } from "lucide-react"
import { cn } from "./cn"

export function Avatar({ src, name, size = 36, className }) {
  const [failed, setFailed] = useState(false)
  const initials = name?.trim()?.slice(0, 1)?.toUpperCase()

  return (
    <div
      style={{ width: size, height: size }}
      className={cn(
        "relative shrink-0 overflow-hidden rounded-md border border-line-strong bg-raised",
        "flex items-center justify-center",
        className
      )}
    >
      {src && !failed ? (
        <img
          src={src}
          alt=""
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : initials ? (
        <span className="text-sm font-semibold text-ink-muted">{initials}</span>
      ) : (
        <User size={size * 0.42} className="text-ink-subtle" aria-hidden="true" />
      )}
    </div>
  )
}
