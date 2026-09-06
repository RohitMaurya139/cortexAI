import { Code2 } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import { setArtifactOpen } from '../redux/messageSlice'
import { Button } from './ui'

// Always rendered, so the chat column keeps a stable frame instead of the
// content shifting up by 56px whenever no conversation is selected.
function Nav() {
  const dispatch = useDispatch()
  const { selectedConversation } = useSelector(state => state.conversation)
  const { messages, artifacts } = useSelector(state => state.message)

  const title = selectedConversation?.title || "New chat"
  const count = messages?.length ?? 0
  const hasArtifact = artifacts?.[0]?.files?.length > 0

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-surface/80 px-4 backdrop-blur-md lg:px-6">
      {/* Clears the fixed menu button on small screens. */}
      <div className="w-9 shrink-0 lg:hidden" aria-hidden="true" />

      <h1 className="min-w-0 flex-1 truncate text-h2 font-semibold text-ink">
        {title}
      </h1>

      {count > 0 && (
        <span className="hidden shrink-0 text-xs tabular-nums text-ink-subtle sm:block">
          {count} {count === 1 ? "message" : "messages"}
        </span>
      )}

      {/* On desktop the panel is always visible beside the conversation, so
          this trigger only exists on small screens. It sits here rather than
          floating above the composer, which it used to cover. */}
      {hasArtifact && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => dispatch(setArtifactOpen(true))}
          className="shrink-0 lg:hidden"
        >
          <Code2 size={13} aria-hidden="true" />
          Code
        </Button>
      )}
    </header>
  )
}

export default Nav
