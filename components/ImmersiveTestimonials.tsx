'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import Image from 'next/image'
import { Quote } from 'lucide-react'

const TESTIMONIALS = [
  {
    text: 'Nuestra hija recuperó el asombro por aprender.',
    author: 'Familia de 2° Básico',
    context: 'Puerto Varas · Segundo Septenio',
    media: '/imagenes-web/fiestas-2026/_MG_5465.webp',
  },
  {
    text: 'La conexión con la naturaleza es invaluable.',
    author: 'Familia de 4° Básico',
    context: 'Parque Ivian · Vida al aire libre',
    media: '/imagenes-web/pentatlon-waldorf-banquete-comunitario.webp',
  },
  {
    text: 'Una comunidad que abraza y sostiene.',
    author: 'Apoderada de 1° Básico',
    context: 'Transición serena al primer año',
    media: '/imagenes-web/alquimia-teatro-del-lago-actuacion-escena.webp',
  },
  {
    text: 'Verlos amasar el pan cada semana es mágico.',
    author: 'Familia de Jardín Infantil',
    context: 'Primer Septenio · Ritmos semanales',
    media: '/assets/galeria/galeria_06_jardin_madera_sedas.webp',
  },
  {
    text: 'No hay notas, hay un profundo respeto por sus ritmos.',
    author: 'Familia de Kinder',
    context: 'Infancia cuidada',
    media: '/imagenes-web/fiestas-2026/_MG_5500.webp',
  },
  {
    text: 'El vínculo con su Maestro Guía es para toda la vida.',
    author: 'Familia de 5° Básico',
    context: 'Acompañamiento pedagógico continuo',
    media: '/imagenes-web/fiestas-2026/_MG_5514.webp',
  },
] as const

const DWELL_MS = 5200

export default function ImmersiveTestimonials() {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const shouldReduceMotion = useReducedMotion()

  useEffect(() => {
    if (paused || shouldReduceMotion) return
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % TESTIMONIALS.length)
    }, DWELL_MS)
    return () => clearInterval(timer)
  }, [paused, shouldReduceMotion])

  const current = TESTIMONIALS[active]

  return (
    <section
      id="testimonios"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="py-28 px-6 md:px-12 bg-[#1a2e25] text-[var(--color-waldorf-cream)] overflow-hidden relative"
    >
      <div className="max-w-6xl mx-auto relative z-10">
        <div className="mb-14">
          <h2 className="text-4xl md:text-6xl font-serif font-bold text-[var(--color-waldorf-mustard)] leading-tight">
            Voces de la Comunidad
          </h2>
        </div>

        {/* Escenario principal Editorial Serif + Fotografía real */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center bg-white/[0.03] border border-white/10 rounded-[2.5rem] p-6 sm:p-10 md:p-12">
          <div className="lg:col-span-7 flex flex-col justify-between min-h-[240px]">
            <Quote size={34} className="text-[var(--accent-gold-soft)]/70 mb-6" />

            <AnimatePresence mode="wait">
              <motion.blockquote
                key={active}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-6"
              >
                <p className="text-2xl sm:text-3xl md:text-4xl font-serif italic font-normal text-[#FAF9F6] leading-snug">
                  “{current.text}”
                </p>
                <footer>
                  <p className="text-lg font-serif font-bold text-[var(--accent-gold-soft)]">
                    {current.author}
                  </p>
                  <p className="text-xs tracking-wide text-[#D8D2C5]/80 mt-0.5">
                    {current.context}
                  </p>
                </footer>
              </motion.blockquote>
            </AnimatePresence>
          </div>

          <div className="lg:col-span-5 relative aspect-[4/3] w-full rounded-[1.75rem] overflow-hidden border border-white/10 shadow-2xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.media}
                initial={shouldReduceMotion ? false : { opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.55 }}
                className="absolute inset-0"
              >
                <Image
                  src={current.media}
                  alt={current.author}
                  fill
                  sizes="(max-width: 1024px) 100vw, 420px"
                  className="object-cover"
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Riel horizontal de selección estilo Testimonial Switcher */}
        <div className="mt-8 flex flex-wrap gap-3 items-center justify-center lg:justify-start">
          {TESTIMONIALS.map((item, idx) => {
            const isSelected = idx === active
            const initials = item.author
              .split(' ')
              .slice(0, 2)
              .map((w) => w[0])
              .join('')
              .toUpperCase()
            return (
              <button
                key={item.author}
                type="button"
                onClick={() => {
                  setActive(idx)
                  setPaused(true)
                }}
                aria-pressed={isSelected}
                className={`relative overflow-hidden flex items-center gap-3 rounded-full transition-all duration-300 cursor-pointer border ${
                  isSelected
                    ? 'bg-[#FAF9F6] text-[#1a2e25] border-[#FAF9F6] pr-5 pl-2 py-1.5 shadow-lg'
                    : 'bg-white/5 text-[#FAF9F6]/80 border-white/15 hover:bg-white/10 px-3 py-1.5'
                }`}
              >
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    isSelected ? 'bg-[#1a2e25] text-[var(--accent-gold-soft)]' : 'bg-white/10 text-[#FAF9F6]'
                  }`}
                >
                  {initials}
                </span>
                <span className="text-xs font-semibold whitespace-nowrap">
                  {item.author}
                </span>
                {isSelected && !paused && !shouldReduceMotion && (
                  <motion.span
                    key={`progress-${active}`}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: DWELL_MS / 1000, ease: 'linear' }}
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--color-waldorf-terracotta)] origin-left"
                  />
                )}
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
