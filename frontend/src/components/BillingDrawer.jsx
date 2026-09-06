import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from "motion/react"
import { AlertCircle, Check, CheckCircle2, Coins, X } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import { createOrder } from '../features/createOrder'
import { verifyPayment } from '../features/verifyPayment'
import getCurrentUser from '../features/getCurrentUser'
import { setUserdata } from '../redux/userSlice'
import { Badge, Button, cn } from './ui'

// Mirrors backend/services/billing/config/Plans.js
const PLANS = [
    {
        id: "starter",
        name: "Starter",
        price: "₹199",
        credits: 500,
        features: ["500 credits a month", "All agents included", "PDF and image uploads"],
    },
    {
        id: "pro",
        name: "Pro",
        price: "₹499",
        credits: 1000,
        recommended: true,
        features: ["1,000 credits a month", "All agents included", "Priority generation"],
    },
]

function BillingDrawer({ open, onClose }) {
    const { userData } = useSelector(state => state.user)
    const dispatch = useDispatch()
    const [notice, setNotice] = useState(null)
    const [pendingPlan, setPendingPlan] = useState(null)

    useEffect(() => {
        if (!open) return
        const onKey = (e) => { if (e.key === "Escape") onClose() }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [open, onClose])

    const credits = userData?.credits ?? 0
    const totalCredits = userData?.totalCredits || 100
    const creditsPct = Math.max(0, Math.min(100, (credits / totalCredits) * 100))
    const currentPlan = userData?.plan || "free"

    const handleUpgrade = async (planId) => {
        setNotice(null)

        if (!window.Razorpay) {
            return setNotice({ tone: "error", text: "Payment library didn't load. Please refresh and try again." })
        }

        setPendingPlan(planId)
        const order = await createOrder(planId)

        // createOrder returns null when it fails; opening checkout with an
        // undefined order id used to fail silently inside the Razorpay widget.
        if (!order?.order?.id) {
            setPendingPlan(null)
            return setNotice({ tone: "error", text: "Couldn't start checkout. Please try again." })
        }

        const options = {
            key: import.meta.env.VITE_RAZORPAY_KEY_ID,
            amount: order.order.amount,
            currency: order.order.currency,
            name: "CortexAI",
            description: `${order?.plan?.name} plan`,
            order_id: order.order.id,
            handler: async (response) => {
                const result = await verifyPayment(response)
                setPendingPlan(null)

                if (!result.ok) {
                    return setNotice({ tone: "error", text: result.message })
                }

                // The plan and credits changed server side and the cached
                // session was rewritten with them; without refetching, the UI
                // kept showing the old balance until a page reload.
                const fresh = await getCurrentUser()
                if (fresh) dispatch(setUserdata(fresh))

                setNotice({ tone: "success", text: "Payment confirmed. Your credits have been added." })
            },
            modal: { ondismiss: () => setPendingPlan(null) },
            theme: { color: "#6366f1" },
        }

        try {
            new window.Razorpay(options).open()
        } catch (error) {
            console.error("razorpay checkout failed", error)
            setPendingPlan(null)
            setNotice({ tone: "error", text: "Couldn't open checkout. Please try again." })
        }
    }

    return (
        <AnimatePresence>
            {open && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        onClick={onClose}
                        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
                        aria-hidden="true"
                    />

                    <motion.aside
                        role="dialog"
                        aria-modal="true"
                        aria-label="Plans and credits"
                        initial={{ x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                        className="fixed inset-y-0 right-0 z-50 flex h-dvh w-full max-w-sm flex-col border-l border-line bg-surface shadow-lg"
                    >
                        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4">
                            <div>
                                <h2 className="text-h2 font-semibold text-ink">Plans &amp; credits</h2>
                            </div>
                            <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
                                <X size={16} />
                            </Button>
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto p-4">
                            <div className="rounded-lg border border-line bg-raised p-4 edge-highlight">
                                <div className="mb-3 flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-xs text-ink-subtle">Current plan</p>
                                        <p className="mt-0.5 text-h1 font-semibold capitalize text-ink">{currentPlan}</p>
                                    </div>
                                    <Badge tone={currentPlan === "free" ? "neutral" : "accent"}>
                                        <Coins size={11} aria-hidden="true" />
                                        {credits}
                                    </Badge>
                                </div>

                                <div className="mb-1.5 flex items-baseline justify-between text-xs">
                                    <span className="text-ink-muted">Credits remaining</span>
                                    <span className="tabular-nums text-ink-subtle">
                                        <span className="font-semibold text-ink">{credits}</span> / {totalCredits}
                                    </span>
                                </div>
                                <div
                                    className="h-1.5 overflow-hidden rounded-full bg-canvas"
                                    role="progressbar"
                                    aria-valuenow={credits}
                                    aria-valuemin={0}
                                    aria-valuemax={totalCredits}
                                    aria-label="Credits remaining"
                                >
                                    <div
                                        className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out-quint"
                                        style={{ width: `${creditsPct}%` }}
                                    />
                                </div>
                            </div>

                            {notice && (
                                <div
                                    role="status"
                                    className={cn(
                                        "mt-4 flex items-start gap-2.5 rounded-md border px-3 py-2.5 text-sm",
                                        notice.tone === "success"
                                            ? "border-success/25 bg-success-soft text-success"
                                            : "border-danger/25 bg-danger-soft text-danger"
                                    )}
                                >
                                    {notice.tone === "success"
                                        ? <CheckCircle2 size={15} className="mt-px shrink-0" aria-hidden="true" />
                                        : <AlertCircle size={15} className="mt-px shrink-0" aria-hidden="true" />}
                                    <span className="min-w-0">{notice.text}</span>
                                </div>
                            )}

                            <p className="mb-2.5 mt-6 text-label font-semibold uppercase text-ink-subtle">
                                Upgrade
                            </p>

                            <div className="space-y-3">
                                {PLANS.map((plan) => {
                                    const isCurrent = currentPlan === plan.id
                                    return (
                                        <div
                                            key={plan.id}
                                            className={cn(
                                                "relative rounded-lg border p-4 transition-colors duration-150",
                                                plan.recommended
                                                    ? "border-accent-line bg-accent-soft"
                                                    : "border-line bg-raised"
                                            )}
                                        >
                                            {plan.recommended && (
                                                <Badge tone="accent" className="absolute -top-2 right-4">
                                                    Recommended
                                                </Badge>
                                            )}

                                            <div className="flex items-baseline justify-between gap-3">
                                                <h3 className="text-h2 font-semibold text-ink">{plan.name}</h3>
                                                <p className="text-h1 font-semibold text-ink">
                                                    {plan.price}
                                                    <span className="ml-1 text-xs font-normal text-ink-subtle">/ month</span>
                                                </p>
                                            </div>

                                            <ul className="mt-3 space-y-1.5">
                                                {plan.features.map((feature) => (
                                                    <li key={feature} className="flex items-center gap-2 text-sm text-ink-muted">
                                                        <Check size={13} className="shrink-0 text-accent-ink" aria-hidden="true" />
                                                        {feature}
                                                    </li>
                                                ))}
                                            </ul>

                                            <Button
                                                variant={plan.recommended ? "primary" : "secondary"}
                                                size="md"
                                                disabled={isCurrent}
                                                loading={pendingPlan === plan.id}
                                                onClick={() => handleUpgrade(plan.id)}
                                                className="mt-4 w-full"
                                            >
                                                {isCurrent ? "Current plan" : `Upgrade to ${plan.name}`}
                                            </Button>
                                        </div>
                                    )
                                })}
                            </div>

                            <p className="mt-5 text-center text-xs text-ink-subtle">
                                Credits are consumed per request: chat 1, search 5, everything else 10.
                            </p>
                        </div>
                    </motion.aside>
                </>
            )}
        </AnimatePresence>
    )
}

export default BillingDrawer
