"use client"

import { useEffect } from "react"
import Lenis from "lenis"
import "lenis/dist/lenis.css"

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
