'use client'

import Link from 'next/link'
import { CalendarCheck } from 'lucide-react'
import ADMISION_CONFIG from '@/config/admision'
import { playWarmChime } from '@/lib/haptic-audio'

/**
 * Ley de Fitts en móvil (<768px): CTA primario anclado en la zona natural del pulgar
 * con altura mínima garantizada >= 48px y sin solapar widgets laterales.
 */
export default function MobileStickyAdmisionBar() {
  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-40 px-4 py-3 bg-[var(--surface-canvas)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] shadow-lg">
      <Link
        href="/admision"
        onClick={() => playWarmChime(587)}
        className="w-full min-h-[48px] px-6 py-3 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] font-bold text-sm flex items-center justify-center gap-2.5 active:scale-95 transition-transform"
      >
        <CalendarCheck size={18} className="text-[var(--accent-gold-soft)]" />
        <span>Agendar Visita · {ADMISION_CONFIG.title}</span>
      </Link>
    </div>
  )
}
