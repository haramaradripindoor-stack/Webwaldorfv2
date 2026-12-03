'use client'

import { useState } from 'react'
import Image from 'next/image'
import { motion } from 'framer-motion'

interface PillarCard {
  id: string
  titleBefore: string
  highlightWord: string
  body: string
  imageUrl: string
  imageAlt: string
}

const PILLAR_CARDS: PillarCard[] = [
  {
    id: 'aula-calma',
    titleBefore: 'Aulas vivas de',
    highlightWord: 'madera',
    body: 'Máximo 16 niños por curso con un maestro que acompaña el proceso integral del septenio.',
    imageUrl: '/assets/pilares/aula_madera_ventanales.webp',
    imageAlt: 'Sala de madera nativa con ventanales al bosque en Colegio Waldorf Trekan',
  },
  {
    id: 'oficios-manos',
    titleBefore: 'Oficios que',
    highlightWord: 'enraízan',
    body: 'Carpintería, lana, acuarela y música integradas en el ritmo diario, sin pantallas.',
    imageUrl: '/assets/galeria/galeria_02_herramientas_madera.webp',
    imageAlt: 'Herramientas y trabajo manual en madera dentro del taller Waldorf Trekan',
  },
  {
    id: 'bosque-ivian',
    titleBefore: 'Infancia en el',
    highlightWord: 'bosque',
    body: 'Salidas, huerta y juego libre en Parque Ivian para crecer con calma y voluntad.',
    imageUrl: '/imagenes-web/actividapedagogicahumedales5.jpg',
    imageAlt: 'Estudiantes de Colegio Waldorf Trekan explorando humedales en Puerto Varas',
  },
]

const BEFORE_AFTER = {
  antes: [
    'Cursos masivos de 35 a 45 estudiantes por sala.',
    'Evaluación reducida a notas numéricas y memorización rápida.',
    'Uso temprano de pantallas dentro y fuera de la jornada.',
    'Arte y naturaleza relegados a talleres opcionales.',
  ],
  despues: [
    'Grupos de máximo 16 niñas y niños por aula.',
    'Informes narrativos biográficos y cuadernos de época propios.',
    '0% pantallas en los primeros dos septenios.',
    'Oficios, música, huerta y bosque en el corazón de la mañana.',
  ],
}

/**
 * Bloque 3 de Marina Budarina (The Transformation: Antes vs Después) + TypeRevealBlock editorial.
 */
export default function TransformationSection() {
  const [view, setView] = useState<'despues' | 'antes'>('despues')

  return (
    <section className="py-24 px-6 md:px-12 bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
          <div className="max-w-2xl">
            <h2 className="text-3xl md:text-5xl font-serif font-light text-[var(--accent-moss)] leading-tight">
              Cómo cambia la semana de tu familia al entrar a{' '}
              <span className="font-bold italic text-[var(--accent-mustard)]">Trekan</span>.
            </h2>
          </div>

          <div className="inline-flex p-1.5 rounded-full bg-[var(--surface-paper)] border border-[var(--border-subtle)] self-start">
            <button
              type="button"
              onClick={() => setView('antes')}
              className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                view === 'antes'
                  ? 'bg-[var(--accent-terracotta)] text-[var(--ink-inverse)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--accent-moss)]'
              }`}
            >
              Sistema Masivo
            </button>
            <button
              type="button"
              onClick={() => setView('despues')}
              className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                view === 'despues'
                  ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--accent-moss)]'
              }`}
            >
              Ritmo en Trekan
            </button>
          </div>
        </div>

        {/* Módulo Comparativo Antes vs Después */}
        <div className="mb-12 p-8 md:p-10 rounded-[var(--radius-card)] bg-[var(--surface-paper)] border border-[var(--border-subtle)]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {BEFORE_AFTER[view].map((line, i) => (
              <div key={line} className="flex items-start gap-4">
                <span
                  className={`mt-1 w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono font-bold shrink-0 ${
                    view === 'despues'
                      ? 'bg-[var(--accent-moss)] text-[var(--ink-inverse)]'
                      : 'bg-[var(--accent-terracotta)]/15 text-[var(--accent-terracotta)]'
                  }`}
                >
                  {i + 1}
                </span>
                <p className="text-base md:text-lg text-[var(--ink-primary)] leading-relaxed">
                  {line}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Pilares vivos de Trekan con fotografía real siempre visible */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
          {PILLAR_CARDS.map((item, idx) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, delay: idx * 0.1 }}
              className="group rounded-[var(--radius-card)] bg-[var(--surface-paper)] border border-[var(--border-subtle)] overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                <Image
                  src={item.imageUrl}
                  alt={item.imageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-6 md:p-7 flex-1 flex flex-col">
                <h3 className="text-xl md:text-2xl font-serif font-light text-[var(--accent-moss)] leading-snug">
                  {item.titleBefore}{' '}
                  <span className="font-bold italic text-[var(--accent-terracotta)]">
                    {item.highlightWord}
                  </span>
                </h3>
                <p className="mt-3 text-sm md:text-base text-[var(--ink-muted)] leading-relaxed">
                  {item.body}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  )
}
