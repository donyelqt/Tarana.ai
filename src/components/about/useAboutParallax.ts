"use client"

import { useEffect, useRef } from "react"

type ParallaxHandle = {
  sectionRef: (element: HTMLElement | null) => void
}

export default function useAboutParallax(): ParallaxHandle {
  const ref = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let cancelled = false
    let ctx: { revert: () => void } | undefined

    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (cancelled || !ref.current) return
      gsap.registerPlugin(ScrollTrigger)

      ctx = gsap.context(() => {
        gsap.utils.toArray<HTMLElement>("[data-parallax-speed]").forEach((layer) => {
          const speed = Number(layer.dataset.parallaxSpeed || 0)
          if (!speed) return
          gsap.fromTo(layer, { y: 0 }, {
            y: speed,
            ease: "none",
            scrollTrigger: {
              trigger: layer.closest("[data-parallax-section]") || ref.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 1.2,
              invalidateOnRefresh: true,
            },
          })
        })
      }, ref)
    })

    return () => {
      cancelled = true
      ctx?.revert()
    }
  }, [])

  return { sectionRef: (element) => { ref.current = element } }
}