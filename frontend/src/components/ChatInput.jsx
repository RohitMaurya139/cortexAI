import {
  Check, ChevronDown, Code2, FileText, Globe, ImageIcon, MessageSquare,
  Mic, Paperclip, Presentation, Send, X, Zap
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import streamMessage from '../features/streamMessage'
import {
  addMessage, appendAssistantToken, failAssistantMessage, finishAssistantMessage,
  setArtifacts, setIsLoading, setMessages, setStreamingAgent, setSuggestion,
  startAssistantMessage
} from '../redux/messageSlice'
import { createConversation } from '../features/createConversation'
import { addConversation, setConvTitle, setSelectedConversation } from '../redux/conversationSlice'
import { updateConversation } from '../features/updateConversation'
import { Button, cn } from './ui'

const AGENTS = [
  { id: "auto", icon: Zap, label: "Auto", hint: "Route to the best agent" },
  { id: "chat", icon: MessageSquare, label: "Chat", hint: "General conversation" },
  { id: "coding", icon: Code2, label: "Code", hint: "Generate and review code" },
  { id: "search", icon: Globe, label: "Search", hint: "Search the live web" },
  { id: "pdf", icon: FileText, label: "PDF", hint: "Create a document" },
  { id: "ppt", icon: Presentation, label: "Slides", hint: "Build a presentation" },
  { id: "vision", icon: ImageIcon, label: "Image", hint: "Generate an image" },
]

// selectedFile.size is in bytes. The chip printed it raw with a "KB" suffix, so
// a 2 MB upload read as "2097152KB".
const formatBytes = (bytes) => {
  if (!Number.isFinite(bytes) || bytes < 0) return ""
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const MAX_COMPOSER_HEIGHT = 200

function ChatInput() {
  const [value, setValue] = useState("")
  const [agentId, setAgentId] = useState("auto")
  const [agentMenuOpen, setAgentMenuOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [listening, setListening] = useState(false)

  const { selectedConversation } = useSelector(state => state.conversation)
  const { isLoading, suggestion } = useSelector(state => state.message)
  const dispatch = useDispatch()

  const recognitionRef = useRef(null)
  const fileRef = useRef(null)
  const textareaRef = useRef(null)
  const agentMenuRef = useRef(null)

  const activeAgent = AGENTS.find(a => a.id === agentId) ?? AGENTS[0]

  /* ------------------------------------------------------------- autosize */
  // The textarea was locked at rows={3}: three lines of dead space for a short
  // question, and a cramped scrollbox for a long one.
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight, MAX_COMPOSER_HEIGHT)}px`
  }, [value])

  /* ------------------------------------------- suggestions from empty state */
  // Adjusted during render rather than in an effect. React supports this for
  // deriving state from a changed input: it re-renders before painting, where
  // an effect would commit an intermediate frame and cascade. Tracking the
  // applied value in both directions means clicking the same chip twice still
  // works, because it resets to null when the store clears.
  const [appliedSuggestion, setAppliedSuggestion] = useState(null)
  if (suggestion !== appliedSuggestion) {
    setAppliedSuggestion(suggestion)
    if (suggestion) setValue(suggestion)
  }

  useEffect(() => {
    if (!suggestion) return
    dispatch(setSuggestion(null))
    textareaRef.current?.focus()
  }, [suggestion, dispatch])

  /* ----------------------------------------------------- close agent menu */
  useEffect(() => {
    if (!agentMenuOpen) return
    const onDown = (e) => {
      if (!agentMenuRef.current?.contains(e.target)) setAgentMenuOpen(false)
    }
    const onKey = (e) => { if (e.key === "Escape") setAgentMenuOpen(false) }
    document.addEventListener("mousedown", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [agentMenuOpen])

  /* -------------------------------------------------------------- dictation */
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return

    const recognition = new SpeechRecognition()
    recognition.lang = "en-US"
    recognition.interimResults = true
    recognition.continuous = true

    recognition.onresult = (event) => {
      let transcript = ""
      for (let index = event.resultIndex; index < event.results.length; index++) {
        transcript += event.results[index][0].transcript
      }
      setValue(transcript)
    }

    recognition.onend = () => setListening(false)

    recognitionRef.current = recognition
  }, [])

  const toggleMic = () => {
    const recognition = recognitionRef.current

    // Without the return this fell straight through to recognition.start() on
    // a null ref, so unsupported browsers got an alert and then a TypeError.
    if (!recognition) {
      alert("Speech recognition isn't supported in this browser.")
      return
    }

    try {
      if (listening) {
        recognition.stop()
        setListening(false)
      } else {
        recognition.start()
        setListening(true)
      }
    } catch (error) {
      // start() throws InvalidStateError if it is already running, which would
      // otherwise leave the button stuck in the listening state.
      console.error("speech recognition error", error)
      setListening(false)
    }
  }

  /* ------------------------------------------------------------ attachments */
  // Clearing the React state alone was not enough: the file input keeps its own
  // value, and picking the same file again fires no change event.
  const clearSelectedFile = () => {
    setSelectedFile(null)
    if (fileRef.current) fileRef.current.value = ""
  }

  const canSend = value.trim().length > 0 && !isLoading

  const failWith = (message) => {
    dispatch(setIsLoading(false))
    clearSelectedFile()
    dispatch(addMessage({ role: "assistant", content: message, isError: true }))
  }

  const handleSendMessage = async () => {
    const prompt = value.trim()
    if (!prompt || isLoading) return

    dispatch(setIsLoading(true))
    let conversation = selectedConversation

    if (!conversation) {
      dispatch(setMessages([]))
      const conv = await createConversation()

      // createConversation returns null when it fails. Carrying on from here
      // sent the message with an undefined conversationId.
      if (!conv?._id) {
        return failWith("Couldn't start a new conversation. Please try again.")
      }

      dispatch(setSelectedConversation(conv))
      dispatch(addConversation(conv))
      conversation = conv
    }

    if (conversation.title == "New Chat") {
      const title = prompt.slice(0, 40)
      // Store the same truncated title the sidebar shows, so it does not change
      // when the conversation is reloaded from the database.
      await updateConversation({ id: conversation?._id, title })
      dispatch(setConvTitle({ conversationId: conversation?._id, title }))
    }

    const formData = new FormData()
    formData.append("prompt", prompt)
    formData.append("conversationId", conversation?._id)
    formData.append("agent", agentId)
    if (selectedFile) formData.append("file", selectedFile)

    dispatch(addMessage({ role: "user", content: prompt }))
    setValue("")

    // The reply is filled in as it streams, so the placeholder goes in first.
    dispatch(startAssistantMessage())

    await streamMessage(formData, {
      onStatus: (routedAgent) => dispatch(setStreamingAgent(routedAgent)),
      onToken: (token) => dispatch(appendAssistantToken(token)),
      onDone: ({ answer, images, artifacts }) => {
        dispatch(finishAssistantMessage({ content: answer, images: images || [] }))
        dispatch(setArtifacts(artifacts || []))
      },
      onError: (message) => dispatch(failAssistantMessage(message))
    })

    dispatch(setIsLoading(false))
    clearSelectedFile()
  }

  // Enter sends, Shift+Enter breaks the line. A chat composer that can only be
  // submitted by clicking is the single most jarring thing about the old input.
  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const AgentIcon = activeAgent.icon

  return (
    <div className="shrink-0 border-t border-line bg-surface px-4 pb-4 pt-3 lg:px-6">
      <div className="mx-auto max-w-3xl">
        <div
          className={cn(
            "rounded-lg border bg-raised transition-colors duration-150 edge-highlight",
            "border-line focus-within:border-accent-line"
          )}
        >
          {selectedFile && (
            <div className="flex items-center gap-2.5 border-b border-line px-3 py-2.5">
              {selectedFile.type === "application/pdf" ? (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-inset">
                  <FileText size={15} className="text-danger" aria-hidden="true" />
                </span>
              ) : (
                <img
                  src={URL.createObjectURL(selectedFile)}
                  alt=""
                  className="h-9 w-9 shrink-0 rounded-md border border-line object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{selectedFile.name}</p>
                <p className="text-xs text-ink-subtle">{formatBytes(selectedFile.size)}</p>
              </div>
              <Button variant="ghost" size="icon-sm" aria-label="Remove attachment" onClick={clearSelectedFile}>
                <X size={14} />
              </Button>
            </div>
          )}

          <label htmlFor="composer" className="sr-only">Message CortexAI</label>
          <textarea
            id="composer"
            ref={textareaRef}
            rows={1}
            placeholder="Ask anything…"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            className="block max-h-[200px] w-full resize-none bg-transparent px-4 pb-2 pt-3.5 text-body
                       text-ink outline-none placeholder:text-ink-subtle"
          />

          <div className="flex items-center gap-1.5 px-2.5 pb-2.5 pt-1">
            {/* A menu rather than seven always-visible pills: on a phone those
                wrapped onto three rows and pushed the input off screen. */}
            <div className="relative" ref={agentMenuRef}>
              <button
                onClick={() => setAgentMenuOpen(o => !o)}
                aria-haspopup="menu"
                aria-expanded={agentMenuOpen}
                aria-label={`Agent: ${activeAgent.label}`}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium",
                  "transition-colors duration-150",
                  agentId === "auto"
                    ? "border-line bg-surface text-ink-muted hover:bg-overlay hover:text-ink"
                    : "border-accent-line bg-accent-soft text-accent-ink"
                )}
              >
                <AgentIcon size={14} aria-hidden="true" />
                {activeAgent.label}
                <ChevronDown size={13} className={cn("transition-transform duration-150", agentMenuOpen && "rotate-180")} aria-hidden="true" />
              </button>

              {agentMenuOpen && (
                <div
                  role="menu"
                  className="absolute bottom-full left-0 z-40 mb-2 w-60 overflow-hidden rounded-lg border border-line-strong
                             bg-overlay p-1 shadow-lg"
                >
                  {AGENTS.map(({ id, icon: Icon, label, hint }) => {
                    const isActive = id === agentId
                    return (
                      <button
                        key={id}
                        role="menuitemradio"
                        aria-checked={isActive}
                        onClick={() => { setAgentId(id); setAgentMenuOpen(false) }}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors duration-150",
                          isActive ? "bg-accent-soft" : "hover:bg-raised"
                        )}
                      >
                        <Icon size={15} className={isActive ? "text-accent-ink" : "text-ink-subtle"} aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className={cn("block text-sm font-medium", isActive ? "text-ink" : "text-ink-muted")}>{label}</span>
                          <span className="block truncate text-xs text-ink-subtle">{hint}</span>
                        </span>
                        {isActive && <Check size={14} className="shrink-0 text-accent-ink" aria-hidden="true" />}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <input
              type="file"
              accept=".pdf,image/*"
              hidden
              ref={fileRef}
              onChange={(e) => {
                const file = e.target.files[0]
                if (file) setSelectedFile(file)
              }}
            />

            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Attach a PDF or image"
              onClick={() => fileRef.current?.click()}
            >
              <Paperclip size={16} />
            </Button>

            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={listening ? "Stop dictation" : "Start dictation"}
              aria-pressed={listening}
              onClick={toggleMic}
              className={listening ? "bg-danger-soft text-danger" : undefined}
            >
              <Mic size={16} />
            </Button>

            <div className="flex-1" />

            <span className="hidden pr-1 text-xs text-ink-subtle sm:block">
              <kbd className="rounded-sm border border-line bg-surface px-1 py-0.5 font-sans text-[0.6875rem]">Enter</kbd> to send
            </span>

            <Button
              variant="primary"
              size="icon"
              aria-label="Send message"
              disabled={!canSend}
              loading={isLoading}
              onClick={handleSendMessage}
            >
              {!isLoading && <Send size={15} />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ChatInput
