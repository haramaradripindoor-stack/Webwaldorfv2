import { Resend } from 'resend';

export const TREKAN_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/15dY70AgE3N0cyw5HBo4LQ6j4YtoczobtPJ7xMdvhN8E/edit?gid=1432253049#gid=1432253049';

export interface LeadAdmisionRecord {
  id?: string;
  created_at?: string;
  nombre_apoderado?: string | null;
  nombre_nino?: string | null;
  edad_nino?: string | null;
  curso_postula?: string | null;
  telefono_apoderado?: string | null;
  email_apoderado?: string | null;
  horario_preferido?: string | null;
  dudas_comentarios?: string | null;
  estado?: string | null;
  origen?: string | null;
  notas?: string | null;
}

export interface SheetRowPayload {
  supabaseId: string;
  fechaFormulario: string;
  apoderado: string;
  nombreNino: string;
  edad: string;
  cursoPostulado: string;
  telefono: string;
  correo: string;
  horarioPreferido: string;
  dudasComentarios: string;
  etapa: string;
  canal: string;
  notasAnteriores: string;
}

const COURSE_MATCHERS: Array<[RegExp, string]> = [
  [/medio\s*menor/i, 'Medio Menor'],
  [/medio\s*mayor/i, 'Medio Mayor'],
  [/pre[-\s]*k[ií]nder/i, 'Pre-Kínder'],
  [/k[ií]nder/i, 'Kínder'],
  [/\b1(ro|°|o)?\s*b[aá]sico/i, '1° Básico'],
  [/\b2(do|°|o)?\s*b[aá]sico/i, '2° Básico'],
  [/\b3(ro|°|o)?\s*b[aá]sico/i, '3° Básico'],
  [/\b4(to|°|o)?\s*b[aá]sico/i, '4° Básico'],
  [/\b5(to|°|o)?\s*b[aá]sico/i, '5° Básico'],
  [/\b6(to|°|o)?\s*b[aá]sico/i, '6° Básico'],
  [/\b7(mo|°|o)?\s*b[aá]sico/i, '7° Básico'],
  [/\b8(vo|°|o)?\s*b[aá]sico/i, '8° Básico'],
  [/\b1(ro|°|o)?\s*medio/i, '1° Medio'],
  [/\b2(do|°|o)?\s*medio/i, '2° Medio'],
  [/\b3(ro|°|o)?\s*medio/i, '3° Medio'],
  [/\b4(to|°|o)?\s*medio/i, '4° Medio'],
];

export function normalizeChileanDigits(raw?: string | null): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 9 && digits.startsWith('9')) return `56${digits}`;
  if (digits.length === 8) return `569${digits}`;
  return digits;
}

export function buildWhatsAppReplyLink(lead: Pick<SheetRowPayload, 'apoderado' | 'telefono' | 'cursoPostulado'>): string {
  const digits = normalizeChileanDigits(lead.telefono);
  if (!digits) return '';
  const text = `Hola ${lead.apoderado}, te saluda Ivonne del Colegio Waldorf Trekan. Recibimos tu consulta de admisión${lead.cursoPostulado ? ` para ${lead.cursoPostulado}` : ''}. ¿En qué horario te acomoda conversar?`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function extractSerializedField(cursoPostula: string, key: string): string {
  if (!cursoPostula.includes('|')) return '';
  for (const part of cursoPostula.split('|')) {
    const trimmed = part.trim();
    if (trimmed.toLowerCase().startsWith(`${key.toLowerCase()}:`)) {
      return trimmed.slice(key.length + 1).trim();
    }
  }
  return '';
}

export function normalizeCursoForSheet(rawCurso?: string | null): string {
  const base = (rawCurso || '').split('|')[0].trim();
  if (!base) return 'Por consultar';
  // Si vienen múltiples cursos (modo hermanos), conservamos el detalle legible
  const matched = COURSE_MATCHERS.filter(([rx]) => rx.test(base)).map(([, label]) => label);
  if (matched.length === 1 && !base.includes(',')) return matched[0];
  return base.replace(/\s*\(\d{4}\)/g, '').trim();
}

export function mapEstadoToEtapa(estado?: string | null): string {
  switch ((estado || '').toLowerCase()) {
    case 'entrevista':
      return 'Visita agendada';
    case 'evaluacion':
      return 'Decisión pendiente';
    case 'matriculado':
      return 'Matriculado';
    case 'no_corresponde':
    case 'no_continua':
      return 'Descartado';
    default:
      return 'Nuevo';
  }
}

export function mapOrigenToCanal(origen?: string | null): string {
  const o = (origen || '').toLowerCase();
  if (o.includes('whatsapp')) return 'WhatsApp';
  if (o.includes('correo') || o.includes('email')) return 'Correo electrónico';
  if (o.includes('llamada')) return 'Llamada';
  if (o.includes('presencial')) return 'Presencial';
  return 'Otro';
}

export function formatChileDate(iso?: string | null): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return new Date().toISOString().slice(0, 10);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Santiago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function toSheetRowPayload(record: LeadAdmisionRecord): SheetRowPayload {
  const rawCurso = record.curso_postula || '';
  const horario = record.horario_preferido?.trim() || extractSerializedField(rawCurso, 'Horario');
  const dudas =
    record.dudas_comentarios?.trim() ||
    extractSerializedField(rawCurso, 'Dudas') ||
    record.notas?.trim() ||
    '';

  return {
    supabaseId: record.id || '',
    fechaFormulario: formatChileDate(record.created_at),
    apoderado: (record.nombre_apoderado || 'Sin nombre').trim(),
    nombreNino: (record.nombre_nino || '').trim(),
    edad: (record.edad_nino || '').trim(),
    cursoPostulado: normalizeCursoForSheet(rawCurso),
    telefono: (record.telefono_apoderado || '').trim(),
    correo: (record.email_apoderado || '').trim(),
    horarioPreferido: horario,
    dudasComentarios: dudas,
    etapa: mapEstadoToEtapa(record.estado),
    canal: mapOrigenToCanal(record.origen),
    notasAnteriores: record.origen ? `Origen: ${record.origen}` : '',
  };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  }[ch] || ch));
}

