import { useState } from 'react'
import { Check, Code2, Copy, Eye, PanelRightClose, PanelRightOpen, X } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import { setArtifactOpen } from '../redux/messageSlice'
import { AnimatePresence, motion } from "motion/react"
import Editor from '@monaco-editor/react'
import { Button, cn } from './ui'

const LANGUAGES = {
  html: "html", css: "css", js: "javascript", jsx: "javascript",
  ts: "typescript", tsx: "typescript", json: "json", py: "python",
  java: "java", cpp: "cpp", c: "c", md: "markdown",
}

const detectLanguage = (fileName = "") =>
  LANGUAGES[fileName.toLowerCase().split(".").pop()] ?? "plaintext"

// Split so this module never contains a literal closing script tag, which
// would terminate the surrounding <script> if the bundle were ever inlined.
const CLOSING_SCRIPT = `</${"script"}>`

function ArtifactPanel() {
  const [collapsed, setCollapsed] = useState(false)
  const [tab, setTab] = useState("code")
  const [activeFileName, setActiveFileName] = useState(null)
  const [copied, setCopied] = useState(false)
  const dispatch = useDispatch()

  const { artifacts, artifactOpen } = useSelector(state => state.message)

  const artifact = artifacts?.[0]
  const files = artifact?.files ?? []

  // The gate in Artifact.jsx guarantees files exist before this module is even
  // fetched; this stays as a guard for the frame where artifacts are cleared.
  if (files.length === 0) return null

  // The selection is tracked by file name and resolved during render, so it can
  // never point past the end of a different artifact's file list: an unknown
  // name gives findIndex -1, which falls back to the first file.
  const activeIndex = Math.max(0, files.findIndex(f => f.name === activeFileName))
  const file = files[activeIndex]

  const htmlFile = files.find(f => f.name === "index.html")
  const cssFile = files.find(f => f.name === "style.css")
  const jsFile = files.find(f => f.name === "script.js")
  const canPreview = Boolean(htmlFile)

  const previewDoc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>${cssFile?.content || ""}</style>
</head>
<body>
${htmlFile?.content || ""}
<script>${jsFile?.content || ""}${CLOSING_SCRIPT}
</body>
</html>`

  const handleCopy = async () => {
    await navigator.clipboard.writeText(file?.content || "")
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // A plain render function, deliberately not a component. Declaring a
  // component inside another creates a new component *type* every render, so
  // React would unmount and rebuild the Monaco editor each time.
  const renderPanel = ({ onClose } = {}) => (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={onClose ? "Close panel" : "Collapse panel"}
          onClick={onClose ?? (() => setCollapsed(true))}
        >
          {onClose ? <X size={15} /> : <PanelRightClose size={16} />}
        </Button>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border border-accent-line bg-accent-soft">
            <Code2 size={12} className="text-accent-ink" aria-hidden="true" />
          </span>
          <span className="truncate text-sm font-medium text-ink">{artifact?.title}</span>
        </div>

        {canPreview && (
          // A segmented control reads as one choice between two states, rather
          // than as two competing buttons.
          <div className="flex shrink-0 items-center gap-0.5 rounded-md border border-line bg-canvas p-0.5">
            {[
              { id: "code", icon: Code2, label: "Code" },
              { id: "preview", icon: Eye, label: "Preview" },
            ].map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                aria-pressed={tab === id}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-sm px-2 py-1 text-xs font-medium transition-colors duration-150",
                  tab === id ? "bg-raised text-ink" : "text-ink-subtle hover:text-ink-muted"
                )}
              >
                <Icon size={12} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        )}

        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={copied ? "Copied" : "Copy file contents"}
          onClick={handleCopy}
        >
          {copied ? <Check size={15} className="text-success" /> : <Copy size={15} />}
        </Button>
      </div>

      {tab === "code" && (
        <div
          role="tablist"
          aria-label="Project files"
          className="flex h-auto shrink-0 overflow-x-auto border-b border-line"
        >
          {files.map((f, index) => {
            const isActive = activeIndex === index
            return (
              <button
                key={f?.name ?? index}
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveFileName(f?.name)}
                className={cn(
                  "relative whitespace-nowrap border-r border-line px-3.5 py-2.5 font-mono text-xs transition-colors duration-150",
                  isActive ? "bg-raised text-ink" : "text-ink-subtle hover:text-ink-muted"
                )}
              >
                {f?.name}
                {isActive && <span className="absolute inset-x-0 bottom-0 h-px bg-accent" />}
              </button>
            )
          })}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-hidden">
        {tab === "preview" && canPreview ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="h-full w-full"
          >
            <iframe
              title="Project preview"
              srcDoc={previewDoc}
              sandbox="allow-scripts"
              className="h-full w-full bg-white"
            />
          </motion.div>
        ) : (
          <Editor
            theme="vs-dark"
            language={detectLanguage(file?.name)}
            value={file?.content}
            options={{
              readOnly: true,
              minimap: { enabled: false },
              fontSize: 13,
              fontFamily: "var(--font-mono)",
              wordWrap: "on",
              automaticLayout: true,
              scrollBeyondLastLine: false,
              padding: { top: 16, bottom: 16 },
              lineNumbers: "on",
              renderLineHighlight: "none",
              scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
            }}
          />
        )}
      </div>
    </div>
  )

  return (
    <>
      <AnimatePresence>
        {artifactOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => dispatch(setArtifactOpen(false))}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
              aria-hidden="true"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 right-0 z-50 w-[92vw] max-w-md overflow-hidden border-l border-line lg:hidden"
            >
              {renderPanel({ onClose: () => dispatch(setArtifactOpen(false)) })}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {collapsed ? (
        <div className="hidden h-full w-12 shrink-0 flex-col items-center gap-3 border-l border-line bg-surface py-3 lg:flex">
          <Button variant="ghost" size="icon-sm" aria-label="Expand code panel" onClick={() => setCollapsed(false)}>
            <PanelRightOpen size={16} />
          </Button>
          <span
            className="text-label font-semibold uppercase text-ink-subtle"
            style={{ writingMode: "vertical-rl" }}
          >
            {artifact?.title}
          </span>
        </div>
      ) : (
        <motion.aside
          aria-label="Generated project"
          initial={false}
          animate={{ width: 440 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="hidden h-full shrink-0 flex-col overflow-hidden border-l border-line lg:flex"
        >
          {renderPanel()}
        </motion.aside>
      )}
    </>
  )
}

export default ArtifactPanel
