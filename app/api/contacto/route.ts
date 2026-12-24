import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { supabaseAdmin } from '@/lib/supabase-admin';
import {
  extractTurnstileToken,
  getClientIpFromHeaders,
  isHoneypotTriggered,
  verifyTurnstileToken,
} from '@/lib/security/turnstile';

export async function POST(req: Request) {
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const data = await req.json();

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
    
    const rawName = String(data.user_name ?? '').trim();
    const rawEmail = String(data.user_email ?? '').trim();
    const rawMessage = String(data.message ?? '').trim();

    if (!rawName || !rawEmail || !rawMessage) {
      return NextResponse.json({ error: 'Completa nombre, correo y mensaje.' }, { status: 400 });
    }

    const user_name = escapeHTML(rawName);
    const user_email = escapeHTML(rawEmail);
    const message = escapeHTML(rawMessage);
    const ai_referrer = typeof data.ai_referrer === 'string' ? data.ai_referrer.trim().slice(0, 120) : null;
    const utm_source = typeof data.utm_source === 'string' ? data.utm_source.trim().slice(0, 120) : null;

    // Forms ("Notifications are alerts, not storage"): persistir primero antes de notificar
    const { error: msgError } = await supabaseAdmin.from('contact_messages').insert([
      {
        nombre: user_name,
        email: user_email,
        mensaje: message,
        ...(ai_referrer ? { ai_referrer } : {}),
        ...(utm_source ? { utm_source } : {}),
      },
    ]);

    if (msgError) {
      // Fallback seguro si contact_messages aún no fue migrada: registrar en leads_admision
      await supabaseAdmin
        .from('leads_admision')
        .insert([
          {
            nombre_apoderado: user_name,
            email_apoderado: user_email,
            telefono_apoderado: 'Contacto Web',
            nombre_nino: 'Consulta General',
            edad_nino: '-',
            curso_postula: `Mensaje Web: ${message.slice(0, 240)}`,
            estado: 'nuevo',
            origen: 'Formulario Contacto',
            ...(ai_referrer ? { ai_referrer } : {}),
            ...(utm_source ? { utm_source } : {}),
          },
        ])
        .then(() => undefined, () => undefined);
    }

    const htmlContent = `
      <h2>¡Nuevo Mensaje de Contacto (Sitio Web)! ✉️</h2>
      <p>Has recibido un nuevo mensaje a través del formulario "Hablemos" del sitio web.</p>
      <h3>Datos del Remitente:</h3>
      <ul>
        <li><strong>Nombre:</strong> ${user_name}</li>
        <li><strong>Email:</strong> ${user_email}</li>
      </ul>
      <h3>Mensaje:</h3>
      <p style="padding: 15px; background-color: #f5f5f5; border-left: 4px solid #2b4c3b; border-radius: 4px;">
        ${message.replace(/\n/g, '<br/>')}
      </p>
    `;

    // Enviar Alerta por Email usando Resend
    await resend.emails.send({
      from: 'Colegio Waldorf Trekan <onboarding@resend.dev>', // Fallback seguro
      to: 'admision@colegiowaldorftrekan.cl',
      replyTo: user_email, // Permite responder directamente al usuario
      subject: `NUEVO MENSAJE WEB: ${user_name}`,
      html: htmlContent
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error procesando mensaje de contacto:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
