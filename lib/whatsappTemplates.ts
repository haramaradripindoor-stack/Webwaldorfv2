import ADMISION_CONFIG from '@/config/admision';

export type CampaignSegment =
  | 'BIGRADO_2_3'
  | 'BIGRADO_4_5'
  | 'BIGRADO_6_7'
  | 'KINDER_JARDIN'
  | 'OTROS';

export type WhatsAppTemplateId =
  | 'auto_curso'
  | 'seguimiento_etapa'
  | 'recordatorio_visita'
  | 'libre';

export type LeadLike = {
  nombre_apoderado?: string | null;
  nombre_nino?: string | null;
  edad_nino?: string | null;
  curso_postula?: string | null;
  telefono_apoderado?: string | null;
  email_apoderado?: string | null;
  estado?: string | null;
};

export const SEGMENT_LABELS: Record<CampaignSegment, string> = {
  BIGRADO_2_3: 'Bigrado 2° y 3° Básico',
  BIGRADO_4_5: 'Bigrado 4° y 5° Básico',
  BIGRADO_6_7: 'Bigrado 6° y 7° Básico',
  KINDER_JARDIN: 'Jardín Infantil y Kínder',
  OTROS: 'General / Otros Niveles',
};

const yr = ADMISION_CONFIG.activeYear;

export const AUTO_SEGMENT_TEMPLATES: Record<CampaignSegment, string> = {
  BIGRADO_2_3: `Hola {nombre} 🌿 Soy Ivonne, del Colegio Waldorf Trekan (Puerto Varas).

Hace un tiempo nos compartieron su interés por 2° o 3° Básico y les escribo porque para el ciclo ${yr} estamos muy cerca de completar el quórum para confirmar nuestro *Bigrado 2° y 3° Básico*, en sala pequeña con límite de máximo 16 niños.

Nos encantaría recibirlos en una visita tranquila en nuestra casona (Las Azaleas 96, Parque Ivian 1) para recorrer el espacio y conversar sin apuros. ¿Les acomodaría coordinar un día de esta semana o la próxima?`,

  BIGRADO_4_5: `Hola {nombre} 🌿 Soy Ivonne, del Colegio Waldorf Trekan (Puerto Varas).

Hace un tiempo consultaron por 4° o 5° Básico y hoy queremos contarles que estamos consolidando el grupo de nuestro *Bigrado 4° y 5° Básico ${yr}*: una propuesta viva, con oficios y sin apuros, en sala pequeña con límite de máximo 16 niños.

Las puertas de nuestra casona (Las Azaleas 96, Parque Ivian 1) están abiertas para una visita pedagógica tranquila y conversar sobre las vacantes ${yr}. ¿Les gustaría que coordinemos un horario?`,

  BIGRADO_6_7: `Hola {nombre} 🌿 Soy Ivonne, del Colegio Waldorf Trekan (Puerto Varas).

En su momento nos manifestaron interés en una educación más humana para esta etapa y hoy estamos convocando familias para confirmar cupos en nuestro *Bigrado 6° y 7° Básico ${yr}*: lejos de la masividad y de la sobreexposición a pantallas, con límite de máximo 16 estudiantes.

Nos encantaría recibirlos en nuestra casona (Las Azaleas 96, Parque Ivian 1) para recorrer el espacio y conversar con calma. ¿Coordinamos una visita?`,

  KINDER_JARDIN: `Hola {nombre} 🌱 Soy Ivonne, del Colegio Waldorf Trekan (Puerto Varas).

Hace un tiempo consultaron por nuestro *Jardín Infantil y Kínder ${yr}* (3 a 5 años). Más allá de cualquier descripción, una sala de jardín se siente al entrar: juego libre, materiales nobles, ritmo y naturaleza, sin pantallas y con un límite estricto de máximo 16 niños.

Las puertas de nuestra casona (Las Azaleas 96, Parque Ivian 1) están abiertas para que vengan a conocer la sala en persona y conversar sobre vacantes ${yr}. ¿Les gustaría agendar una visita tranquila?`,

  OTROS: `Hola {nombre} 🌿 Soy Ivonne, del Colegio Waldorf Trekan (Puerto Varas).

Hace un tiempo se acercaron a conocernos y hoy les escribimos porque ya está abierto nuestro proceso de *Admisión ${yr}*, con grupos pequeños y un límite estricto de máximo 16 niños por curso.

Nos encantaría abrirles las puertas de nuestra casona (Las Azaleas 96, Parque Ivian 1) para conversar con calma y mostrarles el espacio. ¿Les acomodaría coordinar una visita?`,
};

