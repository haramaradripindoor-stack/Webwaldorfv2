'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'

const FbmContourRings = dynamic(
  () => import('@/components/effects/fbm-contour-rings').then((m) => m.FbmContourRings),
  { ssr: false }
)

/**
 * Atmósfera topográfica WebGL2 sutil (Parque Ivian) con pausa automática
 * por IntersectionObserver, visibilitychange y prefers-reduced-motion.
 */
export default function TopographyAmbientCanvas() {
  const hostRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [docVisible, setDocVisible] = useState(true)
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches)

    const onVis = () => setDocVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVis)

    const el = hostRef.current
    if (!el) return () => document.removeEventListener('visibilitychange', onVis)

    const io = new IntersectionObserver(
      ([entry]) => setVisible(Boolean(entry?.isIntersecting)),
      { rootMargin: '100px' }
    )
    io.observe(el)

    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-25"
    >
      <FbmContourRings
        rings={10}
        thickness={0.28}
        radius={0.85}
        scale={1.45}
        speed={0.22}
        fps={24}
        tint="#527361"
        bgColor="#FAF9F6"
        animate={visible && docVisible && !reduced}
      />
    </div>
  )
}
