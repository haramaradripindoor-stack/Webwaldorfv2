'use client'

import { useRef } from 'react'
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion'
import Image from 'next/image'

const septenios = [
  {
    titulo: 'Jardín de Infantes',
    edad: 'Primer Septenio · 3 a 6 años',
    descripcion: 'El mundo es bueno. A través del juego libre, la imitación y el ritmo, el niño construye su cuerpo físico y desarrolla la voluntad en un entorno hogareño y cálido.',
    image: '/assets/pedagogia/septenio_01_jardin_infancia.webp',
    objectPosition: 'object-center',
    num: '01'
  },
  {
    titulo: 'Enseñanza Básica',
    edad: 'Segundo Septenio · 7 a 11 años',
    descripcion: 'El mundo es bello. Guiados por el maestro de clase y a través del arte, la imaginación y las narraciones, los niños cultivan su mundo emocional y su conexión con el entorno.',
    image: '/assets/pedagogia/septenio_02_ensenanza_basica.webp',
    objectPosition: 'object-[center_bottom]',
    num: '02'
  },
  {
    titulo: 'El Paso del Rubicón',
    edad: 'Crisis de los 9 años',
    descripcion: 'Un hito emocional profundo. El niño comienza a experimentar su propia individualidad, separándose del mundo que lo rodea. Lo acompañamos con firmeza y amor.',
    image: '/assets/pedagogia/septenio_03_paso_rubicon.webp',
    objectPosition: 'object-[center_top]',
    num: '03'
  },
  {
    titulo: 'Hacia la Adolescencia',
    edad: '7° y 8° Básico · 12 a 14 años',
    descripcion: 'El mundo es verdadero. Despierta el pensamiento lógico y crítico. Los jóvenes buscan comprender el mundo a través de su propio juicio y experimentación.',
    image: '/assets/pedagogia/septenio_04_adolescencia.webp',
    objectPosition: 'object-[center_bottom]',
    num: '04'
  }
]

// Scroll Stack GPU-only (transform + opacity, sin filter: blur costoso)
function SeptenioCard({
  etapa,
  index,
  total,
  scrollYProgress,
}: {
  etapa: (typeof septenios)[0]
  index: number
  total: number
  scrollYProgress: any
}) {
  const start = index / total
  const end = (index + 1) / total
  const fade = 0.1

  let input: number[]
  let outputOpacity: number[]
  let outputY: number[]
  let outputScale: number[]

  if (index === 0) {
    input = [0, end - fade, end]
    outputOpacity = [1, 1, 0]
    outputY = [0, 0, -28]
    outputScale = [1, 1, 0.94]
  } else if (index === total - 1) {
    input = [start - fade, start, 1]
    outputOpacity = [0, 1, 1]
    outputY = [36, 0, 0]
    outputScale = [0.96, 1, 1]
  } else {
    input = [start - fade, start, end - fade, end]
    outputOpacity = [0, 1, 1, 0]
    outputY = [36, 0, 0, -28]
    outputScale = [0.96, 1, 1, 0.94]
  }

  const opacity = useTransform(scrollYProgress, input, outputOpacity)
  const y = useTransform(scrollYProgress, input, outputY)
  const scale = useTransform(scrollYProgress, input, outputScale)
  const pointerEvents = useTransform(opacity, (val) => val > 0.5 ? 'auto' : 'none')

  return (
    <motion.div
      style={{ opacity, y, scale, pointerEvents }}
      className="absolute inset-0 w-full flex flex-col md:flex-row items-center justify-center gap-4 sm:gap-6 md:gap-16 px-6 md:px-20 pt-28 md:pt-0 pb-8 md:pb-0 will-change-transform"
    >
      <div className="relative w-full md:w-[50%] aspect-[16/10] sm:aspect-[4/3] max-h-[28vh] sm:max-h-[34vh] md:max-h-[55vh] rounded-[1.5rem] md:rounded-[2.5rem] overflow-hidden shadow-2xl flex-shrink-0 border border-black/5">
        <Image
          src={etapa.image}
          alt={etapa.titulo}
          fill
          className={`object-cover ${etapa.objectPosition || 'object-center'}`}
          sizes="(max-width: 768px) 100vw, 50vw"
        />
      </div>

      <div className="w-full md:w-[50%] flex flex-col justify-center">
        <span className="text-[10px] sm:text-xs font-mono tracking-[0.25em] uppercase text-[var(--color-waldorf-terracotta)] font-bold block mb-1.5 sm:mb-2.5">
          {etapa.num} · {etapa.edad}
        </span>
        <h3 className="text-xl sm:text-2xl md:text-5xl lg:text-6xl font-serif font-bold text-[#1a2e25] mb-2 sm:mb-4 leading-tight">
          {etapa.titulo}
        </h3>
        <p className="text-xs sm:text-sm md:text-base lg:text-lg text-[#1a2e25]/85 leading-relaxed font-sans max-w-lg">
          {etapa.descripcion}
        </p>
      </div>
    </motion.div>
  )
}

export default function PedagogiaHorizontal() {
  const sectionRef = useRef<HTMLDivElement>(null)
  const shouldReduceMotion = useReducedMotion()

  const totalVh = septenios.length * 72
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  })

  const progressWidth = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])

  if (shouldReduceMotion) {
    return (
      <section id="viaje" className="py-24 px-6 md:px-20 bg-[#FAF8F5]">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl md:text-5xl font-serif font-bold text-[#1a2e25] mb-12">
            Pedagogía Waldorf: El Viaje del Caminante
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {septenios.map((etapa) => (
              <div key={etapa.num} className="bg-white rounded-[2rem] p-6 border border-[var(--color-waldorf-sage)]/15 shadow-sm">
                <div className="relative aspect-[16/10] rounded-2xl overflow-hidden mb-5">
                  <Image src={etapa.image} alt={etapa.titulo} fill className="object-cover" />
                </div>
                <span className="text-xs font-mono tracking-[0.2em] uppercase text-[var(--color-waldorf-terracotta)] font-bold block mb-2">
                  {etapa.num} · {etapa.edad}
                </span>
                <h3 className="text-2xl font-serif font-bold text-[#1a2e25] mb-2">{etapa.titulo}</h3>
                <p className="text-sm text-[#1a2e25]/85 leading-relaxed">{etapa.descripcion}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section
      ref={sectionRef}
      id="viaje"
      className="relative bg-[#FAF8F5]"
      style={{ height: `${totalVh}vh` }}
    >
      <div className="sticky top-0 h-[100dvh] overflow-hidden bg-[#FAF8F5] flex flex-col">
        <div className="shrink-0 pt-24 md:pt-28 pb-3 px-6 md:px-20 z-20 bg-gradient-to-b from-[#FAF8F5] via-[#FAF8F5]/90 to-transparent">
          <h2 className="text-2xl md:text-4xl font-serif font-bold text-[#1a2e25] leading-tight">
            Pedagogía Waldorf: El Viaje del Caminante
          </h2>
        </div>

        <div className="flex-1 relative w-full h-full">
          {septenios.map((etapa, i) => (
            <SeptenioCard
              key={etapa.num}
              etapa={etapa}
              index={i}
              total={septenios.length}
              scrollYProgress={scrollYProgress}
            />
          ))}
        </div>

        <div className="shrink-0 h-[3px] bg-[#1a2e25]/10 relative z-30">
          <motion.div
            className="absolute top-0 left-0 h-full bg-[var(--color-waldorf-moss)]"
            style={{ width: progressWidth }}
          />
        </div>
      </div>
    </section>
  )
}