export const WHATSAPP_TEMPLATES: Record<
  WhatsAppTemplateId,
  { id: WhatsAppTemplateId; label: string; description: string; body: string }
> = {
  auto_curso: {
    id: 'auto_curso',
    label: 'Automática por curso (5 segmentos)',
    description: 'Adapta el mensaje según el curso postulado (Bigrados 2°-3°, 4°-5°, 6°-7°, Jardín/Kínder u Otros).',
    body: '',
  },
  seguimiento_etapa: {
    id: 'seguimiento_etapa',
    label: 'Seguimiento Encuentro / Práctica Viva',
    description: 'Cercano y breve para familias que ya están avanzando en el proceso de admisión.',
    body: `Hola {nombre} 🌿 Soy Ivonne, del Colegio Waldorf Trekan (Puerto Varas).

Quería escribirles con calma para saber cómo han sentido el proceso junto a {nino} y si tienen alguna duda que podamos conversar.

Si desean coordinar el siguiente paso o agendar un espacio en la casona (Las Azaleas 96, Parque Ivian 1), cuéntenme qué día les acomoda mejor. ¡Un abrazo!`,
  },
  recordatorio_visita: {
    id: 'recordatorio_visita',
    label: 'Recordatorio de visita / encuentro',
    description: 'Invitación o confirmación cálida en la casona de Parque Ivian.',
    body: `Hola {nombre} 🌿 Soy Ivonne, del Colegio Waldorf Trekan.

Les escribo para recordarles y confirmar nuestro encuentro familiar en la casona (Las Azaleas 96, Parque Ivian 1, Puerto Varas) para conversar sobre {curso} ${yr}.

Si necesitan ajustar el horario, avísenme por aquí sin problema. ¡Los esperamos con calma!`,
  },
  libre: {
    id: 'libre',
    label: 'Mensaje libre',
    description: 'Redacta un texto personalizado usando {nombre}, {nino} o {curso}.',
    body: `Hola {nombre} 🌿 Soy Ivonne, del Colegio Waldorf Trekan (Puerto Varas).\n\n`,
  },
};

export function normalizeWhatsAppPhone(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed || /pendiente|vía whatsapp|via whatsapp/i.test(trimmed)) return null;

  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 8) return null;

  // Teléfono internacional distinto de Chile (+56) con al menos 10 dígitos
  if (hasPlus && !digits.startsWith('56') && digits.length >= 10) {
    return digits;
  }

  // Formato chileno canónico: 569 + 8 dígitos (11)
  if (digits.length === 11 && digits.startsWith('569')) {
    return digits;
  }

  // Formato chileno móvil sin código país: 9 + 8 dígitos (9)
  if (digits.length === 9 && digits.startsWith('9')) {
    return `56${digits}`;
  }

  // 8 dígitos sin el 9 inicial ni código país
  if (digits.length === 8) {
    return `569${digits}`;
  }

  // 56 + 8 dígitos (sin el 9)
  if (digits.length === 10 && digits.startsWith('56')) {
    return `569${digits.slice(-8)}`;
  }

  // Otros números largos (p.ej. ya vienen con código país sin +)
  if (digits.length >= 10) {
    return digits;
  }

  return null;
}

export function formatPhoneDisplay(phoneDigits: string): string {
  if (phoneDigits.length === 11 && phoneDigits.startsWith('569')) {
    return `+56 9 ${phoneDigits.slice(3, 7)} ${phoneDigits.slice(7)}`;
  }
  return `+${phoneDigits}`;
}

export function getFirstName(fullName?: string | null): string {
  if (!fullName) return '';
  const cleaned = String(fullName).trim();
  if (
    !cleaned ||
    /^(desconocido|sin nombre|nuevo apoderado|pendiente|unsubscribed)$/i.test(cleaned)
  ) {
    return '';
  }
  const first = cleaned.split(/\s+/)[0].replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ-]/g, '');
  if (!first || first.length < 2) return '';
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

