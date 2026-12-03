'use client'

import { Check, Minus } from 'lucide-react'
import ADMISION_CONFIG from '@/config/admision'

const COMPARISON_ROWS = [
  {
    criterion: 'Estudiantes por aula',
    traditional: '35 a 45 alumnos',
    trekan: `Máximo ${ADMISION_CONFIG.maxStudentsPerClass} por sala`,
  },
  {
    criterion: 'Niveles disponibles',
    traditional: 'Masificado por rendimiento',
    trekan: ADMISION_CONFIG.coursesRange,
  },
  {
    criterion: 'Pantallas en la infancia',
    traditional: 'Uso temprano en aula y tareas',
    trekan: '0% en los primeros dos septenios',
  },
  {
    criterion: 'Evaluación del aprendizaje',
    traditional: 'Notas numéricas y rankings',
    trekan: 'Informe biográfico + cuadernos de época',
  },
  {
    criterion: 'Arte, oficios y naturaleza',
    traditional: 'Talleres externos opcionales',
    trekan: 'Parte central de cada mañana',
  },
  {
    criterion: 'Validez de estudios',
    traditional: 'Certificación Mineduc',
    trekan: 'Exámenes Libres oficiales Mineduc',
  },
]

/**
 * Bloque 7 de Marina Budarina (Comparison Table) en dirección de arte editorial noble.
 */
export default function ComparisonTableSection() {
  return (
    <section className="py-24 px-6 md:px-12 bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <div className="max-w-5xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-3xl md:text-5xl font-serif font-light text-[var(--accent-moss)] leading-tight">
            Dos caminos para vivir la{' '}
            <span className="font-bold italic text-[var(--accent-mustard)]">etapa escolar</span>.
          </h2>
        </div>

        <div className="overflow-x-auto rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--surface-paper)]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)]">
                <th className="py-5 px-6 text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                  Criterio
                </th>
                <th className="py-5 px-6 text-sm font-serif font-semibold text-[var(--ink-muted)]">
                  Escolarización Masiva
                </th>
                <th className="py-5 px-6 text-sm font-serif font-bold text-[var(--ink-inverse)] bg-[var(--surface-moss)]">
                  Colegio Waldorf Trekan
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.criterion} className="border-b border-[var(--border-subtle)] last:border-b-0">
                  <td className="py-4 px-6 text-sm font-semibold text-[var(--accent-moss)]">
                    {row.criterion}
                  </td>
                  <td className="py-4 px-6 text-sm text-[var(--ink-muted)]">
                    <span className="inline-flex items-center gap-2">
                      <Minus size={14} className="shrink-0 opacity-60" />
                      <span>{row.traditional}</span>
                    </span>
                  </td>
                  <td className="py-4 px-6 text-sm font-semibold text-[var(--ink-inverse)] bg-[var(--surface-moss)]">
                    <span className="inline-flex items-center gap-2">
                      <Check size={15} className="shrink-0 text-[var(--accent-gold-soft)]" />
                      <span>{row.trekan}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
