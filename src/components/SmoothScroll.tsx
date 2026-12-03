"use client"

import { useEffect } from "react"
import Lenis from "lenis"
import "lenis/dist/lenis.css"

/**
 * Wheel-scroll smoothing for the landing page only.
 *
 * Native scroll stays authoritative, so fixed/sticky elements, keyboard
 * scrolling, anchors and assistive tech keep working. Touch scrolling is
 * left native (`syncTouch: false`) because smoothed touch feels laggy on
 * phones. Lenis honors `prefers-reduced-motion` itself: when the user asks
 * for less motion, it tracks the wheel 1:1 instead of easing.
 */
const SmoothScroll = () => {
    useEffect(() => {
        const lenis = new Lenis({
            autoRaf: true,
            duration: 1.05,
            smoothWheel: true,
            syncTouch: false,
        })

        return () => {
            lenis.destroy()
        }
    }, [])

    return null
}

export default SmoothScroll
