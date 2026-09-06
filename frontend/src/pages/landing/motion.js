import { useEffect, useRef, useState } from 'react'

export const prefersReducedMotion = () =>
    typeof window !== "undefined"
    && window.matchMedia
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches

/* ── scroll reveals ─────────────────────────────────────────────────────────
   Reveal elements start at opacity:0. If the IntersectionObserver never fires —
   reduced motion, an old browser, a thrown error — the page is blank. Two nets,
   both ported from the reference:

     1. reduced motion or no observer  -> reveal everything immediately
     2. a 2600ms timeout               -> reveal everything if the observer
                                          never delivered a single entry

   The second is deliberately conditional on the observer being dead. An
   unconditional timeout would reveal every off-screen section a few seconds
   after load and there would be nothing left to animate on scroll. */
export function useReveals(deps = []) {
    useEffect(() => {
        const targets = [...document.querySelectorAll("[data-reveal]")]
        if (!targets.length) return

        const revealAll = () => targets.forEach(el => { el.dataset.reveal = "in" })

        if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
            revealAll()
            return
        }

        let observerWorks = false

        const observer = new IntersectionObserver((entries) => {
            // Proof of life for the net below.
            observerWorks = true
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return
                entry.target.dataset.reveal = "in"
                observer.unobserve(entry.target)
            })
        }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 })

        targets.forEach((el, i) => {
            // Siblings stagger 70ms; capped at 5 so a long row never crawls.
            el.style.transitionDelay = `${Math.min(i % 6, 5) * 70}ms`
            observer.observe(el)
        })

        const net = setTimeout(() => { if (!observerWorks) revealAll() }, 2600)

        return () => { observer.disconnect(); clearTimeout(net) }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps)
}

/* ── stat counters ──────────────────────────────────────────────────────────
   Counts up over 1100ms on ease-out-quint so the number settles rather than
   stopping dead. Fires at 50% visibility, once per element. */
export function useCounters() {
    useEffect(() => {
        const counters = [...document.querySelectorAll("[data-count]")]
        if (!counters.length) return

        if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
            counters.forEach(el => { el.textContent = el.dataset.count })
            return
        }

        const frames = new Set()

        const run = (el) => {
            const target = Number(el.dataset.count)
            if (!Number.isFinite(target)) return
            const duration = 1100
            const start = performance.now()
            const tick = (now) => {
                const t = Math.min(1, (now - start) / duration)
                const eased = 1 - Math.pow(1 - t, 5)
                el.textContent = String(Math.round(target * eased))
                if (t < 1) frames.add(requestAnimationFrame(tick))
                else el.textContent = String(target)
            }
            frames.add(requestAnimationFrame(tick))
        }

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting || entry.target.dataset.started) return
                entry.target.dataset.started = "1"
                run(entry.target)
                observer.unobserve(entry.target)
            })
        }, { threshold: 0.5 })

        counters.forEach(el => { el.textContent = "0"; observer.observe(el) })

        const net = setTimeout(() => counters.forEach(el => {
            if (!el.dataset.started) { el.dataset.started = "1"; el.textContent = el.dataset.count }
        }), 2600)

        return () => {
            observer.disconnect()
            clearTimeout(net)
            frames.forEach(cancelAnimationFrame)
        }
    }, [])
}

/* ── streaming reply ────────────────────────────────────────────────────────
   Two characters a tick reads like token streaming rather than typing. Holds at
   the end, then loops. */
export function useStream(full, { interval = 26, hold = 90 } = {}) {
    // Seeded rather than cleared inside the effect: under reduced motion the
    // full text is the initial state and nothing ever runs, and otherwise the
    // empty string is already correct before the first paint.
    const [text, setText] = useState(() => (prefersReducedMotion() ? full : ""))

    useEffect(() => {
        if (prefersReducedMotion()) return

        let i = 0
        let holding = 0

        const timer = setInterval(() => {
            if (holding > 0) { holding -= 1; return }
            if (i <= full.length) {
                i += 2
                setText(full.slice(0, Math.min(i, full.length)))
                if (i >= full.length) holding = hold
            } else {
                i = 0
                setText("")
            }
        }, interval)

        return () => clearInterval(timer)
    }, [full, interval, hold])

    return text
}

/* ── cursor-reactive glow ───────────────────────────────────────────────────
   The host rect is cached rather than read per pointermove: measuring on every
   move forces a layout on a very tall page carrying several backdrop-filter
   layers. */
export function useCursorGlow(hostRef, glowRef) {
    useEffect(() => {
        const host = hostRef.current
        const glow = glowRef.current
        if (!host || !glow || prefersReducedMotion()) return

        let box = host.getBoundingClientRect()
        const remeasure = () => { box = host.getBoundingClientRect() }
        const onMove = (event) => {
            glow.style.transform = `translate(${event.clientX - box.left}px, ${event.clientY - box.top}px)`
        }

        window.addEventListener("resize", remeasure, { passive: true })
        window.addEventListener("scroll", remeasure, { passive: true })
        document.addEventListener("pointermove", onMove, { passive: true })

        return () => {
            window.removeEventListener("resize", remeasure)
            window.removeEventListener("scroll", remeasure)
            document.removeEventListener("pointermove", onMove)
        }
    }, [hostRef, glowRef])
}

/* ── viewport flags ─────────────────────────────────────────────────────────
   The inline nav links measure ~478px and only fit alongside the brand and the
   buttons past 880px. The hero's floating stat cards would overlap the product
   panel on anything narrower than a wide laptop. And below 320px the nav pill
   has no room for Start free either — see the tier table in Nav.jsx.

   Every flag is seeded synchronously from innerWidth, so the first render is
   already correct and nothing flashes. Flags here are for STRUCTURAL changes,
   where an element moves between containers and React has to re-render; a
   purely visual drop (the nav wordmark) belongs in a CSS media variant, which
   costs no render at all. */
export function useViewport() {
    const read = () => ({
        wide: typeof window === "undefined" ? true : window.innerWidth >= 880,
        showFloaters: typeof window === "undefined" ? true : window.innerWidth >= 1180,
        narrow: typeof window === "undefined" ? false : window.innerWidth < 320,
    })
    const [flags, setFlags] = useState(read)

    useEffect(() => {
        const queries = [
            window.matchMedia("(min-width: 880px)"),
            window.matchMedia("(min-width: 1180px)"),
            window.matchMedia("(min-width: 320px)"),
        ]
        const sync = () => setFlags({
            wide: queries[0].matches,
            showFloaters: queries[1].matches,
            narrow: !queries[2].matches,
        })

        sync()
        queries.forEach(q => q.addEventListener("change", sync))
        return () => queries.forEach(q => q.removeEventListener("change", sync))
    }, [])

    return flags
}

export function useReducedMotionFlag() {
    const [reduced, setReduced] = useState(prefersReducedMotion)
    useEffect(() => {
        const query = window.matchMedia("(prefers-reduced-motion: reduce)")
        const sync = () => setReduced(query.matches)
        sync()
        query.addEventListener("change", sync)
        return () => query.removeEventListener("change", sync)
    }, [])
    return reduced
}

export { useRef }
