import { Suspense, lazy } from 'react'
import { useSelector } from 'react-redux'

// Split out so the Monaco binding and the panel chrome are fetched only once a
// code artifact actually exists. Most conversations never generate one, and
// until now every visitor downloaded the editor to render nothing.
const ArtifactPanel = lazy(() => import('./ArtifactPanel'))

// Holds the panel's width while the chunk arrives, so the conversation column
// does not jump sideways when it lands. Hidden on small screens, where the
// panel is a drawer rather than part of the layout.
function PanelFallback() {
  return (
    <aside
      aria-hidden="true"
      className="hidden h-full w-[440px] shrink-0 flex-col border-l border-line bg-surface lg:flex"
    >
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3">
        <div className="skeleton h-6 w-6 rounded-sm bg-raised" />
        <div className="skeleton h-3 w-32 rounded-sm bg-raised" />
      </div>
      <div className="flex-1 space-y-2.5 p-4">
        {[80, 60, 70, 45, 65].map((w, i) => (
          <div key={i} className="skeleton h-3 rounded-sm bg-raised" style={{ width: `${w}%` }} />
        ))}
      </div>
    </aside>
  )
}

function Artifact() {
  // Only this selector ships in the initial bundle.
  const { artifacts } = useSelector(state => state.message)
  const hasFiles = (artifacts?.[0]?.files?.length ?? 0) > 0

  if (!hasFiles) return null

  return (
    <Suspense fallback={<PanelFallback />}>
      <ArtifactPanel />
    </Suspense>
  )
}

export default Artifact
