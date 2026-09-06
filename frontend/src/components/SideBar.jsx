import { useEffect, useState } from 'react'
import {
    Coins, LogOut, Menu, MessageSquare, PanelLeft, PanelRight, Plus, X
} from "lucide-react"
import { useDispatch, useSelector } from 'react-redux'
import { getConversations } from '../features/getConversations'
import { setConversations, setSelectedConversation } from '../redux/conversationSlice'
import { setArtifacts, setMessages } from '../redux/messageSlice'
import { cancelConversationLoad, openConversation } from '../features/openConversation'
import logOut from '../features/logOut'
import { setUserdata } from '../redux/userSlice'
import BillingDrawer from './BillingDrawer'
import { CortexCompact } from './brand/CortexMark'
import { Avatar, Badge, Button, ConversationSkeleton, EmptyState, Tooltip, cn } from './ui'

function SideBar() {
    const dispatch = useDispatch()
    const [collapsed, setCollapsed] = useState(false)
    const [mobileOpen, setMobileOpen] = useState(false)
    const [showBilling, setShowBilling] = useState(false)
    const [loadingConversations, setLoadingConversations] = useState(true)

    const { conversations, selectedConversation } = useSelector(state => state.conversation)
    const { userData } = useSelector(state => state.user)

    useEffect(() => {
        let active = true
        const getConv = async () => {
            setLoadingConversations(true)
            const data = await getConversations()
            if (!active) return
            dispatch(setConversations(data))
            setLoadingConversations(false)
        }
        getConv()
        return () => { active = false }
    }, [dispatch, userData?._id])

    const credits = userData?.credits ?? 0
    const totalCredits = userData?.totalCredits || 100
    const creditsPct = Math.max(0, Math.min(100, (credits / totalCredits) * 100))
    const creditsLow = creditsPct < 20

    const startNewChat = () => {
        // Stops an in-flight history load from repopulating the pane after the
        // user has already moved on to a blank chat.
        cancelConversationLoad()
        dispatch(setSelectedConversation(null))
        // Clearing the selection alone left the previous conversation's
        // messages and artifacts in the store; the empty state only looked
        // right because it also keyed off the missing selection.
        dispatch(setMessages([]))
        dispatch(setArtifacts([]))
        setMobileOpen(false)
    }

    const handleOpenConversation = (conv) => {
        openConversation(conv, dispatch)
        setMobileOpen(false)
    }

    const handleLogout = () => {
        logOut()
        dispatch(setUserdata(null))
    }

    /* ------------------------------------------------------------- collapsed rail */
    if (collapsed) {
        return (
            <>
                <nav
                    aria-label="Conversations"
                    className="hidden h-dvh w-16 shrink-0 flex-col items-center gap-1 border-r border-line bg-surface py-3 lg:flex"
                >
                    {/* Collapsing drops the wordmark entirely, so this is the only brand
                        the rail has - which is why it KEEPS its aria-label here while the
                        expanded header hides it. Not a button and not in a Tooltip: every
                        other icon in this rail does something when clicked, so giving this
                        one a hover affordance would promise an action it does not have. */}
                    <CortexCompact size={24} className="mb-1 shrink-0" />

                    <Tooltip label="Expand sidebar">
                        <Button variant="ghost" size="icon" aria-label="Expand sidebar" onClick={() => setCollapsed(false)}>
                            <PanelRight size={17} />
                        </Button>
                    </Tooltip>

                    <Tooltip label="New chat">
                        <Button variant="ghost" size="icon" aria-label="New chat" onClick={startNewChat}>
                            <Plus size={17} />
                        </Button>
                    </Tooltip>

                    <div className="my-2 h-px w-7 bg-line" />

                    {/* Icons alone were indistinguishable from one another; each row
                        now names its conversation on hover and on keyboard focus. */}
                    <div className="flex w-full flex-1 flex-col items-center gap-1 overflow-y-auto px-2">
                        {conversations?.map((conv) => {
                            const isActive = selectedConversation?._id === conv?._id
                            return (
                                <Tooltip key={conv?._id} label={conv?.title || "New chat"}>
                                    <button
                                        onClick={() => handleOpenConversation(conv)}
                                        aria-label={conv?.title || "New chat"}
                                        aria-current={isActive ? "page" : undefined}
                                        className={cn(
                                            "flex h-9 w-9 items-center justify-center rounded-md transition-colors duration-150",
                                            isActive
                                                ? "bg-accent-soft text-accent-ink"
                                                : "text-ink-subtle hover:bg-raised hover:text-ink"
                                        )}
                                    >
                                        <MessageSquare size={15} />
                                    </button>
                                </Tooltip>
                            )
                        })}
                    </div>

                    <div className="my-2 h-px w-7 bg-line" />

                    <Tooltip label={`Credits: ${credits}`}>
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Credits: ${credits} remaining. Open billing`}
                            onClick={() => setShowBilling(true)}
                            className={creditsLow ? "text-warning" : undefined}
                        >
                            <Coins size={17} />
                        </Button>
                    </Tooltip>

                    <Tooltip label="Sign out">
                        <Button variant="ghost" size="icon" aria-label="Sign out" onClick={handleLogout}>
                            <LogOut size={17} />
                        </Button>
                    </Tooltip>

                    <Avatar src={userData?.avatar} name={userData?.name} size={32} className="mt-1" />
                </nav>

                <BillingDrawer open={showBilling} onClose={() => setShowBilling(false)} />
            </>
        )
    }

    /* ---------------------------------------------------------------- expanded */
    return (
        <>
            <Button
                variant="secondary"
                size="icon"
                aria-label="Open menu"
                onClick={() => setMobileOpen(true)}
                className="fixed left-4 top-3 z-30 lg:hidden"
            >
                <Menu size={16} />
            </Button>

            {mobileOpen && (
                <div
                    onClick={() => setMobileOpen(false)}
                    className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
                    aria-hidden="true"
                />
            )}

            <nav
                aria-label="Conversations"
                className={cn(
                    "fixed inset-y-0 left-0 z-50 flex h-dvh w-[17rem] shrink-0 flex-col",
                    "border-r border-line bg-surface",
                    // duration-250 is not a real Tailwind step, so the drawer
                    // previously snapped open with no transition at all.
                    "transition-transform duration-300 ease-out-quint",
                    "lg:static lg:translate-x-0",
                    mobileOpen ? "translate-x-0" : "-translate-x-full"
                )}
            >
                <div className="flex h-14 items-center gap-2 border-b border-line px-3">
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Collapse sidebar"
                        onClick={() => setCollapsed(true)}
                        className="hidden lg:inline-flex"
                    >
                        <PanelLeft size={16} />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Close menu"
                        onClick={() => setMobileOpen(false)}
                        className="lg:hidden"
                    >
                        <X size={16} />
                    </Button>

                    {/* Decorative HERE and nowhere else in this file: the wordmark beside
                        it already says CortexAI, and CortexCompact carries its own
                        role="img" aria-label, so without this wrapper a screen reader
                        announces the brand twice. The wrapper does the hiding because the
                        mark takes no ...props - and it must not grow one just for this,
                        since the landing page depends on that label being present. */}
                    <span aria-hidden="true" className="flex shrink-0 items-center">
                        <CortexCompact size={26} />
                    </span>
                    <span className="flex-1 truncate text-h2 font-semibold text-ink">CortexAI</span>

                    {userData?.plan && (
                        <Badge tone={userData.plan === "free" ? "neutral" : "accent"}>{userData.plan}</Badge>
                    )}
                </div>

                <div className="p-3">
                    <Button variant="primary" size="md" onClick={startNewChat} className="w-full">
                        <Plus size={15} aria-hidden="true" />
                        New chat
                    </Button>
                </div>

                <div className="flex min-h-0 flex-1 flex-col">
                    {loadingConversations ? (
                        <>
                            <p className="px-4 pb-2 pt-1 text-label font-semibold uppercase text-ink-subtle">Recents</p>
                            <ConversationSkeleton />
                        </>
                    ) : conversations?.length ? (
                        <>
                            <p className="px-4 pb-2 pt-1 text-label font-semibold uppercase text-ink-subtle">Recents</p>
                            <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-2">
                                {conversations.map((conv) => {
                                    const isActive = selectedConversation?._id === conv?._id
                                    return (
                                        <li key={conv?._id}>
                                            <button
                                                onClick={() => handleOpenConversation(conv)}
                                                aria-current={isActive ? "page" : undefined}
                                                className={cn(
                                                    "group flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left",
                                                    "transition-colors duration-150",
                                                    isActive
                                                        ? "bg-accent-soft text-ink"
                                                        : "text-ink-muted hover:bg-raised hover:text-ink"
                                                )}
                                            >
                                                <span
                                                    className={cn(
                                                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors duration-150",
                                                        isActive
                                                            ? "bg-accent/20 text-accent-ink"
                                                            : "bg-raised text-ink-subtle group-hover:text-ink-muted"
                                                    )}
                                                >
                                                    <MessageSquare size={13} aria-hidden="true" />
                                                </span>
                                                <span className="truncate text-sm font-medium">
                                                    {conv?.title || "New chat"}
                                                </span>
                                            </button>
                                        </li>
                                    )
                                })}
                            </ul>
                        </>
                    ) : (
                        <div className="flex flex-1 items-center justify-center">
                            <EmptyState
                                icon={MessageSquare}
                                title="No conversations yet"
                                description="Start one and it will appear here for you to return to."
                            />
                        </div>
                    )}
                </div>

                {/* Credits gate every agent call but were only visible inside the
                    billing drawer. They belong in front of the user. */}
                <div className="border-t border-line px-3 py-3">
                    <button
                        onClick={() => setShowBilling(true)}
                        className="group w-full rounded-md p-2 text-left transition-colors duration-150 hover:bg-raised"
                    >
                        <div className="mb-1.5 flex items-baseline justify-between gap-2">
                            <span className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                                <Coins size={13} className={creditsLow ? "text-warning" : "text-ink-subtle"} aria-hidden="true" />
                                Credits
                            </span>
                            <span className="text-xs tabular-nums text-ink-subtle">
                                <span className={cn("font-semibold", creditsLow ? "text-warning" : "text-ink")}>{credits}</span>
                                {" / "}{totalCredits}
                            </span>
                        </div>
                        <div
                            className="h-1.5 overflow-hidden rounded-full bg-raised"
                            role="progressbar"
                            aria-valuenow={credits}
                            aria-valuemin={0}
                            aria-valuemax={totalCredits}
                            aria-label="Credits remaining"
                        >
                            <div
                                className={cn(
                                    "h-full rounded-full transition-[width] duration-500 ease-out-quint",
                                    creditsLow ? "bg-warning" : "bg-accent"
                                )}
                                style={{ width: `${creditsPct}%` }}
                            />
                        </div>
                        <span className="mt-1.5 block text-xs text-accent-ink opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                            {creditsLow ? "Top up credits" : "Manage plan"}
                        </span>
                    </button>
                </div>

                <div className="flex items-center gap-2.5 border-t border-line px-3 py-3">
                    <Avatar src={userData?.avatar} name={userData?.name} size={34} />
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">{userData?.name || "Signed in"}</p>
                        <p className="truncate text-xs text-ink-subtle">{userData?.email}</p>
                    </div>
                    <Tooltip label="Sign out" side="top">
                        <Button variant="ghost" size="icon-sm" aria-label="Sign out" onClick={handleLogout}>
                            <LogOut size={15} />
                        </Button>
                    </Tooltip>
                </div>
            </nav>

            <BillingDrawer open={showBilling} onClose={() => setShowBilling(false)} />
        </>
    )
}

export default SideBar
