import { Suspense, lazy, useEffect, useState } from 'react'
import { AlertCircle, Check, Copy, ExternalLink, Sparkles, X } from 'lucide-react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { cn } from './ui'

const CodeHighlighter = lazy(() => import('./CodeHighlighter'))

// Shown while the highlighter chunk is in flight, and it is what a viewer sees
// if the chunk ever fails to load. Same font, size, line height and padding as
// the highlighted version, so the only thing that changes when it lands is
// colour - no reflow, and the code is readable the whole time.
function PlainCode({ children }) {
  return (
    <pre className="m-0 overflow-x-auto p-4 font-mono text-ink-muted"
         style={{ fontSize: "0.8125rem", lineHeight: 1.7 }}>
      <code>{children}</code>
    </pre>
  )
}

function MessageBubble({ role, content, images, isError, streaming }) {
  const isUser = role === "user"
  const [lightBox, setLightBox] = useState(null)
  const [copiedCode, setCopiedCode] = useState("")

  const copyCode = async (code) => {
    await navigator.clipboard.writeText(code)
    setCopiedCode(code)
    setTimeout(() => setCopiedCode(""), 2000)
  }

  // Escape closes the lightbox. Previously the only way out was the button,
  // which keyboard users had to hunt for.
  useEffect(() => {
    if (!lightBox) return
    const onKey = (e) => { if (e.key === "Escape") setLightBox(null) }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [lightBox])

  /* -------------------------------------------------------------- user turn */
  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-lg rounded-tr-sm border border-accent-line bg-accent-soft px-4 py-2.5 md:max-w-[75%]">
          <p className="whitespace-pre-wrap break-words text-body text-ink">{content}</p>
        </div>
      </div>
    )
  }

  /* --------------------------------------------------------- assistant turn */
  return (
    <div className="flex gap-3">
      <div
        className={cn(
          "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border",
          isError
            ? "border-danger/25 bg-danger-soft"
            : "border-accent-line bg-accent-soft"
        )}
        aria-hidden="true"
      >
        {isError
          ? <AlertCircle size={14} className="text-danger" />
          : <Sparkles size={13} className="text-accent-ink" />}
      </div>

      <div className="min-w-0 flex-1">
        {images?.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {images.map((img, i) => (
              <button
                key={i}
                onClick={() => setLightBox(img)}
                aria-label="Open image"
                className="overflow-hidden rounded-md border border-line transition-[border-color,transform] duration-150 ease-out-quint hover:-translate-y-px hover:border-line-strong"
              >
                <img
                  src={img}
                  loading="lazy"
                  alt=""
                  onError={(e) => e.currentTarget.closest("button")?.remove()}
                  className="h-28 w-40 object-cover"
                />
              </button>
            ))}
          </div>
        )}

        <div className={cn("min-w-0 text-body", isError ? "text-danger" : "text-ink-muted")}>
          <Markdown
            remarkPlugins={[remarkGfm]}
            components={{
              h1: ({ children }) => <h1 className="mb-3 mt-6 text-h1 font-semibold text-ink first:mt-0">{children}</h1>,
              h2: ({ children }) => <h2 className="mb-2 mt-5 text-h2 font-semibold text-ink first:mt-0">{children}</h2>,
              h3: ({ children }) => <h3 className="mb-2 mt-4 text-body font-semibold text-ink first:mt-0">{children}</h3>,
              p: ({ children }) => <p className="mb-3 break-words last:mb-0">{children}</p>,
              ul: ({ children }) => <ul className="mb-3 list-disc space-y-1 pl-5 marker:text-ink-subtle">{children}</ul>,
              ol: ({ children }) => <ol className="mb-3 list-decimal space-y-1 pl-5 marker:text-ink-subtle">{children}</ol>,
              li: ({ children }) => <li className="pl-0.5">{children}</li>,
              strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
              hr: () => <hr className="my-5 border-line" />,
              blockquote: ({ children }) => (
                <blockquote className="my-3 border-l-2 border-accent-line pl-3 text-ink-subtle">{children}</blockquote>
              ),
              table: ({ children }) => (
                // Wide tables scroll inside their own container rather than
                // forcing the whole conversation column sideways.
                <div className="my-4 overflow-x-auto rounded-md border border-line">
                  <table className="w-full border-collapse text-sm">{children}</table>
                </div>
              ),
              th: ({ children }) => (
                <th className="border-b border-line bg-raised px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                  {children}
                </th>
              ),
              td: ({ children }) => <td className="border-b border-line px-3 py-2 last:border-0">{children}</td>,
              a: ({ href, children }) => (
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 font-medium text-accent-ink underline decoration-accent-line underline-offset-2 transition-colors duration-150 hover:decoration-accent"
                >
                  {children}
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              ),
              code: ({ className, children }) => {
                const value = String(children).trim()

                if (!className) {
                  return (
                    <code className="rounded-sm border border-line bg-inset px-1.5 py-0.5 font-mono text-[0.85em] text-accent-ink">
                      {value}
                    </code>
                  )
                }

                const language = className.replace("language-", "")
                const copied = copiedCode === value

                return (
                  <div className="my-4 overflow-hidden rounded-lg border border-line bg-inset">
                    <div className="flex items-center justify-between border-b border-line bg-raised px-3 py-1.5">
                      <span className="font-mono text-xs text-ink-subtle">{language}</span>
                      <button
                        onClick={() => copyCode(value)}
                        aria-label={copied ? "Copied" : "Copy code"}
                        className="inline-flex items-center gap-1.5 rounded-sm px-1.5 py-1 text-xs font-medium text-ink-subtle transition-colors duration-150 hover:bg-overlay hover:text-ink"
                      >
                        {copied ? <Check size={13} className="text-success" /> : <Copy size={13} />}
                        {copied ? "Copied" : "Copy"}
                      </button>
                    </div>
                    {/* The boundary sits around the code body only, so the
                        language label and copy button stay interactive while
                        the highlighter loads. */}
                    <Suspense fallback={<PlainCode>{value}</PlainCode>}>
                      <CodeHighlighter language={language}>{value}</CodeHighlighter>
                    </Suspense>
                  </div>
                )
              },
              img: ({ src }) => {
                if (!src) return null
                return (
                  <button
                    onClick={() => setLightBox(src)}
                    aria-label="Open image"
                    className="my-3 block overflow-hidden rounded-lg border border-line transition-colors duration-150 hover:border-line-strong"
                  >
                    <img src={src} loading="lazy" alt="" className="max-h-80 w-auto object-contain" />
                  </button>
                )
              },
            }}
          >
            {content}
          </Markdown>

          {streaming && (
            <span
              aria-hidden="true"
              className="animate-caret ml-0.5 inline-block h-[1em] w-[2px] translate-y-[0.15em] rounded-full bg-accent"
            />
          )}
        </div>
      </div>

      {lightBox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
          onClick={() => setLightBox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/90 p-6 backdrop-blur-sm"
        >
          <button
            onClick={() => setLightBox(null)}
            aria-label="Close image preview"
            className="absolute right-5 top-5 rounded-md border border-line bg-raised p-2 text-ink-muted transition-colors duration-150 hover:text-ink"
          >
            <X size={16} />
          </button>
          <img
            src={lightBox}
            alt=""
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[90vw] rounded-lg border border-line object-contain shadow-lg"
          />
        </div>
      )}
    </div>
  )
}

export default MessageBubble