export function cleanCursoLabel(curso?: string | null, edad?: string | null): string {
  if (!curso && !edad) return 'Consultas Generales';
  const c = (curso || '').toLowerCase();
  const e = (edad || '').trim();

  if (c.includes('kinde')) return `Kinder (${yr})`;
  if (c.includes('playgroup')) return `Playgroup (${yr})`;
  if (c.includes('jardin') || c.includes('jardín')) return `Jardín Infantil (${yr})`;
  if (c.includes('medio') || c.includes('14 años') || c.includes('13 años')) {
    return 'Ed. Media / Fuera de Rango';
  }
  if (
    c.includes('1ro') ||
    c.includes('1ero') ||
    c.includes('primero') ||
    c.includes('1 b') ||
    c.includes('1 básico') ||
    c.includes('1°')
  ) {
    return `1ro Básico (${yr})`;
  }
  if (
    c.includes('2do') ||
    c.includes('segundo') ||
    c.includes('2 b') ||
    c.includes('2 básico') ||
    c.includes('2°') ||
    /2[^a-z]*b/.test(c)
  ) {
    return `2do Básico (${yr})`;
  }
  if (
    c.includes('3ro') ||
    c.includes('tercero') ||
    c.includes('3 b') ||
    c.includes('3 básico') ||
    c.includes('3°') ||
    /3[^a-z]*b/.test(c)
  ) {
    return `3ro Básico (${yr})`;
  }
  if (
    c.includes('4to') ||
    c.includes('cuarto') ||
    c.includes('4 b') ||
    c.includes('4 básico') ||
    c.includes('4°')
  ) {
    return `4to Básico (${yr})`;
  }
  if (
    c.includes('5to') ||
    c.includes('quinto') ||
    c.includes('5 b') ||
    c.includes('5 básico') ||
    c.includes('5°')
  ) {
    return `5to Básico (${yr})`;
  }
  if (
    c.includes('6to') ||
    c.includes('sexto') ||
    c.includes('6 b') ||
    c.includes('6 básico') ||
    c.includes('6°')
  ) {
    return `6to Básico (${yr})`;
  }
  if (
    c.includes('7mo') ||
    c.includes('septimo') ||
    c.includes('séptimo') ||
    c.includes('7 b') ||
    c.includes('7°')
  ) {
    return `7mo Básico (${yr})`;
  }
  if (
    c.includes('8vo') ||
    c.includes('octavo') ||
    c.includes('8 b') ||
    c.includes('8°')
  ) {
    return `8vo Básico (${yr})`;
  }

  if (e === '6' || e === '6 años' || e === '7' || e === '7 años') return `2do Básico (${yr})`;
  if (e === '8' || e === '8 años') return `3ro Básico (${yr})`;
  if (e === '5' || e === '5 años') return `1ro Básico (${yr})`;
  if (e === '4' || e === '4 años') return `Kinder (${yr})`;

  if (curso) {
    const rawFirst = curso.split(' | ')[0].trim();
    if (rawFirst && rawFirst.length <= 35) return rawFirst;
  }
  return 'Consultas Generales';
}

export function classifySegment(
  curso?: string | null,
  edad?: string | null
): CampaignSegment {
  const norm = cleanCursoLabel(curso, edad);
  if (norm.includes('2do Básico') || norm.includes('3ro Básico')) return 'BIGRADO_2_3';
  if (
    norm.includes('4to Básico') ||
    norm.includes('5to Básico') ||
    norm.includes('4° Básico') ||
    norm.includes('5° Básico')
  ) {
    return 'BIGRADO_4_5';
  }
  if (
    norm.includes('6to Básico') ||
    norm.includes('7mo Básico') ||
    norm.includes('6° Básico') ||
    norm.includes('7° Básico')
  ) {
    return 'BIGRADO_6_7';
  }
  if (
    norm.includes('Kinder') ||
    norm.includes('Jardín') ||
    norm.includes('Playgroup')
  ) {
    return 'KINDER_JARDIN';
  }
  return 'OTROS';
}

