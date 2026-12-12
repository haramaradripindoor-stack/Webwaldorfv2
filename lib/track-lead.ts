'use client'

import ADMISION_CONFIG from '@/config/admision'
import { trackContactClick, trackLeadConversion } from '@/lib/tracking'

export interface TrackLeadInput {
  nombre_apoderado?: string
  telefono_apoderado?: string
  email_apoderado?: string
  nombre_nino?: string
  edad_nino?: string
  curso_postula: string
  origen: string
}

/**
 * Valida si existen datos reales de contacto antes de registrar conversión Lead:
 * - Sin datos reales (clic directo a WhatsApp), dispara solo Contact y evita filas fantasma.
 * - Con datos reales, dispara trackLeadConversion (Meta Pixel + GA4/GTM + event_id CAPI) y persiste en /api/leads.
 * En localhost/127.0.0.1 opera en modo seguro sin enviar eventos a producción.
 */
export async function trackAndPersistLead(input: TrackLeadInput) {
  if (typeof window === 'undefined') return

  const isLocalPreview =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1'

  if (isLocalPreview) {
    console.info('[Preview SafeMode] Lead simulado (no enviado a Meta/Supabase/Resend):', input)
    return
  }

  const nombre = input.nombre_apoderado?.trim() || ''
  const telefono = input.telefono_apoderado?.trim() || ''
  const email = input.email_apoderado?.trim() || ''
  const hasRealName = Boolean(nombre) && nombre.toLowerCase() !== 'consulta whatsapp'
  const hasRealPhone =
    Boolean(telefono) && telefono.toLowerCase() !== 'vía whatsapp (pendiente)'
  const hasRealEmail = Boolean(email) && email.toLowerCase() !== 'pendiente'

  // Sin datos reales de contacto, registrar solo Contact (WhatsApp) y no inflar el evento Lead.
  if (!hasRealName || (!hasRealPhone && !hasRealEmail)) {
    trackContactClick('whatsapp', input.origen)
    return
  }

  const trackingMeta = trackLeadConversion({
    content_name: input.curso_postula,
    content_category: ADMISION_CONFIG.title,
    currency: 'CLP',
    value: 0,
    cursos: input.curso_postula,
  })

  try {
    await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre_apoderado: nombre,
        telefono_apoderado: hasRealPhone ? telefono : 'Vía WhatsApp (Pendiente)',
        email_apoderado: hasRealEmail ? email : 'Pendiente',
        nombre_nino: input.nombre_nino?.trim() || 'Por definir',
        edad_nino: input.edad_nino?.trim() || '',
        curso_postula: input.curso_postula,
        origen: input.origen,
        ...trackingMeta,
      }),
    })
  } catch (err) {
    console.error('[LeadTracking] /api/leads error:', err)
  }
}
