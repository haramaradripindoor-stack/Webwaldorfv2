'use client'

import { useState, useRef, useEffect } from 'react'
import Image from 'next/image'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { MoveHorizontal } from 'lucide-react'

const ATELIERS = [
  {
    id: 'casona',
    title: 'La Casona en Parque Ivian',
    subtitle: 'Arquitectura viva rodeada de bosque y luz sureña',
    image: '/assets/galeria/galeria_01_casona_parque.webp',
  },
  {
    id: 'carpinteria',
    title: 'Carpintería y Madera Noble',
    subtitle: 'Ensamble paciente en madera noble que fortalece la voluntad y el pulso',
    image: '/assets/galeria/galeria_02_carpinteria_ensamble.webp',
  },
  {
    id: 'sala',
    title: 'Sala de Luz Natural',
    subtitle: 'Ventanales amplios y madera nativa sin sobreestimulación',
    image: '/imagenes-web/galeria10.webp',
  },
  {
    id: 'cuadernos',
    title: 'Cuadernos de Época',
    subtitle: 'Cada estudiante construye e ilustra su propio libro a mano',
    image: '/assets/galeria/galeria_02_herramientas_madera.webp',
  },
  {
    id: 'jardin',
    title: 'Jardín de Sedas y Madera',
    subtitle: 'Juego libre con fibras naturales en el primer septenio',
    image: '/assets/galeria/galeria_06_jardin_madera_sedas.webp',
  },
  {
    id: 'lana',
    title: 'Oficios de Lana y Vellón',
    subtitle: 'Del vellón crudo al tejido con ritmo sereno y táctil',
    image: '/assets/galeria/galeria_07_manos_lana_vellon.webp',
  },
] as const

const ORGANIC_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1]

