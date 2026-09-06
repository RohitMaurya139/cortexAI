import { useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Code2, FileText, Globe } from 'lucide-react'
import { CortexCompact } from './brand/CortexMark'
import MessageBubble from './MessageBubble'
import LoadingAnimation from './LoadingAnimation'
import { setSuggestion } from '../redux/messageSlice'

// Each one names the agent it will route to, so the empty state doubles as an
// explanation of what the product can actually do.
const SUGGESTIONS = [
  { icon: Code2, label: "Build a pricing page", prompt: "Build a responsive SaaS pricing page with three tiers." },
  { icon: Globe, label: "What shipped this week", prompt: "What are the most notable AI releases this week?" },
  { icon: FileText, label: "Draft a one-pager", prompt: "Write a one-page product brief for a habit tracking app." },
]

function MessageList() {
  const dispatch = useDispatch()
  const { messages, isLoading, streamingAgent } = useSelector(state => state.message)
  const { userData } = useSelector(state => state.user)

  const last = messages[messages.length - 1]
  // Once tokens start arriving the reply itself is the feedback, so the
  // animation only covers the gap before the first one.
  const awaitingFirstToken = isLoading && (!last?.streaming || last.content.length === 0)
  const bottomRef = useRef(null)

  useEffect(() => {
    requestAnimationFrame(() => {
      bottomRef?.current?.scrollIntoView({ behavior: "smooth", block: "end" })
    })
    // last?.content keeps the view pinned to the bottom as tokens arrive, not
    // only when a whole message is appended.
  }, [messages?.length, isLoading, last?.content])

  // Purely about content now. Including !selectedConversation also hid the
  // error bubble shown when creating a conversation fails.
  const isEmpty = messages.length === 0
  const firstName = userData?.name?.trim()?.split(" ")[0]

  if (isEmpty) {
    return (
      <div className="flex-1 overflow-y-auto px-4 lg:px-6">
        <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center py-10 text-center">
          {/* The chip this used to sit in is gone on purpose. A 48px bordered
              square with an accent-soft fill is the same visual object as the three
              suggestion chips below, so a logo placed inside one demoted itself to
              "an icon" - the mark has to stand on the canvas to read as identity.

              Compact, not Medium: the seven-dot ring is legal above 32px and was
              tried at 40 and 56, but at both sizes the amber dots crowd the hub and
              fight the gradient, and the mark reads as a spinner rather than a C.
              The ring earns its place on the landing page's router ring, where it
              has the room and the story around it; here it is noise.

              aria-hidden because the <h2> right below already greets the user by
              name - CortexCompact carries its own role="img" aria-label, and the
              wrapper is what suppresses it, since the mark takes no ...props and
              must not grow one (the landing page depends on that label). */}
          <span aria-hidden="true" className="mb-5 flex items-center justify-center">
            <CortexCompact size={52} />
          </span>

          <h2 className="text-h1 font-semibold text-ink">
            {firstName ? `Hello, ${firstName}` : "How can I help?"}
          </h2>
          <p className="mt-2 max-w-[42ch] text-body text-ink-muted">
            Ask anything, attach a PDF or image, or pick an agent below to generate
            code, documents, slides or images.
          </p>

          <div className="mt-7 grid w-full gap-2 sm:grid-cols-3">
            {SUGGESTIONS.map(({ icon: Icon, label, prompt }) => (
              <button
                key={label}
                // These chips previously had no handler at all.
                onClick={() => dispatch(setSuggestion(prompt))}
                className="group flex items-center gap-2.5 rounded-lg border border-line bg-surface px-3.5 py-3
                           text-left transition-[background-color,border-color,transform] duration-150 ease-out-quint
                           hover:-translate-y-px hover:border-line-strong hover:bg-raised sm:flex-col sm:items-start sm:gap-2"
              >
                <Icon size={15} className="shrink-0 text-ink-subtle transition-colors duration-150 group-hover:text-accent-ink" aria-hidden="true" />
                <span className="text-sm font-medium text-ink-muted transition-colors duration-150 group-hover:text-ink">
                  {label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 lg:px-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        {messages.map((msg, i) => (
          <MessageBubble
            key={msg?._id ?? i}
            role={msg?.role}
            content={msg?.content}
            images={msg?.images || []}
            isError={msg?.isError}
            streaming={msg?.streaming}
          />
        ))}

        {awaitingFirstToken && <LoadingAnimation label={streamingAgent} />}

        <div ref={bottomRef} className="h-px" />
      </div>
    </div>
  )
}

export default MessageList