export function getAutoWhatsAppTemplate(
  curso?: string | null,
  edad?: string | null
): string {
  const seg = classifySegment(curso, edad);
  return AUTO_SEGMENT_TEMPLATES[seg];
}

export function renderPersonalMessage(template: string, lead: LeadLike): string {
  const firstName = getFirstName(lead.nombre_apoderado);
  const rawNino = (lead.nombre_nino || '').trim();
  const nino =
    rawNino && !/^(no especificado|no indicado|por ingresar|pendiente)$/i.test(rawNino)
      ? rawNino.split(/\s+/)[0]
      : 'tu hijo/a';
  const curso = cleanCursoLabel(lead.curso_postula, lead.edad_nino).replace(` (${yr})`, '');

  let rendered = template
    .replace(/\{nombre\}/g, firstName)
    .replace(/\{nino\}/g, nino)
    .replace(/\{curso\}/g, curso)
    .replace(/\{yr\}/g, yr);

  // Limpiar doble espacio cuando no hay nombre (ej. "Hola  🌿" -> "Hola 🌿")
  rendered = rendered.replace(/Hola\s+([🌿🌱!,])/g, (_, punct) =>
    punct === ',' ? 'Hola' : `Hola ${punct}`
  );
  rendered = rendered.replace(/[ \t]{2,}/g, ' ');
  return rendered.trim();
}

export function buildWaUrl(phoneDigits: string, text: string): string {
  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(text)}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildEditorialEmailHtml(subject: string, bodyText: string): string {
  const baseUrl = 'https://www.colegiowaldorftrekan.cl';
  const safeSubject = escapeHtml(subject.trim() || `Admisión ${yr} · Colegio Waldorf Trekan`);
  const paragraphs = bodyText
    .trim()
    .split(/\n{2,}/)
    .map((block) => {
      const inner = escapeHtml(block.trim()).replace(/\n/g, '<br/>');
      return `<p style="margin:0 0 16px;font-family:Georgia,serif;font-size:15.5px;line-height:1.78;color:#1F2420;">${inner}</p>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${safeSubject}</title>
</head>
<body style="margin:0;padding:0;background-color:#EFEAE0;font-family:Georgia,serif;color:#1F2420;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#EFEAE0;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#FDFBF7;border:1px solid #E5DEC9;border-radius:6px;overflow:hidden;">
          <tr>
            <td style="background-color:#2C3E35;padding:32px 28px 26px;text-align:center;">
              <img src="${baseUrl}/assets/sello-trekan-circular-avatar.png" alt="Sello Colegio Waldorf Trekan" width="84" height="84" style="display:block;margin:0 auto 14px;border-radius:50%;border:0;" />
              <p style="margin:0 0 6px;font-family:Georgia,serif;font-size:11px;letter-spacing:2.2px;text-transform:uppercase;color:#D4A359;font-weight:bold;">Ciclo Escolar ${yr} · Puerto Varas</p>
              <h1 style="margin:0;font-family:Georgia,serif;font-size:23px;font-weight:normal;line-height:1.3;color:#F7F4EE;">${safeSubject}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 32px 18px;background-color:#FDFBF7;">
              ${paragraphs}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px 26px;background-color:#F5EFE4;border-top:1px solid #E5DEC9;text-align:center;">
              <p style="margin:0 0 12px;font-family:Georgia,serif;font-size:14px;line-height:1.7;color:#1F2420;">
                Con afecto y respeto por la infancia,<br/>
                <strong style="color:#1A3526;">Ivonne y el Equipo Pedagógico</strong><br/>
                <span style="font-style:italic;color:#5C665E;font-size:13px;">Colegio Waldorf Trekan · Educamos para la vida</span>
              </p>
              <p style="margin:0;font-family:Georgia,serif;font-size:12px;line-height:1.7;color:#5C665E;">
                Las Azaleas 96, Parque Ivian 1 · Puerto Varas, Chile<br/>
                <a href="${baseUrl}" style="color:#2C3E35;text-decoration:none;font-weight:bold;">colegiowaldorftrekan.cl</a> ·
                <a href="${baseUrl}/darse-de-baja" style="color:#5C665E;text-decoration:underline;">Darse de baja de esta lista</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
