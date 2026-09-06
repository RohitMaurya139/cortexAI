import { createSlice } from "@reduxjs/toolkit";

const userSlice = createSlice({
    name: "user",
    initialState: {
        userData: null,
        // Until the session check resolves we cannot tell a logged out visitor
        // from a returning one. Without this the login screen flashed on every
        // reload before the user was restored.
        authChecked: false
    },
    reducers: {
        setUserdata: (state, action) => {
            state.userData = action.payload
            state.authChecked = true
        }
    }
})

export const { setUserdata } = userSlice.actions
export default userSlice.reducer
