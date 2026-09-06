import Nav from './Nav'
import MessageList from './MessageList'
import ChatInput from './ChatInput'

// Purely layout now. Loading a conversation moved into the action that causes
// it (features/openConversation), which removed an effect that could refetch
// and clobber a reply mid-stream.
function ChatArea() {
  return (
    <div className="flex min-w-0 flex-1 flex-col bg-canvas">
      <Nav />
      <MessageList />
      <ChatInput />
    </div>
  )
}

export default ChatArea
