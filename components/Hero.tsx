'use client'

import { motion, useScroll, useTransform, AnimatePresence, useReducedMotion } from 'framer-motion'
import { ArrowRight, Leaf, Pause, Play } from 'lucide-react'
import { useRef, useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import MagneticButton from './MagneticButton'
import ADMISION_CONFIG from '@/config/admision'
import { useVisualEdit } from '@/components/cms/VisualEditProvider'

export default function Hero({ data }: { data?: any }) {
  const { isAdmin, isEditMode, getValue, openEditor } = useVisualEdit()
  const containerRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const shouldReduceMotion = useReducedMotion()
  const [isMounted, setIsMounted] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [showScroll, setShowScroll] = useState(false)
  const [isVideoPaused, setIsVideoPaused] = useState(false)

  // Datos dinámicos con fallback
  const defaultTitle = (data?.title && data.title !== 'La Vida en Trekan') ? data.title : "Donde el niño camina con voluntad"
  const defaultSubtitle = (data?.subtitle && data.subtitle !== 'Educación con sentido') ? data.subtitle : "Colegio Waldorf Trekan • Puerto Varas. Un espacio de naturaleza, arte y ciencia donde la infancia camina con reverencia y propósito."
  const title = getValue('home.hero.title', defaultTitle)
  const subtitle = getValue('home.hero.subtitle', defaultSubtitle)
  const mediaUrl = (data?.media_url && data.media_url !== '/assets/testimonial.mp4' && data.media_url !== '/assets/hero-casona-drone.mp4') ? data.media_url : "/assets/hero_casona_cinematic.mp4"
  const mediaType = data?.media_type || "video"

  useEffect(() => {
    setIsMounted(true)
    setIsMobile(window.innerWidth < 768)
    const handleResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', handleResize, { passive: true })
    const t = setTimeout(() => setShowScroll(true), 2500)
    return () => {
      clearTimeout(t)
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  useEffect(() => {
    if (shouldReduceMotion && videoRef.current) {
      videoRef.current.pause()
      setIsVideoPaused(true)
    }
  }, [shouldReduceMotion])

  const toggleHeroVideo = () => {
    const vid = videoRef.current
    if (!vid) return
    if (vid.paused) {
      vid.play().catch(() => undefined)
      setIsVideoPaused(false)
    } else {
      vid.pause()
      setIsVideoPaused(true)
    }
  }

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"]
  })

  // Efectos Parallax (desactivados con prefers-reduced-motion)
  const yTextRaw = useTransform(scrollYProgress, [0, 1], [0, 200])
  const yBgRaw = useTransform(scrollYProgress, [0, 1], [0, 300])
  const opacityTextRaw = useTransform(scrollYProgress, [0, 0.8], [1, 0])
  const scaleBgRaw = useTransform(scrollYProgress, [0, 1], [1, 1.1])
  const yText = shouldReduceMotion ? 0 : yTextRaw
  const yBg = shouldReduceMotion ? 0 : yBgRaw
  const opacityText = shouldReduceMotion ? 1 : opacityTextRaw
  const scaleBg = shouldReduceMotion ? 1 : scaleBgRaw

  // Animaciones para las palabras (efecto líquido/fluido)
  const titleWords: string[] = (title || "").toString().split(" ")

  return (
    <section ref={containerRef} id="inicio" className="relative min-h-[100svh] flex items-center justify-center pt-24 md:pt-24 pb-24 md:pb-16 px-6 md:px-12 overflow-hidden bg-[#0B1710]">
      
      {/* Cinematic 4K Video Background with Parallax */}
      <motion.div style={{ y: yBg, scale: scaleBg }} className="absolute inset-0 w-full h-[120%] -top-[10%] z-0 overflow-hidden">
        {(mediaUrl?.includes('youtube.com') || mediaUrl?.includes('youtu.be')) ? (
          <iframe 
            src={`https://www.youtube.com/embed/${mediaUrl.split('v=')[1]?.split('&')[0] || mediaUrl.split('youtu.be/')[1]}?autoplay=1&mute=1&loop=1&playlist=${mediaUrl.split('v=')[1]?.split('&')[0] || mediaUrl.split('youtu.be/')[1]}&controls=0`} 
            className="absolute top-1/2 left-1/2 w-[150vw] h-[150vh] -translate-x-1/2 -translate-y-1/2 opacity-80 pointer-events-none"
            allow="autoplay; fullscreen"
          />
        ) : mediaUrl?.match(/\.(mp4|webm|ogg|mov)$/i) || mediaType === 'video' ? (
          <>
            <Image
              src="/assets/hero_casona_poster.webp"
              alt="Colegio Waldorf Trekan en Parque Ivian, Puerto Varas"
              fill
              priority
              sizes="100vw"
              className="object-cover object-center w-full h-full opacity-90 -z-10"
            />
            <video
              ref={videoRef}
              autoPlay={!shouldReduceMotion}
              loop
              muted
              playsInline
              poster="/assets/hero_casona_poster.webp"
              preload="auto"
              aria-hidden="true"
              className="object-cover object-center w-full h-full opacity-90 transition-opacity duration-1000"
            >
              <source src="/assets/hero_casona_cinematic.webm" type="video/webm" />
              <source src={mediaUrl} type="video/mp4" />
            </video>
          </>
        ) : (
          <img 
            src={mediaUrl} 
            alt="Hero Background"
            className="object-cover object-center w-full h-full opacity-90"
          />
        )}

        {/* Velo atmosférico equilibrado: protección sutil de contraste superior para el título, luz solar natural sobre la Casona */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B1710]/60 via-[#0B1710]/15 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0B1710]/40 to-transparent pointer-events-none" />
        {/* Film grain layer */}

      </motion.div>

      <div className="max-w-7xl mx-auto w-full relative z-10 flex flex-col items-center text-center mt-4 sm:mt-6">
        <motion.div
          style={{ y: yText, opacity: opacityText }}
          className="flex flex-col items-center w-full"
        >
          <motion.div 
            className="inline-flex items-center gap-2 px-4 py-1.5 sm:px-5 sm:py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[var(--color-waldorf-cream)] text-[11px] sm:text-xs font-semibold tracking-widest uppercase mb-5 sm:mb-8 shadow-2xl"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <Leaf size={14} className="text-[var(--accent-gold-soft)]" />
            Puerto Varas, Chile
          </motion.div>

          <h1 
            aria-label={title}
            onClick={(e) => {
              if (isAdmin && isEditMode) {
                e.preventDefault();
                e.stopPropagation();
                openEditor({ key: 'home.hero.title', label: 'Título Principal (Hero)', kind: 'heading', defaultValue: defaultTitle, pagePath: '/' });
              }
            }}
            className={`font-bold tracking-tighter mb-4 sm:mb-6 leading-[1.06] font-serif text-white drop-shadow-2xl flex flex-wrap justify-center gap-x-2.5 sm:gap-x-4 md:gap-x-6 max-w-5xl ${isAdmin && isEditMode ? 'cursor-pointer rounded-xl outline-2 outline-dashed outline-amber-400/80 outline-offset-4 hover:bg-amber-400/10' : ''}`}
            style={{ fontSize: 'var(--text-fluid-hero)' }}
          >
            {titleWords.map((word, idx) => (
              <motion.span
                key={idx}
                className={`relative inline-block ${word.toLowerCase() === 'voluntad' ? 'text-[var(--accent-gold-soft)]' : 'text-[var(--ink-inverse)]'}`}
                initial={{ opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' }}
                animate={{ opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' }}
                transition={{ duration: 1.2, delay: idx * 0.15 + 0.2, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ scale: 1.05, textShadow: "0px 0px 20px rgba(255,255,255,0.4)" }}
              >
                {word}
                {word.toLowerCase() === 'voluntad' && (
                   <motion.svg 
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 1.5, delay: 1.5, ease: "easeInOut" }}
                    className="absolute w-full h-3 sm:h-4 -bottom-3 sm:-bottom-4 left-0 text-[var(--color-waldorf-terracotta)]/90 drop-shadow-lg" viewBox="0 0 100 20" preserveAspectRatio="none"
                  >
                     <path d="M0 10 Q 25 20, 50 10 T 100 10" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round"/>
                   </motion.svg>
                )}
              </motion.span>
            ))}
          </h1>

          <motion.p 
            onClick={(e) => {
              if (isAdmin && isEditMode) {
                e.preventDefault();
                e.stopPropagation();
                openEditor({ key: 'home.hero.subtitle', label: 'Subtítulo (Hero)', kind: 'textarea', defaultValue: defaultSubtitle, pagePath: '/' });
              }
            }}
            className={`text-base sm:text-lg md:text-xl text-[var(--color-waldorf-cream)]/90 font-medium max-w-2xl mx-auto mb-6 sm:mb-8 font-sans drop-shadow-md px-4 leading-relaxed ${isAdmin && isEditMode ? 'cursor-pointer rounded-xl outline-2 outline-dashed outline-amber-400/80 outline-offset-4 hover:bg-amber-400/10' : ''}`}
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.3 }}
          >
            {subtitle}
          </motion.p>

          <motion.div 
            className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 w-full px-4 sm:px-0"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 1.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <MagneticButton magneticStrength={0.4}>
              <a href="#admision" data-track="hero_admision_cta" className="w-full sm:w-auto px-8 py-4 sm:px-10 sm:py-4 min-h-[48px] rounded-full bg-[var(--action-cta-bg)] text-[var(--action-cta-fg)] font-bold text-sm tracking-wide shadow-[0_0_50px_rgba(224,169,109,0.3)] hover:shadow-[0_0_80px_rgba(224,169,109,0.5)] transition-transform transition-shadow duration-500 flex items-center justify-center gap-3 group">
                {ADMISION_CONFIG.title} • Conocer Cupos
                <ArrowRight size={18} className="group-hover:translate-x-2 transition-transform duration-500" />
              </a>
            </MagneticButton>
          </motion.div>

          {/* Barra de Confianza Inmediata (Bloque 1 Budarina) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 1.65, ease: [0.16, 1, 0.3, 1] }}
            className="mt-7 sm:mt-8 mb-6 md:mb-12 pt-4 px-5 py-3.5 rounded-2xl bg-[#0B1710]/70 backdrop-blur-md border border-white/15 w-full max-w-4xl grid grid-cols-2 md:grid-cols-4 gap-4 text-center"
          >
            <div>
              <span className="block text-sm font-bold text-[var(--accent-gold-soft)]">{ADMISION_CONFIG.coursesRange}</span>
              <span className="block text-xs text-white/75 mt-0.5">{ADMISION_CONFIG.ageRange}</span>
            </div>
            <div>
              <span className="block text-sm font-bold text-[var(--accent-gold-soft)]">Máx. {ADMISION_CONFIG.maxStudentsPerClass} por sala</span>
              <span className="block text-xs text-white/75 mt-0.5">Acompañamiento cercano</span>
            </div>
            <div>
              <span className="block text-sm font-bold text-[var(--accent-gold-soft)]">Validación Mineduc</span>
              <span className="block text-xs text-white/75 mt-0.5">Exámenes Libres oficiales</span>
            </div>
            <div>
              <span className="block text-sm font-bold text-[var(--accent-gold-soft)]">0% pantallas</span>
              <span className="block text-xs text-white/75 mt-0.5">Primeros dos septenios</span>
            </div>
          </motion.div>
        </motion.div>
      </div>
      
      {(mediaUrl?.match(/\.(mp4|webm|ogg|mov)$/i) || mediaType === 'video') &&
        !(mediaUrl?.includes('youtube.com') || mediaUrl?.includes('youtu.be')) && (
          <button
            type="button"
            onClick={toggleHeroVideo}
            aria-label={isVideoPaused ? 'Reproducir video de fondo' : 'Pausar video de fondo'}
            aria-pressed={isVideoPaused}
            className="hidden md:flex fixed md:absolute bottom-5 right-6 z-20 h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#0B1710]/65 text-white/90 backdrop-blur-md transition-colors hover:bg-[#0B1710]/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-gold-soft)]"
          >
            {isVideoPaused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
          </button>
        )}

      {/* Scroll Indicator — aparece solo después del splash */}
      <motion.button
        type="button"
        aria-label="Desplazarse hacia el contenido"
        className="hidden md:flex absolute bottom-3 left-1/2 -translate-x-1/2 flex-col items-center gap-1.5 z-10 cursor-pointer pointer-events-auto bg-transparent border-0"
        initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
        animate={showScroll ? { opacity: 1, y: 0 } : shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
        transition={{ duration: shouldReduceMotion ? 0 : 1.2, ease: [0.16, 1, 0.3, 1] }}
        onClick={() => window.scrollBy({ top: window.innerHeight * 0.9, behavior: shouldReduceMotion ? 'auto' : 'smooth' })}
      >
        <span className="text-[10px] uppercase tracking-[0.4em] font-mono text-white/85">Descubrir</span>
        <motion.div
          animate={shouldReduceMotion ? undefined : { scaleY: [1, 1.3, 1], opacity: [0.4, 0.9, 0.4] }}
          transition={shouldReduceMotion ? undefined : { repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}
          className="w-[1px] h-6 bg-gradient-to-b from-white/60 to-transparent origin-top"
        />
      </motion.button>
    </section>
  )
}