export async function pushRowToGoogleSheet(row: SheetRowPayload): Promise<{ ok: boolean; status?: string; detail?: string }> {
  const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  if (!webhookUrl) {
    return { ok: false, detail: 'GOOGLE_SHEET_WEBHOOK_URL no configurada' };
  }

  const secret = process.env.GOOGLE_SHEET_WEBHOOK_SECRET || process.env.WEBHOOK_SECRET || '';
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret, lead: row }),
    redirect: 'follow',
  });

  const text = await res.text();
  if (!res.ok) {
    return { ok: false, detail: `Apps Script HTTP ${res.status}: ${text.slice(0, 200)}` };
  }

  try {
    const parsed = JSON.parse(text);
    return { ok: Boolean(parsed.ok), status: parsed.status, detail: parsed.error || parsed.message };
  } catch {
    return { ok: true, detail: text.slice(0, 200) };
  }
}

export async function notifyIvonne(row: SheetRowPayload): Promise<{ emailSent: boolean; telegramSent: boolean }> {
  const waLink = buildWhatsAppReplyLink(row);
  let emailSent = false;
  let telegramSent = false;

  // 1. Email vía Resend (si hay API key)
  if (process.env.RESEND_API_KEY) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const to = process.env.IVONNE_ALERT_EMAIL || 'admision@colegiowaldorftrekan.cl';
      await resend.emails.send({
        from: 'Colegio Waldorf Trekan <onboarding@resend.dev>',
        to,
        subject: `Nuevo interesado: ${row.apoderado} (${row.cursoPostulado})`,
        html: `
          <div style="font-family: sans-serif; color: #222; max-width: 560px;">
            <h2 style="color: #2b4c3b; margin-bottom: 8px;">Nuevo ingreso en Admisión</h2>
            <p style="margin-top: 0; color: #555;">Ya quedó registrado automáticamente en la planilla de seguimiento.</p>
            <ul style="line-height: 1.6;">
              <li><strong>Apoderado:</strong> ${escapeHtml(row.apoderado)}</li>
              <li><strong>Niño/a:</strong> ${escapeHtml(row.nombreNino || 'No indicado')} ${row.edad ? `(${escapeHtml(row.edad)})` : ''}</li>
              <li><strong>Curso:</strong> ${escapeHtml(row.cursoPostulado)}</li>
              <li><strong>Teléfono:</strong> ${escapeHtml(row.telefono || 'No indicado')}</li>
              <li><strong>Correo:</strong> ${escapeHtml(row.correo || 'No indicado')}</li>
              ${row.horarioPreferido ? `<li><strong>Horario:</strong> ${escapeHtml(row.horarioPreferido)}</li>` : ''}
              ${row.dudasComentarios ? `<li><strong>Comentarios:</strong> ${escapeHtml(row.dudasComentarios)}</li>` : ''}
              ${row.notasAnteriores ? `<li><strong>${escapeHtml(row.notasAnteriores)}</strong></li>` : ''}
            </ul>
            <div style="margin-top: 20px;">
              ${waLink ? `<a href="${waLink}" style="display:inline-block;padding:10px 16px;background:#25D366;color:#fff;text-decoration:none;border-radius:6px;font-weight:bold;margin-right:8px;">Escribirle por WhatsApp</a>` : ''}
              <a href="${TREKAN_SHEET_URL}" style="display:inline-block;padding:10px 16px;background:#2b4c3b;color:#fff;text-decoration:none;border-radius:6px;font-weight:bold;">Abrir Planilla</a>
            </div>
          </div>
        `,
      });
      emailSent = true;
    } catch (err) {
      console.error('[AdmisionSync] Error enviando email a Ivonne:', err);
    }
  }

  // 2. Push opcional vía Telegram Bot (sin tocar el WhatsApp de Ivonne)
  const tgToken = process.env.TELEGRAM_BOT_TOKEN;
  const tgChatId = process.env.IVONNE_TELEGRAM_CHAT_ID;
  if (tgToken && tgChatId) {
    try {
      const lines = [
        `🌿 *Nuevo interesado en Admisión*`,
        `• *Apoderado:* ${row.apoderado}`,
        `• *Curso:* ${row.cursoPostulado}`,
        `• *Tel:* ${row.telefono || 'No indicado'}`,
        row.correo ? `• *Email:* ${row.correo}` : '',
        row.notasAnteriores ? `• *${row.notasAnteriores}*` : '',
      ].filter(Boolean);

      const buttons: Array<Array<{ text: string; url: string }>> = [];
      if (waLink) buttons.push([{ text: '💬 Escribirle por WhatsApp', url: waLink }]);
      buttons.push([{ text: '📊 Abrir Planilla Seguimiento', url: TREKAN_SHEET_URL }]);

      const tgRes = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: tgChatId,
          text: lines.join('\n'),
          parse_mode: 'Markdown',
          reply_markup: { inline_keyboard: buttons },
        }),
      });
      telegramSent = tgRes.ok;
    } catch (err) {
      console.error('[AdmisionSync] Error enviando Telegram a Ivonne:', err);
    }
  }

  return { emailSent, telegramSent };
}