export default function TalleresAccordionSection() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [sliderPos, setSliderPos] = useState(52)
  const sliderRef = useRef<HTMLDivElement>(null)
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isDraggingRef = useRef(false)
  const shouldReduceMotion = useReducedMotion()

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
    }
  }, [])

  const scheduleHoverActivate = (idx: number) => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current)
    hoverTimerRef.current = setTimeout(() => {
      setActiveIndex(idx)
    }, 65)
  }

  const cancelHoverActivate = () => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current)
      hoverTimerRef.current = null
    }
  }

  const activateImmediately = (idx: number) => {
    cancelHoverActivate()
    setActiveIndex(idx)
  }

  const updateSliderFromClientX = (clientX: number) => {
    const el = sliderRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (!rect.width) return
    const pct = Math.min(92, Math.max(8, ((clientX - rect.left) / rect.width) * 100))
    setSliderPos(Math.round(pct))
  }

  return (
    <section
      id="espacios-talleres"
      className="py-24 px-6 md:px-12 bg-[var(--color-waldorf-cream)] trekan-kraft-grain relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto space-y-20 relative z-10">
        {/* Acordeón de Oficios y Espacios (Accordion Gallery) */}
        <div>
          <div className="max-w-2xl mb-10">
            <h2 className="text-3xl md:text-5xl font-serif font-bold text-[var(--color-waldorf-moss)] leading-tight mb-4">
              Espacios y Oficios en la Casona
            </h2>
            <p className="text-base md:text-lg text-[var(--color-waldorf-text-light)] leading-relaxed">
              Madera, lana cruda, ventanales hacia el bosque y cuadernos hechos a mano en cada etapa de crecimiento.
            </p>
          </div>

          {/* Escritorio: Acordeón horizontal responsivo */}
          <div
            className="hidden md:flex gap-3 h-[460px]"
            onMouseLeave={cancelHoverActivate}
          >
            {ATELIERS.map((item, idx) => {
              const isActive = idx === activeIndex
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  onClick={() => activateImmediately(idx)}
                  onMouseEnter={() => scheduleHoverActivate(idx)}
                  onFocus={() => activateImmediately(idx)}
                  aria-expanded={isActive}
                  animate={{ flex: isActive ? 3.2 : 1 }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.95,
                    ease: ORGANIC_EASE,
                  }}
                  className="relative h-full rounded-[2rem] overflow-hidden text-left border border-[var(--color-waldorf-sage)]/20 shadow-lg cursor-pointer group will-change-[flex-grow] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-waldorf-moss)]"
                >
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    sizes="(max-width: 1280px) 45vw, 560px"
                    className={`object-cover transition-[transform,filter] duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isActive
                        ? 'scale-100 brightness-95 saturate-100'
                        : 'scale-[1.04] brightness-[0.8] saturate-[0.82] group-hover:scale-[1.02] group-hover:brightness-90 group-hover:saturate-95'
                    }`}
                  />
                  <div
                    className={`absolute inset-0 bg-gradient-to-t from-[#13241a]/90 via-[#13241a]/25 to-transparent transition-opacity duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isActive ? 'opacity-100' : 'opacity-85 group-hover:opacity-95'
                    }`}
                  />
                  <div className="absolute inset-x-0 bottom-0 p-6">
                    <span className="text-[11px] font-mono tracking-[0.2em] text-[var(--accent-gold-soft)] block mb-1">
                      0{idx + 1}
                    </span>
                    <h3
                      className={`font-serif font-bold text-[#FAF9F6] transition-[font-size,margin] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isActive ? 'text-2xl mb-1.5' : 'text-base leading-snug'
                      }`}
                    >
                      {item.title}
                    </h3>
                    <AnimatePresence initial={false}>
                      {isActive && (
                        <motion.div
                          key="subtitle"
                          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, height: 0, y: 6 }}
                          animate={{ opacity: 1, height: 'auto', y: 0 }}
                          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0, y: 4 }}
                          transition={{
                            duration: shouldReduceMotion ? 0 : 0.7,
                            ease: ORGANIC_EASE,
                            opacity: { duration: shouldReduceMotion ? 0 : 0.55, delay: shouldReduceMotion ? 0 : 0.12 },
                          }}
                          className="overflow-hidden"
                        >
                          <p className="text-sm text-[#FAF9F6]/85 max-w-md leading-relaxed pt-0.5">
                            {item.subtitle}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.button>
              )
            })}
          </div>

          {/* Móvil: Tarjetas verticales expandibles sin desbordes */}
          <div className="flex flex-col gap-3 md:hidden">
            {ATELIERS.map((item, idx) => {
              const isActive = idx === activeIndex
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => activateImmediately(idx)}
                  aria-expanded={isActive}
                  className={`relative w-full rounded-2xl overflow-hidden text-left border border-[var(--color-waldorf-sage)]/20 transition-[height,box-shadow] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isActive ? 'h-64 shadow-lg' : 'h-24'
                  }`}
                >
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    sizes="100vw"
                    className={`object-cover transition-[transform,filter] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isActive ? 'scale-100 brightness-90' : 'scale-[1.03] brightness-70'
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#13241a]/90 via-[#13241a]/35 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <h3 className="font-serif font-bold text-lg text-[#FAF9F6]">{item.title}</h3>
                    {isActive && (
                      <p className="text-xs text-[#FAF9F6]/85 mt-1 leading-relaxed">{item.subtitle}</p>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Comparador Estacional / Entorno-Sala (Comparison Slider accesible) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <h3 className="text-2xl md:text-4xl font-serif font-bold text-[var(--color-waldorf-moss)] leading-tight">
              Del Bosque a la Sala de Clases
            </h3>
            <p className="text-base text-[var(--color-waldorf-text-light)] leading-relaxed">
              La arquitectura no separa al estudiante del paisaje de Puerto Varas: la luz del parque y la nobleza de la madera dialogan dentro y fuera del aula durante todo el año.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSliderPos(82)}
                className="px-4 py-2 rounded-full text-xs font-semibold border border-[var(--color-waldorf-sage)]/30 bg-white text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-paper)] transition-colors cursor-pointer"
              >
                Ver Parque Exterior
              </button>
              <button
                type="button"
                onClick={() => setSliderPos(18)}
                className="px-4 py-2 rounded-full text-xs font-semibold border border-[var(--color-waldorf-sage)]/30 bg-white text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-paper)] transition-colors cursor-pointer"
              >
                Ver Sala Interior
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div
              ref={sliderRef}
              role="slider"
              tabIndex={0}
              aria-label="Comparador visual entre el exterior en Parque Ivian y la sala interior"
              aria-valuemin={8}
              aria-valuemax={92}
              aria-valuenow={sliderPos}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') setSliderPos((p) => Math.max(8, p - 6))
                if (e.key === 'ArrowRight') setSliderPos((p) => Math.min(92, p + 6))
              }}
              onPointerDown={(e) => {
                isDraggingRef.current = true
                e.currentTarget.setPointerCapture(e.pointerId)
                updateSliderFromClientX(e.clientX)
              }}
              onPointerMove={(e) => {
                if (!isDraggingRef.current) return
                updateSliderFromClientX(e.clientX)
              }}
              onPointerUp={() => {
                isDraggingRef.current = false
              }}
              className="relative h-[340px] sm:h-[420px] w-full rounded-[2rem] overflow-hidden shadow-xl border border-[var(--color-waldorf-sage)]/20 select-none touch-none cursor-ew-resize focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-waldorf-moss)]"
            >
              {/* Capa base derecha: Interior sala */}
              <Image
                src="/assets/pilares/aula_madera_ventanales.webp"
                alt="Sala interior de madera con luz natural en Colegio Waldorf Trekan"
                fill
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="object-cover pointer-events-none"
              />
              <span className="absolute bottom-4 right-4 px-3 py-1 rounded-full bg-[#13241a]/80 text-[#FAF9F6] text-xs font-medium backdrop-blur-xs">
                Sala Interior
              </span>

              {/* Capa recortada izquierda: Exterior bosque y Casona */}
              <div
                style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                className="absolute inset-0 pointer-events-none"
              >
                <Image
                  src="/assets/pilares/casona_bosque_parque_ivian.webp"
                  alt="Casona y bosque en Parque Ivian, Puerto Varas"
                  fill
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover"
                />
                <span className="absolute bottom-4 left-4 px-3 py-1 rounded-full bg-[#FAF9F6]/90 text-[var(--color-waldorf-moss)] text-xs font-semibold shadow-xs">
                  Parque Ivian
                </span>
              </div>

              {/* Divisor vertical + manija */}
              <div
                style={{ left: `${sliderPos}%` }}
                className="absolute inset-y-0 -translate-x-1/2 w-[2px] bg-[#FAF9F6] shadow-[0_0_12px_rgba(0,0,0,0.45)] pointer-events-none flex items-center justify-center"
              >
                <div className="w-10 h-10 rounded-full bg-[#FAF9F6] text-[var(--color-waldorf-moss)] shadow-lg flex items-center justify-center border border-[var(--color-waldorf-sage)]/25">
                  <MoveHorizontal size={18} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
