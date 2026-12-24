import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';
import { createHash, randomUUID } from 'crypto';
import ADMISION_CONFIG from '@/config/admision';
import {
  extractTurnstileToken,
  getClientIpFromHeaders,
  isHoneypotTriggered,
  verifyTurnstileToken,
} from '@/lib/security/turnstile';

const resend = new Resend(process.env.RESEND_API_KEY);
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY! // Usamos el service role en el backend
);

// --- Meta Conversions API (CAPI) Server-Side ---
// Garantiza el registro del Lead en Meta aunque el navegador redirija a WhatsApp
// antes de que el fbq() cliente-lado termine de enviarse, con deduplicación via event_id.
function normalizeChileanPhone(rawPhone?: string): string | undefined {
  if (!rawPhone) return undefined;
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return undefined;
  if (digits.length === 9 && digits.startsWith('9')) return `56${digits}`;
  if (digits.length === 8) return `569${digits}`;
  return digits;
}

function readCookieFromHeader(cookieHeader: string | null, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  const match = cookieHeader
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=').slice(1).join('=')) : undefined;
}

async function fireMetaCAPI(payload: {
  email?: string;
  phone?: string;
  clientIp?: string;
  userAgent?: string;
  eventId?: string;
  fbp?: string;
  fbc?: string;
  eventSourceUrl?: string;
}) {
  const pixelId = process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID;
  const accessToken = process.env.META_CAPI_ACCESS_TOKEN || process.env.META_ACCESS_TOKEN;

  if (!pixelId || !accessToken) {
    console.warn('[CAPI] META_CAPI_ACCESS_TOKEN o PIXEL_ID no configurados. Saltando CAPI.');
    return;
  }

  // Evitar contaminar el dataset de producción desde previews (*.vercel.app) o localhost
  const sourceUrl = payload.eventSourceUrl || 'https://www.colegiowaldorftrekan.cl/admision';
  try {
    const sourceHost = new URL(sourceUrl).hostname;
    const isNonProdHost =
      sourceHost === 'localhost' ||
      sourceHost === '127.0.0.1' ||
      sourceHost.endsWith('.vercel.app');
    if (isNonProdHost && !process.env.META_TEST_EVENT_CODE) {
      console.info(`[CAPI] Host no productivo (${sourceHost}) sin META_TEST_EVENT_CODE. Saltando CAPI.`);
      return;
    }
  } catch {
    // URL inválida: seguimos con fallback oficial
  }

  // SHA-256 hash requerido por Meta para PII
  const hash = (value?: string) =>
    value ? createHash('sha256').update(value.trim().toLowerCase()).digest('hex') : undefined;

  const normalizedPhone = normalizeChileanPhone(payload.phone);
  const userData: Record<string, string | undefined> = {
    country: hash('cl'),
  };
  if (payload.email) userData.em = hash(payload.email);
  if (normalizedPhone) userData.ph = hash(normalizedPhone);
  if (payload.clientIp) userData.client_ip_address = payload.clientIp;
  if (payload.userAgent) userData.client_user_agent = payload.userAgent;
  if (payload.fbp) userData.fbp = payload.fbp;
  if (payload.fbc) userData.fbc = payload.fbc;

  const eventEntry: Record<string, unknown> = {
    event_name: 'Lead',
    event_time: Math.floor(Date.now() / 1000),
    action_source: 'website',
    event_source_url: sourceUrl,
    event_id: payload.eventId || randomUUID(),
    user_data: userData,
  };

  const eventPayload: Record<string, unknown> = {
    data: [eventEntry],
  };
  if (process.env.META_TEST_EVENT_CODE) {
    eventPayload.test_event_code = process.env.META_TEST_EVENT_CODE;
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${pixelId}/events?access_token=${accessToken}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventPayload),
      }
    );
    const result = await res.json();
    console.log('[CAPI] Lead enviado a Meta:', JSON.stringify(result));
  } catch (err) {
    console.error('[CAPI] Error enviando evento a Meta:', err);
  }
}

