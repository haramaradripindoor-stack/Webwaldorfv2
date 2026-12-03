'use client'

import ADMISION_CONFIG from '@/config/admision'
import { trackLeadConversion } from '@/lib/tracking'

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
 * Reutiliza trackLeadConversion (Meta Pixel + GA4/GTM + event_id CAPI)
 * y persiste el lead en /api/leads para que ningún CTA pierda atribución.
 * En localhost/127.0.0.1 opera en modo seguro sin enviar leads de prueba a producción.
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
        nombre_apoderado: input.nombre_apoderado || 'Consulta WhatsApp',
        telefono_apoderado: input.telefono_apoderado || 'Vía WhatsApp (Pendiente)',
        email_apoderado: input.email_apoderado || 'Pendiente',
        nombre_nino: input.nombre_nino || 'Por definir',
        edad_nino: input.edad_nino || '',
        curso_postula: input.curso_postula,
        origen: input.origen,
        ...trackingMeta,
      }),
    })
  } catch (err) {
    console.error('[LeadTracking] /api/leads error:', err)
  }
}
