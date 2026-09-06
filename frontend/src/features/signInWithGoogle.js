import { signInWithPopup } from 'firebase/auth'
import { auth, googleProvider } from '../../utils/firebase'
import api from '../../utils/axios'
import { setUserdata } from '../redux/userSlice'

// The single sign-in implementation. Google is the only provider, so "Get
// started" and "Sign in" are the same action - the first successful login
// creates the account server side. Any CTA that authenticates calls this
// rather than repeating the popup/token/exchange dance.
export async function signInWithGoogle(dispatch) {
    try {
        // Nothing from the credential is logged: the id token is a bearer
        // credential and the UserCredential also carries the refresh token.
        const credential = await signInWithPopup(auth, googleProvider)
        const token = await credential.user.getIdToken()
        const { data } = await api.post("/api/auth/login", { token })
        dispatch(setUserdata(data))
        return { ok: true }
    } catch (error) {
        // Dismissing the popup is a normal thing to do, not a failure to
        // report back to the user.
        if (error?.code === "auth/popup-closed-by-user"
            || error?.code === "auth/cancelled-popup-request") {
            return { ok: false, cancelled: true }
        }

        console.error("login failed", error?.response?.data || error?.message)
        return { ok: false, message: "We couldn't sign you in. Please try again." }
    }
}