export async function POST(req: Request) {
  try {
    const data = await req.json();

    // Anti-spam honeypot: ignorar silenciosamente envíos automatizados
    if (isHoneypotTriggered(data.website_url)) {
      return NextResponse.json({ success: true, ignored: true });
    }

    const turnstile = await verifyTurnstileToken({
      token: extractTurnstileToken(data),
      remoteIp: getClientIpFromHeaders(req.headers),
    });
    if (!turnstile.ok) {
      return NextResponse.json({ error: turnstile.error }, { status: 400 });
    }

    const escapeHTML = (str: string) => str ? String(str).replace(/[&<>'"]/g, 
      tag => ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          "'": '&#39;',
          '"': '&quot;'
        }[tag] || tag)
    ) : '';
    
    let { nombre_apoderado, telefono_apoderado, email_apoderado, nombre_nino, edad_nino, curso_postula, datos_extra_postulacion, origen } = data;
    const rawNombre = String(nombre_apoderado ?? '').trim();
    const rawTelefono = String(telefono_apoderado ?? '').trim();
    const rawEmail = String(email_apoderado ?? '').trim();

    const isMissingOrPlaceholder = (value: string, placeholders: string[]) => {
      const normalized = value.trim().toLowerCase();
      return !normalized || placeholders.includes(normalized);
    };

    const hasRealName = !isMissingOrPlaceholder(rawNombre, ['consulta whatsapp', 'sin nombre', 'por definir', '-']);
    const hasRealPhone = !isMissingOrPlaceholder(rawTelefono, ['vía whatsapp (pendiente)', 'via whatsapp (pendiente)', 'pendiente', '-']);
    const hasRealEmail = !isMissingOrPlaceholder(rawEmail, ['pendiente', 'por definir', '-']);

    if (!hasRealName || (!hasRealPhone && !hasRealEmail)) {
      return NextResponse.json(
        { error: 'Se requiere nombre real y al menos teléfono o correo de contacto.' },
        { status: 400 }
      );
    }

    nombre_apoderado = escapeHTML(rawNombre);
    telefono_apoderado = escapeHTML(rawTelefono);
    email_apoderado = escapeHTML(rawEmail);
    nombre_nino = escapeHTML(String(nombre_nino ?? '').trim());
    edad_nino = escapeHTML(String(edad_nino ?? '').trim());
    curso_postula = escapeHTML(String(curso_postula ?? '').trim());
    const leadOrigen = origen ? escapeHTML(origen) : (datos_extra_postulacion ? 'Formulario Completo' : 'Formulario Web');

    // Si viene el payload completo (datos_extra_postulacion), empaquetamos la info en curso_postula para no alterar la DB
    if (datos_extra_postulacion) {
      const extra = datos_extra_postulacion;
      curso_postula = `${curso_postula} | Horario: ${escapeHTML(extra.contactTime)} | NEE: ${extra.hasNee === 'Sí' ? escapeHTML(extra.neeType) : 'No'} | Ciudad: ${escapeHTML(extra.city)} | Traslado: ${escapeHTML(extra.movingCity)} | Interés: ${escapeHTML(extra.interestLevel)} | Saber más: ${escapeHTML(extra.whatToKnow.join(', '))} | Dudas: ${escapeHTML(extra.extraQuestions)}`;
    }

    const cleanAttr = (val: unknown) =>
      typeof val === 'string' && val.trim() ? val.trim().slice(0, 120) : null;

    const aiReferrer = cleanAttr(data.ai_referrer);
    const utmSource = cleanAttr(data.utm_source);
    const utmMedium = cleanAttr(data.utm_medium);
    const utmCampaign = cleanAttr(data.utm_campaign);

    // 1. Guardar en Supabase CRM (Forms: persistir primero antes de alertas/notificaciones)
    const baseLeadRow = {
      nombre_apoderado,
      telefono_apoderado,
      email_apoderado,
      nombre_nino,
      edad_nino,
      curso_postula,
      estado: 'nuevo',
      origen: leadOrigen,
    };

    const enrichedLeadRow = {
      ...baseLeadRow,
      ...(aiReferrer ? { ai_referrer: aiReferrer } : {}),
      ...(utmSource ? { utm_source: utmSource } : {}),
      ...(utmMedium ? { utm_medium: utmMedium } : {}),
      ...(utmCampaign ? { utm_campaign: utmCampaign } : {}),
    };

    let { error: dbError } = await supabase.from('leads_admision').insert([enrichedLeadRow]);
    if (dbError && (aiReferrer || utmSource || utmMedium || utmCampaign)) {
      // Fallback seguro si un entorno aún no ejecutó la migración de atribución
      const retry = await supabase.from('leads_admision').insert([baseLeadRow]);
      dbError = retry.error;
    }

    if (dbError) throw dbError;

    // 2. Meta Conversions API (CAPI) — Server-Side Lead Event
    // Se espera con await antes de responder para que Vercel serverless no aborte la petición,
    // garantizando deduplicación (event_id) y cookies fbp/fbc.
    const cookieHeader = req.headers.get('cookie');
    await fireMetaCAPI({
      email: email_apoderado !== 'Pendiente' ? email_apoderado : undefined,
      phone: telefono_apoderado !== 'Vía WhatsApp (Pendiente)' ? telefono_apoderado : undefined,
      clientIp: req.headers.get('x-forwarded-for')?.split(',')[0] || undefined,
      userAgent: req.headers.get('user-agent') || undefined,
      eventId: typeof data.event_id === 'string' && data.event_id.trim() ? data.event_id.trim() : undefined,
      fbp: typeof data.fbp === 'string' ? data.fbp : readCookieFromHeader(cookieHeader, '_fbp'),
      fbc: typeof data.fbc === 'string' ? data.fbc : readCookieFromHeader(cookieHeader, '_fbc'),
      eventSourceUrl: typeof data.event_source_url === 'string' ? data.event_source_url : undefined,
    }).catch((err) => {
      console.error('[CAPI] Fallo no bloqueante al enviar Lead a Meta:', err);
    });

    // 3. Enviar Alerta por Email a Ivonne usando Resend
    let htmlContent = '';

    if (datos_extra_postulacion) {
      const e = datos_extra_postulacion;
      htmlContent = `
        <h2>¡Postulación Formal Completa! 📝</h2>
        <p>Un apoderado ha completado el formulario largo (6 secciones). Revisa todos los detalles a continuación.</p>
        
        <h3>1. Datos del Apoderado:</h3>
        <ul>
          <li><strong>Nombre:</strong> ${nombre_apoderado}</li>
          <li><strong>Teléfono:</strong> ${telefono_apoderado}</li>
          <li><strong>Email:</strong> ${email_apoderado}</li>
          <li><strong>Horario Preferido:</strong> ${escapeHTML(e.contactTime) || 'No especificado'}</li>
        </ul>
        
        <h3>2. Datos del Postulante:</h3>
        <ul>
          <li><strong>Niño/a:</strong> ${nombre_nino}</li>
          <li><strong>Edad:</strong> ${edad_nino}</li>
          <li><strong>Curso(s):</strong> ${escapeHTML(e.appliedCourse.join(', '))}</li>
        </ul>

        <h3>3. Información Familiar:</h3>
        <ul>
          <li><strong>¿Más hijos postulan?:</strong> ${escapeHTML(e.moreChildren)} ${e.moreChildren === 'Sí' ? '(' + escapeHTML(e.howManyChildren) + ')' : ''}</li>
          <li><strong>¿Importante mismo establecimiento?:</strong> ${escapeHTML(e.sameSchoolImportant)}</li>
        </ul>

        <h3>4. Necesidades Educativas Especiales (NEE):</h3>
        <ul>
          <li><strong>¿Tiene NEE?:</strong> ${escapeHTML(e.hasNee)}</li>
          <li><strong>Tipo de NEE:</strong> ${e.hasNee === 'Sí' ? escapeHTML(e.neeType) : 'N/A'}</li>
        </ul>

        <h3>5. Ubicación e Interés:</h3>
        <ul>
          <li><strong>Ciudad actual:</strong> ${escapeHTML(e.city)}</li>
          <li><strong>¿Traslado?:</strong> ${escapeHTML(e.movingCity)}</li>
          <li><strong>Nivel de Interés:</strong> ${escapeHTML(e.interestLevel)}</li>
          <li><strong>Desea saber sobre:</strong> ${escapeHTML(e.whatToKnow.join(', '))}</li>
          <li><strong>Dudas o comentarios extras:</strong> ${escapeHTML(e.extraQuestions) || 'Ninguno'}</li>
        </ul>
        
        <br/>
        <p><a href="https://www.colegiowaldorftrekan.cl/admin/admisiones" style="padding: 10px 20px; background-color: #2b4c3b; color: white; text-decoration: none; border-radius: 5px;">Ir al Panel CRM</a></p>
      `;
    } else {
      // Plantilla antigua para el formulario corto
      htmlContent = `
        <h2>¡Nuevo Contacto Rápido de Admisión! 🎯</h2>
        <p>Un nuevo apoderado ha llenado el formulario web rápido y ha sido registrado en el CRM.</p>
        <h3>Datos del Apoderado:</h3>
        <ul>
          <li><strong>Nombre:</strong> ${nombre_apoderado}</li>
          <li><strong>WhatsApp:</strong> ${telefono_apoderado}</li>
          <li><strong>Email:</strong> ${email_apoderado}</li>
        </ul>
        <h3>Datos del Postulante:</h3>
        <ul>
          <li><strong>Niño/a:</strong> ${nombre_nino}</li>
          <li><strong>Edad:</strong> ${edad_nino}</li>
          <li><strong>Notas/Día:</strong> ${curso_postula}</li>
        </ul>
        <br/>
        <p><a href="https://www.colegiowaldorftrekan.cl/admin/admisiones" style="padding: 10px 20px; background-color: #2b4c3b; color: white; text-decoration: none; border-radius: 5px;">Ir al Panel CRM</a></p>
      `;
    }

    try {
      await resend.emails.send({
        from: 'Colegio Waldorf Trekan <onboarding@resend.dev>', // Usamos el fallback seguro de Resend
        to: 'admision@colegiowaldorftrekan.cl',
        subject: `NUEVO LEAD: ${nombre_apoderado} (${ADMISION_CONFIG.title})`,
        html: htmlContent
      });
    } catch (emailError) {
      console.error('Error enviando email con Resend:', emailError);
      // No rompemos el flujo si el correo falla, el lead ya está en la DB
    }

    // 4. Enviar Webhook a n8n para alerta por WhatsApp
    try {
      const n8nWebhookUrl = process.env.N8N_WEBHOOK_URL;
      if (n8nWebhookUrl) {
        await fetch(n8nWebhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Bypass-Tunnel-Reminder': 'true'
          },
          body: JSON.stringify({
            event: 'new_lead',
            source: datos_extra_postulacion ? 'Formulario Completo' : 'Formulario Web',
            lead: {
              nombre_apoderado,
              telefono_apoderado,
              email_apoderado,
              nombre_nino,
              curso_postula
            }
          })
        });
      } else {
        console.warn('N8N_WEBHOOK_URL no está configurada. Saltando envío a n8n.');
      }
    } catch (n8nError) {
      console.error('Error enviando webhook a n8n:', n8nError);
      // No rompemos el flujo de la UI si n8n falla
    }

    // 5. Enviar mensaje de bienvenida por WhatsApp vía Baileys si está configurado
    const baileysUrl = process.env.BAILEYS_API_URL;
    if (baileysUrl && telefono_apoderado && telefono_apoderado !== 'Vía WhatsApp (Pendiente)') {
      const baileysMessage = `🌿 *Colegio Waldorf Trekan*\n\nHola ${nombre_apoderado}, ¡qué lindo que nos hayas escrito!\n\nRecibimos tus datos correctamente y te hemos enviado un correo de confirmación a *${email_apoderado !== 'Pendiente' ? email_apoderado : 'tu correo'}*.\n\nIvonne, nuestra coordinadora de admisión, se pondrá en contacto contigo personalmente para coordinar una visita al colegio.\n\nMientras tanto, te invitamos a conocernos en:\n🌐 www.colegiowaldorftrekan.cl\n\n_Un proceso pensado para conocernos con calma_ 🍃`;

      fetch(`${baileysUrl.replace(/\/$/, '')}/api/send-message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: telefono_apoderado,
          message: baileysMessage
        })
      }).catch(err => {
        console.warn('[Baileys] Servicio no disponible, mensaje WhatsApp no enviado:', err.message);
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error procesando lead:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

