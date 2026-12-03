'use client'

import { useRouter } from 'next/navigation'
import { CheckCircle2 } from 'lucide-react'
import ADMISION_CONFIG from '@/config/admision'
import { HapticActionButton } from '@/components/motion/HapticActionButton'
import { playWarmChime } from '@/lib/haptic-audio'

const INCLUDED = [
  `Grupos íntimos de máximo ${ADMISION_CONFIG.maxStudentsPerClass} estudiantes por curso (${ADMISION_CONFIG.coursesRange}).`,
  'Carpintería, tejido en lana, acuarela, música, huerta y salidas a Parque Ivian en la jornada.',
  'Acompañamiento cercano por Maestro Guía durante el ciclo escolar.',
  'Valores transparentes publicados: Kínder $270.000/mes · Básica $330.000/mes.',
]

/**
 * Bloque 8 de Marina Budarina (Value Anchor) + HapticActionButton sin layout shift.
 */
export default function ValueAnchorSection() {
  const router = useRouter()

  return (
    <section className="py-24 px-6 md:px-12 bg-[var(--surface-moss)] text-[var(--ink-inverse)]">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <h2 className="text-3xl md:text-5xl font-serif font-light text-[var(--ink-inverse)] leading-tight">
            Claridad total sobre lo que{' '}
            <span className="font-bold italic text-[var(--accent-gold-soft)]">sostiene</span> cada jornada.
          </h2>
          <ul className="space-y-4">
            {INCLUDED.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm md:text-base text-white/90 leading-relaxed">
                <CheckCircle2 size={18} className="text-[var(--accent-gold-soft)] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5 p-8 md:p-10 rounded-[var(--radius-card)] bg-[var(--surface-moss-card)] border border-[var(--border-inverse)] flex flex-col gap-6">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent-gold-soft)] block mb-2">
              {ADMISION_CONFIG.title} · {ADMISION_CONFIG.status}
            </span>
            <p className="text-2xl font-serif font-bold text-[var(--ink-inverse)]">
              Conoce la Casona y resuelve tus dudas en persona
            </p>
            <p className="mt-2 text-sm text-white/75 leading-relaxed">
              Revisamos disponibilidad de cupos y coordinamos una visita matinal junto a Ivonne Parada.
            </p>
          </div>

          <HapticActionButton
            label={`Ir a Admisión ${ADMISION_CONFIG.activeYear}`}
            variant="magnetic-pill"
            onAction={() => {
              playWarmChime(659)
              router.push('/admision#valores')
            }}
            className="w-full min-h-[48px]"
            style={{
              background: 'var(--action-cta-bg)',
              color: 'var(--action-cta-fg)',
              borderColor: 'transparent',
            }}
          />
        </div>
      </div>
    </section>
  )
}
