import getMessages from './getMessages'
import { setArtifacts, setMessages } from '../redux/messageSlice'
import { setSelectedConversation } from '../redux/conversationSlice'

// Opening a conversation is something the user does, not something derived
// from state. Running it from an effect keyed on the selection meant it also
// fired when a brand new conversation was renamed from "New Chat" to the first
// prompt - refetching mid-send and overwriting the reply as it streamed in.
let latestRequest = 0

export const openConversation = async (conv, dispatch) => {
    if (!conv?._id) return

    const request = ++latestRequest

    dispatch(setSelectedConversation(conv))
    dispatch(setMessages([]))
    dispatch(setArtifacts([]))

    const data = await getMessages(conv._id)

    // Clicking through conversations quickly can land responses out of order;
    // only the most recent request is allowed to write.
    if (request !== latestRequest) return

    dispatch(setMessages(data))
    const latestWithArtifact = [...data].reverse().find(msg => msg.artifacts?.length > 0)
    dispatch(setArtifacts(latestWithArtifact?.artifacts || []))
}

// Keeps the counter in step so an in-flight load cannot repopulate the pane
// after the user has started a new chat.
export const cancelConversationLoad = () => { latestRequest++ }
