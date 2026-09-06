import { useCallback, useState } from 'react'
import { useDispatch } from 'react-redux'
import { signInWithGoogle } from '../../features/signInWithGoogle'

// One hook behind every CTA on the page. Google is the only provider, so
// "Get started" and "Sign in" are the same call - the first successful login
// creates the account. No separate signup flow is invented here.
//
// Lives in its own module because Fast Refresh requires a file to export only
// components; Shell.jsx exports the layout pieces.
export function useSignIn() {
    const dispatch = useDispatch()
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState(null)

    const signIn = useCallback(async () => {
        setError(null)
        setBusy(true)
        const result = await signInWithGoogle(dispatch)
        // On success the store flips and this whole page unmounts, so state is
        // only worth restoring when the user is still here to see it.
        if (!result.ok) {
            setBusy(false)
            if (!result.cancelled) setError(result.message)
        }
    }, [dispatch])

    return { signIn, busy, error }
}
