import { createSlice } from "@reduxjs/toolkit";

const messageSlice = createSlice({
    name: "message",
    initialState: {
        messages: [],
        artifacts: [],
        isLoading: false,
        streamingAgent: null,
        // One-shot channel for the empty-state suggestion chips, which were
        // previously decorative - they had no onClick at all. Kept separate
        // from the composer's own value so typing stays local and does not
        // re-render the message list on every keystroke.
        suggestion: null,
        // Whether the artifact panel is open on small screens. Lives here so
        // the trigger can sit in the header instead of floating over the
        // composer, which it overlapped.
        artifactOpen: false
    },
    reducers: {
        setMessages: (state, action) => {
            state.messages = action.payload
        },
        addMessage: (state, action) => {
            state.messages.push(action.payload)
        },
        setArtifacts: (state, action) => {
            state.artifacts = action.payload
        },
        setIsLoading: (state, action) => {
            state.isLoading = action.payload
        },
        setSuggestion: (state, action) => {
            state.suggestion = action.payload
        },
        setArtifactOpen: (state, action) => {
            state.artifactOpen = action.payload
        },

        // The assistant's reply arrives a token at a time, so it is pushed
        // empty and filled in as the stream runs.
        startAssistantMessage: (state) => {
            state.streamingAgent = null
            state.messages.push({ role: "assistant", content: "", images: [], streaming: true })
        },
        setStreamingAgent: (state, action) => {
            state.streamingAgent = action.payload
        },
        appendAssistantToken: (state, action) => {
            const last = state.messages[state.messages.length - 1]
            if (last?.streaming) last.content += action.payload
        },
        finishAssistantMessage: (state, action) => {
            const last = state.messages[state.messages.length - 1]
            if (!last?.streaming) return
            // The done event carries the whole answer: agents that produce a
            // file stream no tokens at all, and this reconciles anything the
            // client missed.
            last.content = action.payload.content ?? last.content
            last.images = action.payload.images ?? []
            last.streaming = false
            state.streamingAgent = null
        },
        failAssistantMessage: (state, action) => {
            const last = state.messages[state.messages.length - 1]
            if (last?.streaming) {
                last.content = action.payload
                last.isError = true
                last.streaming = false
            } else {
                state.messages.push({ role: "assistant", content: action.payload, isError: true })
            }
            state.streamingAgent = null
        }
    }
})

export const {
    setMessages, addMessage, setArtifacts, setIsLoading, setSuggestion, setArtifactOpen,
    startAssistantMessage, setStreamingAgent, appendAssistantToken,
    finishAssistantMessage, failAssistantMessage
} = messageSlice.actions
export default messageSlice.reducer
