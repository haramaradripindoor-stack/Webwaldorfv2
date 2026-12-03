'use client'

import Link from 'next/link'
import { ShieldCheck, Compass, Wallet, ArrowRight } from 'lucide-react'
import ADMISION_CONFIG from '@/config/admision'

const OBJECTIONS = [
  {
    icon: ShieldCheck,
    question: '¿Tiene validez oficial ante el Mineduc?',
    answer:
      'Sí. Nuestros estudiantes rinden Exámenes Libres ante establecimientos designados por el Mineduc, obteniendo certificados oficiales con plena validez legal. En escuelas Waldorf de Chile, cerca del 90% logra notas entre 5,0 y 7,0.',
    ctaLabel: 'Ver detalle y fuentes Mineduc',
    href: '#faq',
  },
  {
    icon: Compass,
    question: '¿Cómo es la transición desde otro colegio?',
    answer:
      'Sin pruebas estresantes de selección. Comenzamos con una visita presencial y una entrevista familiar con el equipo pedagógico para cuidar una adaptación gradual y respetuosa en cursos de máximo 16 estudiantes.',
    ctaLabel: 'Conocer el paso a paso',
    href: `/admision#proceso`,
  },
  {
    icon: Wallet,
    question: '¿Los valores son claros desde el inicio?',
    answer:
      'Totalmente. Publicamos matrícula, escolaridad mensual de Kínder y Básica, cuota de materiales e incorporación de forma abierta en la sección de Admisión, junto con el Aporte Solidario voluntario.',
    ctaLabel: `Revisar valores ${ADMISION_CONFIG.activeYear}`,
    href: '/admision#valores',
  },
]

/**
 * Bloque 5 de Marina Budarina (Objection Killers) — Desactivación frontal de dudas clave.
 */
export default function ObjectionKillersSection() {
  return (
    <section className="py-24 px-6 md:px-12 bg-[var(--surface-paper)] text-[var(--ink-primary)] border-y border-[var(--border-subtle)]">
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-14">
          <h2 className="text-3xl md:text-5xl font-serif font-light text-[var(--accent-moss)] leading-tight">
            Las preguntas esenciales antes de{' '}
            <span className="font-bold italic text-[var(--accent-terracotta)]">visitarnos</span>.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {OBJECTIONS.map((item) => {
            const Icon = item.icon
            return (
              <article
                key={item.question}
                className="p-8 rounded-[var(--radius-card)] bg-[var(--surface-canvas)] border border-[var(--border-subtle)] flex flex-col justify-between gap-6"
              >
                <div>
                  <div className="w-11 h-11 rounded-full bg-[var(--accent-moss)] text-[var(--ink-inverse)] flex items-center justify-center mb-6">
                    <Icon size={20} />
                  </div>
                  <h3 className="text-xl font-serif font-bold text-[var(--accent-moss)] mb-3 leading-snug">
                    {item.question}
                  </h3>
                  <p className="text-sm md:text-base text-[var(--ink-muted)] leading-relaxed">
                    {item.answer}
                  </p>
                </div>

                <Link
                  href={item.href}
                  className="inline-flex items-center gap-2 text-sm font-bold text-[var(--accent-terracotta)] hover:opacity-80 transition-opacity"
                >
                  <span>{item.ctaLabel}</span>
                  <ArrowRight size={15} />
                </Link>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
