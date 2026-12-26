'use client'

import { ReactLenis } from 'lenis/react'
import { ReactNode, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'

export default function SmoothScroll({ children }: { children?: ReactNode }) {
  const lenisRef = useRef<any>(null)
  const [reduceMotion, setReduceMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduceMotion(mq.matches)
    if (mq.matches) return

    function update(time: number) {
      lenisRef.current?.lenis?.raf(time * 1000)
    }

    gsap.ticker.add(update)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(update)
    }
  }, [])

  if (reduceMotion) {
    return <>{children}</>
  }

  return (
    <ReactLenis 
      ref={lenisRef} 
      root 
      autoRaf={false} 
      options={{ lerp: 0.08, duration: 1.2, smoothWheel: true }}
    >
      {children}
    </ReactLenis>
  )
}
