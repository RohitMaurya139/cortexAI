import {
    Code, FileText, Globe, Image as ImageIcon, MessageCircle,
    Presentation, ScanEye
} from 'lucide-react'

/* Copy, costs and figures are taken verbatim from the design reference. The
   numbers also match the backend: credit costs mirror auth.controller COST and
   the plans mirror billing/config/Plans.js. */

export const NAV_LINKS = [
    { href: "#agents", label: "Agents" },
    { href: "#routing", label: "Routing" },
    { href: "#product", label: "Product" },
    { href: "#pricing", label: "Pricing" },
    { href: "#faq", label: "FAQ" },
]

/* Code and Vision each span two columns, so seven cards fill nine cells with
   no dead slot. Do not equalise them. */
export const AGENTS = [
    {
        id: "chat", icon: MessageCircle, name: "Chat", cost: "1 cr",
        body: "Questions, reasoning and back-and-forth, with the conversation's history carried along.",
    },
    {
        id: "code", icon: Code, name: "Code", cost: "10 cr", variant: "gradient", span: 2,
        body: "Writes a working project, then opens it beside the conversation in a file-tabbed editor with a live preview. Not a code block you have to copy out by hand.",
    },
    {
        id: "search", icon: Globe, name: "Search", cost: "5 cr",
        body: "Queries the live web and answers from what it finds. If the search fails it says so.",
    },
    {
        id: "pdf", icon: FileText, name: "PDF", cost: "10 cr",
        body: "Writes a structured document and returns a download link. Attach a PDF instead and it answers from inside that file.",
    },
    {
        id: "slides", icon: Presentation, name: "Slides", cost: "10 cr",
        body: "Builds a deck with a cover, content slides and a close, ready to download and present.",
    },
    {
        id: "image", icon: ImageIcon, name: "Image", cost: "10 cr",
        body: "Expands a one-line prompt into a full brief, then generates from the brief.",
    },
    {
        id: "vision", icon: ScanEye, name: "Vision", cost: "10 cr", variant: "signal", span: 2,
        body: "Attach an image and ask about it — pulls out text, reads charts, describes what is in frame. A PDF routes here too, answered from inside the file.",
        note: "Reached by attaching a file",
    },
]

export const STATS = [
    { value: 7, label: "specialist agents" },
    { value: 100, label: "free credits to start" },
    { value: 1, label: "credit per chat message" },
    { value: 30, label: "days of credit validity" },
]

export const MARQUEE = [
    "LangGraph", "Groq", "Gemini", "OpenRouter", "Qdrant", "Redis", "MongoDB", "Razorpay",
]

/* Seven nodes 51.43deg apart from 12 o'clock, as percentages of the 360px ring
   box. The spoke endpoints are the same points in the 0 0 100 100 viewBox. */
export const RING_NODES = [
    { icon: MessageCircle, label: "Chat", left: 50, top: 12, x2: 50, y2: 12 },
    { icon: Code, label: "Code", left: 79.71, top: 26.31, x2: 79.71, y2: 26.31 },
    { icon: Globe, label: "Search", left: 87.05, top: 58.46, x2: 87.05, y2: 58.46 },
    { icon: FileText, label: "PDF", left: 66.49, top: 84.24, x2: 66.49, y2: 84.24 },
    { icon: Presentation, label: "Slides", left: 33.51, top: 84.24, x2: 33.51, y2: 84.24 },
    { icon: ImageIcon, label: "Image", left: 12.95, top: 58.46, x2: 12.95, y2: 58.46 },
    { icon: ScanEye, label: "Vision", left: 20.29, top: 26.31, x2: 20.29, y2: 26.31 },
]

export const OUTPUTS = [
    { id: "pdf", icon: "download", title: "Quarterly report.pdf", meta: "Six sections · time-limited link" },
    { id: "ppt", icon: "presentation", title: "Product launch.pptx", meta: "Eight slides · cover to close" },
    { id: "img", icon: "image", title: "Generated image", meta: "Opens full-size in the thread" },
]

export const PLANS = [
    {
        id: "free", kicker: "On sign-up", name: "Free", price: "₹0", credits: "100 credits",
        features: ["All seven agents unlocked", "PDF and image attachments", "No card required"],
        cta: "Start free",
    },
    {
        id: "starter", kicker: "One-off top-up", name: "Starter", price: "₹199", credits: "500 credits",
        features: ["50 code projects, or 500 questions", "Valid for 30 days", "Paid through Razorpay"],
        cta: "Top up ₹199",
    },
    {
        id: "pro", kicker: "One-off top-up", name: "Pro", price: "₹499", credits: "1,000 credits",
        features: ["100 code projects, or 200 searches", "Twice the credits for 2.5× the price", "Valid for 30 days"],
        cta: "Top up ₹499", featured: true, badge: "Best value",
    },
]

export const CREDIT_COSTS = [
    ["Chat message", "1"], ["Web search", "5"], ["Code project", "10"],
    ["Document", "10"], ["Presentation", "10"], ["Image", "10"],
]

export const FAQS = [
    {
        q: "Can I pick the agent myself?",
        a: "Yes. Routing is on Auto by default, and the composer lets you choose any of the seven before you send. Your choice always wins over the router's.",
    },
    {
        q: "What happens when I attach a file?",
        a: "A PDF routes to document Q&A and a picture routes to vision, with no routing decision needed. Answers come from the file you gave it, and it tells you when the answer isn't in there.",
    },
    {
        q: "What do I get back from a code request?",
        a: "A generated project, readable as files in an editor beside the conversation, with a live preview rendering it.",
    },
    {
        q: "How far do 100 credits go?",
        a: "100 chat messages, or 20 web searches, or 10 generated projects — and any mix in between. No card is required to get them.",
    },
    {
        q: "Is it a subscription?",
        a: "No — top-ups are one-off purchases through Razorpay, with no recurring charge. Credits are valid for 30 days, and your balance sits in the sidebar so you always know where it is.",
    },
]

export const FOOTER_COLUMNS = [
    {
        title: "Product",
        links: [
            { href: "#agents", label: "Agents" },
            { href: "#routing", label: "Routing" },
            { href: "#product", label: "Workspace" },
            { href: "#pricing", label: "Pricing" },
        ],
    },
    {
        title: "Account",
        links: [
            { href: "#top", label: "Sign in", action: true },
            { href: "#top", label: "Start free", action: true },
            { href: "#faq", label: "FAQ" },
        ],
    },
]
