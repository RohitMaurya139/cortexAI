import { Suspense, lazy } from 'react'
import { useSelector } from 'react-redux'
import { Sparkles } from 'lucide-react'
import SideBar from '../components/SideBar'
import ChatArea from '../components/ChatArea'
import Artifact from '../components/Artifact'

// The landing page carries the whole public site plus the Firebase SDK, and
// neither is any use to someone already signed in - which is the state users
// spend all their time in. Splitting it out keeps both out of the workspace
// bundle, and means initializeApp() never runs for an authenticated user.
const Landing = lazy(() => import('./Landing'))

// Deliberately shared between the session check and the login chunk's fallback:
// an unauthenticated visitor sees one continuous splash rather than a flash
// between two different loading treatments.
function Splash() {
    return (
        <div className="flex min-h-dvh items-center justify-center bg-canvas">
            <Sparkles size={22} className="animate-pulse text-ink-subtle" aria-label="Loading" />
        </div>
    )
}

function Home() {
    const { userData, authChecked } = useSelector(state => state.user)

    // Held until the session check resolves. Rendering the shell first meant
    // the sidebar fired requests with no session, and the login screen flashed
    // for users who were already signed in.
    if (!authChecked) return <Splash />

    // Signed out, or session expired: the public landing page.
    if (!userData) {
        return (
            <Suspense fallback={<Splash />}>
                <Landing />
            </Suspense>
        )
    }

    return (
        <div className="flex h-dvh overflow-hidden bg-canvas text-ink">
            <SideBar />
            <ChatArea />
            <Artifact />
        </div>
    )
}

export default Home
