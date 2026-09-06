import Nav from './landing/Nav'
import Hero from './landing/Hero'
import Agents from './landing/Agents'
import Routing from './landing/Routing'
import Product from './landing/Product'
import Pricing from './landing/Pricing'
import Faq from './landing/Faq'
import Cta from './landing/Cta'
import Footer from './landing/Footer'
import { useCounters, useReveals } from './landing/motion'

/* The public entry point: everything a signed-out visitor sees. Home decides
   between this and the workspace, so there is no routing or auth logic here —
   every CTA calls the one shared sign-in flow.

   The reveal and counter observers are mounted once, here, rather than per
   section: they query [data-reveal] and [data-count] across the whole page so
   the stagger runs in document order instead of restarting in each section. */
function Landing() {
    useReveals()
    useCounters()

    return (
        <div className="bg-bg text-text">
            <Nav />
            <main>
                <Hero />
                <Agents />
                <Routing />
                <Product />
                <Pricing />
                <Faq />
                <Cta />
            </main>
            <Footer />
        </div>
    )
}

export default Landing
