'use client'

import { motion } from 'framer-motion'

const PAIN_POINTS = [
  {
    title: 'Salas de 35 a 45 estudiantes',
    desc: 'Cuando un curso es multitudinario, el ritmo individual se diluye y la contención cercana se vuelve casi imposible.',
  },
  {
    title: 'Prisa constante y fragmentación',
    desc: 'Timbres cada 45 minutos, pruebas estandarizadas y tareas mecánicas desconectan la curiosidad natural del niño.',
  },
  {
    title: 'Pantallas desde edades tempranas',
    desc: 'El exceso de estímulos digitales desplaza el juego libre, los oficios manuales y la experiencia directa con la naturaleza.',
  },
]

/**
 * Bloque 2 de Marina Budarina (Magnifying the Problem) adaptado al tono sereno de Trekan.
 */
export default function ProblemSection() {
  return (
    <section className="py-24 px-6 md:px-12 bg-[var(--surface-paper)] text-[var(--ink-primary)] border-y border-[var(--border-subtle)]">
      <div className="max-w-6xl mx-auto">
        <div className="max-w-3xl mb-14">
          <h2 className="text-3xl md:text-5xl font-serif font-light text-[var(--accent-moss)] leading-tight">
            Muchos niños no rechazan aprender; rechazan el{' '}
            <span className="font-bold italic text-[var(--accent-terracotta)]">ritmo sin pausa</span>.
          </h2>
          <p className="mt-5 text-base md:text-lg text-[var(--ink-muted)] leading-relaxed">
            La mayoría de las familias que llegan a Parque Ivian comparten la misma inquietud al observar la rutina escolar convencional.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {PAIN_POINTS.map((item, idx) => (
            <motion.article
              key={item.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, delay: idx * 0.1 }}
              className="p-8 rounded-[var(--radius-card)] bg-[var(--surface-canvas)] border border-[var(--border-subtle)]"
            >
              <span className="font-mono text-xs font-bold text-[var(--accent-terracotta)]">
                0{idx + 1}
              </span>
              <h3 className="mt-3 text-xl font-serif font-bold text-[var(--accent-moss)]">
                {item.title}
              </h3>
              <p className="mt-3 text-sm md:text-base text-[var(--ink-muted)] leading-relaxed">
                {item.desc}
              </p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  )
}
