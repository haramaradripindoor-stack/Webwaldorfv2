#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'reports', 'whatsapp');
const QUEUE_PATH = path.join(OUT_DIR, 'whatsapp_queue.json');
const SENT_LOG_PATH = path.join(OUT_DIR, 'whatsapp_sent_log.json');
const EXCEL_PATH = path.join(OUT_DIR, 'whatsapp_campana_trekan.xlsx');
const PYTHON_BIN = path.join(process.env.HOME || '', '.agents-env', 'bin', 'python3');
const BAILEYS_URL = process.env.BAILEYS_API_URL || 'http://localhost:3001';

// 1. Cargar .env.local sin imprimir secretos
function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) throw new Error(`No existe ${filePath}`);
  const env = {};
  for (const line of fs.readFileSync(filePath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
    const idx = trimmed.indexOf('=');
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    env[key] = val;
  }
  return env;
}

// 2. Leer año activo dinámicamente desde config/admision.ts (cero hardcoding)
function resolveActiveYear() {
  const cfgPath = path.join(ROOT, 'config', 'admision.ts');
  if (fs.existsSync(cfgPath)) {
    const src = fs.readFileSync(cfgPath, 'utf8');
    const match = src.match(/const\s+MANUAL_ACTIVE_YEAR\s*=\s*(\d{4})/);
    if (match) return match[1];
  }
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  return String(m >= 8 ? y + 1 : y);
}

const ACTIVE_YEAR = resolveActiveYear();

const SEGMENT_LABELS = {
  BIGRADO_2_3: 'Bigrado 2° y 3° Básico',
  BIGRADO_4_5: 'Bigrado 4° y 5° Básico',
  BIGRADO_6_7: 'Bigrado 6° y 7° Básico',
  KINDER_JARDIN: 'Jardín Infantil y Kínder',
  OTROS: 'General / Otros Niveles',
};

const SEGMENT_ORDER = ['BIGRADO_2_3', 'BIGRADO_4_5', 'BIGRADO_6_7', 'KINDER_JARDIN', 'OTROS'];

const TEMPLATES = {
  BIGRADO_2_3: `Hola {nombre} 🌿 Soy Ivonne, del Colegio Waldorf Trekan (Puerto Varas).

Hace un tiempo nos compartieron su interés por 2° o 3° Básico y les escribo porque para el ciclo ${ACTIVE_YEAR} estamos muy cerca de completar el quórum para confirmar nuestro *Bigrado 2° y 3° Básico*, en sala pequeña con límite de máximo 16 niños.

Nos encantaría recibirlos en una visita tranquila en nuestra casona (Las Azaleas 96, Parque Ivian 1) para recorrer el espacio y conversar sin apuros. ¿Les acomodaría coordinar un día de esta semana o la próxima?`,

  BIGRADO_4_5: `Hola {nombre} 🌿 Soy Ivonne, del Colegio Waldorf Trekan (Puerto Varas).

Hace un tiempo consultaron por 4° o 5° Básico y hoy queremos contarles que estamos consolidando el grupo de nuestro *Bigrado 4° y 5° Básico ${ACTIVE_YEAR}*: una propuesta viva, con oficios y sin apuros, en sala pequeña con límite de máximo 16 niños.

Las puertas de nuestra casona (Las Azaleas 96, Parque Ivian 1) están abiertas para una visita pedagógica tranquila y conversar sobre las vacantes ${ACTIVE_YEAR}. ¿Les gustaría que coordinemos un horario?`,

  BIGRADO_6_7: `Hola {nombre} 🌿 Soy Ivonne, del Colegio Waldorf Trekan (Puerto Varas).

En su momento nos manifestaron interés en una educación más humana para esta etapa y hoy estamos convocando familias para confirmar cupos en nuestro *Bigrado 6° y 7° Básico ${ACTIVE_YEAR}*: lejos de la masividad y de la sobreexposición a pantallas, con límite de máximo 16 estudiantes.

Nos encantaría recibirlos en nuestra casona (Las Azaleas 96, Parque Ivian 1) para recorrer el espacio y conversar con calma. ¿Coordinamos una visita?`,

  KINDER_JARDIN: `Hola {nombre} 🌱 Soy Ivonne, del Colegio Waldorf Trekan (Puerto Varas).

Hace un tiempo consultaron por nuestro *Jardín Infantil y Kínder ${ACTIVE_YEAR}* (3 a 5 años). Más allá de cualquier descripción, una sala de jardín se siente al entrar: juego libre, materiales nobles, ritmo y naturaleza, sin pantallas y con un límite estricto de máximo 16 niños.

Las puertas de nuestra casona (Las Azaleas 96, Parque Ivian 1) están abiertas para que vengan a conocer la sala en persona y conversar sobre vacantes ${ACTIVE_YEAR}. ¿Les gustaría agendar una visita tranquila?`,

  OTROS: `Hola {nombre} 🌿 Soy Ivonne, del Colegio Waldorf Trekan (Puerto Varas).

Hace un tiempo se acercaron a conocernos y hoy les escribimos porque ya está abierto nuestro proceso de *Admisión ${ACTIVE_YEAR}*, con grupos pequeños y un límite estricto de máximo 16 niños por curso.

Nos encantaría abrirles las puertas de nuestra casona (Las Azaleas 96, Parque Ivian 1) para conversar con calma y mostrarles el espacio. ¿Les acomodaría coordinar una visita?`,
};

function normalizePhone(raw) {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed || /pendiente|vía whatsapp|via whatsapp/i.test(trimmed)) return null;
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 8) return null;
  if (hasPlus && !digits.startsWith('56') && digits.length >= 10) return digits;
  if (digits.length === 11 && digits.startsWith('569')) return digits;
  if (digits.length === 9 && digits.startsWith('9')) return `56${digits}`;
  if (digits.length === 8) return `569${digits}`;
  if (digits.length === 10 && digits.startsWith('56')) return `569${digits.slice(-8)}`;
  if (digits.length >= 10) return digits;
  return null;
}

function formatPhoneDisplay(phoneDigits) {
  if (phoneDigits.length === 11 && phoneDigits.startsWith('569')) {
    return `+56 9 ${phoneDigits.slice(3, 7)} ${phoneDigits.slice(7)}`;
  }
  return `+${phoneDigits}`;
}

function getFirstName(fullName) {
  if (!fullName) return '';
  const cleaned = String(fullName).trim();
  if (!cleaned || /^(desconocido|sin nombre|nuevo apoderado|pendiente|unsubscribed)$/i.test(cleaned)) {
    return '';
  }
  const first = cleaned.split(/\s+/)[0].replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ-]/g, '');
  if (!first || first.length < 2) return '';
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

function cleanCurso(curso, edad) {
  if (!curso && !edad) return 'Consultas Generales';
  const c = (curso || '').toLowerCase();
  const e = (edad || '').trim();
  if (c.includes('kinde')) return `Kinder (${ACTIVE_YEAR})`;
  if (c.includes('playgroup')) return `Playgroup (${ACTIVE_YEAR})`;
  if (c.includes('jardin') || c.includes('jardín')) return `Jardín Infantil (${ACTIVE_YEAR})`;
  if (c.includes('medio') || c.includes('14 años') || c.includes('13 años')) return 'Ed. Media / Fuera de Rango';
  if (c.includes('1ro') || c.includes('1ero') || c.includes('primero') || c.includes('1 b') || c.includes('1 básico') || c.includes('1°')) return `1ro Básico (${ACTIVE_YEAR})`;
  if (c.includes('2do') || c.includes('segundo') || c.includes('2 b') || c.includes('2 básico') || c.includes('2°') || /2[^a-z]*b/.test(c)) return `2do Básico (${ACTIVE_YEAR})`;
  if (c.includes('3ro') || c.includes('tercero') || c.includes('3 b') || c.includes('3 básico') || c.includes('3°') || /3[^a-z]*b/.test(c)) return `3ro Básico (${ACTIVE_YEAR})`;
  if (c.includes('4to') || c.includes('cuarto') || c.includes('4 b') || c.includes('4 básico') || c.includes('4°')) return `4to Básico (${ACTIVE_YEAR})`;
  if (c.includes('5to') || c.includes('quinto') || c.includes('5 b') || c.includes('5 básico') || c.includes('5°')) return `5to Básico (${ACTIVE_YEAR})`;
  if (c.includes('6to') || c.includes('sexto') || c.includes('6 b') || c.includes('6 básico') || c.includes('6°')) return `6to Básico (${ACTIVE_YEAR})`;
  if (c.includes('7mo') || c.includes('septimo') || c.includes('séptimo') || c.includes('7 b') || c.includes('7°')) return `7mo Básico (${ACTIVE_YEAR})`;
  if (c.includes('8vo') || c.includes('octavo') || c.includes('8 b') || c.includes('8°')) return `8vo Básico (${ACTIVE_YEAR})`;
  if (e === '6' || e === '6 años' || e === '7' || e === '7 años') return `2do Básico (${ACTIVE_YEAR})`;
  if (e === '8' || e === '8 años') return `3ro Básico (${ACTIVE_YEAR})`;
  if (e === '5' || e === '5 años') return `1ro Básico (${ACTIVE_YEAR})`;
  if (e === '4' || e === '4 años') return `Kinder (${ACTIVE_YEAR})`;
  if (curso) {
    const rawFirst = curso.split(' | ')[0].trim();
    if (rawFirst && rawFirst.length <= 35) return rawFirst;
  }
  return 'Consultas Generales';
}

function classifySegment(cursoNorm) {
  if (cursoNorm.includes('2do Básico') || cursoNorm.includes('3ro Básico')) return 'BIGRADO_2_3';
  if (cursoNorm.includes('4to Básico') || cursoNorm.includes('5to Básico') || cursoNorm.includes('4° Básico') || cursoNorm.includes('5° Básico')) return 'BIGRADO_4_5';
  if (cursoNorm.includes('6to Básico') || cursoNorm.includes('7mo Básico') || cursoNorm.includes('6° Básico') || cursoNorm.includes('7° Básico')) return 'BIGRADO_6_7';
  if (cursoNorm.includes('Kinder') || cursoNorm.includes('Jardín') || cursoNorm.includes('Playgroup')) return 'KINDER_JARDIN';
  return 'OTROS';
}

function renderMessage(segment, nombreApoderado) {
  const firstName = getFirstName(nombreApoderado);
  let text = TEMPLATES[segment].replace(/\{nombre\}/g, firstName);
  text = text.replace(/Hola\s+([🌿🌱!,])/g, (_, p) => (p === ',' ? 'Hola' : `Hola ${p}`));
  text = text.replace(/[ \t]{2,}/g, ' ');
  return text.trim();
}

function parseArgs(argv) {
  const args = {
    dryRun: false,
    exportXlsx: false,
    send: false,
    testPhone: null,
    segment: null,
    limit: null,
    minDelay: 25,
    maxDelay: 45,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') args.dryRun = true;
    else if (a === '--export-xlsx') args.exportXlsx = true;
    else if (a === '--send') args.send = true;
    else if (a === '--test-phone') args.testPhone = argv[++i];
    else if (a === '--segment') args.segment = argv[++i];
    else if (a === '--limit') args.limit = Number(argv[++i]);
    else if (a === '--min-delay') args.minDelay = Number(argv[++i]);
    else if (a === '--max-delay') args.maxDelay = Number(argv[++i]);
  }
  if (!args.send && !args.testPhone) args.dryRun = true;
  return args;
}

async function getBaileysStatus() {
  try {
    const res = await fetch(`${BAILEYS_URL}/api/status`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return 'unreachable';
    const data = await res.json();
    return data.status || 'unknown';
  } catch {
    return 'offline';
  }
}

function loadSentLog() {
  if (!fs.existsSync(SENT_LOG_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(SENT_LOG_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function saveSentLog(log) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(SENT_LOG_PATH, JSON.stringify(log, null, 2), 'utf8');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function buildQueue(supabase) {
  const [{ data: admLeads, error: e1 }, { data: chatLeads, error: e2 }] = await Promise.all([
    supabase
      .from('leads_admision')
      .select('email_apoderado, nombre_apoderado, telefono_apoderado, origen, created_at, curso_postula, edad_nino, nombre_nino, estado'),
    supabase
      .from('chat_leads')
      .select('apoderado_email, apoderado_name, created_at'),
  ]);
  if (e1) throw e1;
  if (e2) console.error('Aviso chat_leads:', e2.message);

  const blacklisted = new Set();
  for (const c of chatLeads || []) {
    if (c.apoderado_name === 'UNSUBSCRIBED' && c.apoderado_email) {
      blacklisted.add(c.apoderado_email.trim().toLowerCase());
    }
  }

  const seenEmails = new Set();
  const seenPhones = new Set();
  const directoryAll = [];
  const phoneOnly = [];

  for (const lead of admLeads || []) {
    const estado = lead.estado || 'nuevo';
    if (estado === 'matriculado' || estado === 'no_corresponde') continue;
    const em = (lead.email_apoderado || '').trim().toLowerCase();
    const hasEmail = Boolean(em && em.includes('@') && em !== 'pendiente');
    if (hasEmail && blacklisted.has(em)) continue;

    const cursoNorm = cleanCurso(lead.curso_postula, lead.edad_nino);
    const segment = classifySegment(cursoNorm);
    const normPhone = normalizePhone(lead.telefono_apoderado);

    if (hasEmail) {
      if (seenEmails.has(em)) continue;
      seenEmails.add(em);
      directoryAll.push({
        email: em,
        nombre: lead.nombre_apoderado || 'Desconocido',
        nino: lead.nombre_nino || '',
        edad: lead.edad_nino || '',
        curso: cursoNorm,
        segment,
        segmentLabel: SEGMENT_LABELS[segment],
        estado,
        origen: lead.origen || 'registro web',
        origenLista: 'Directorio (Email + Tel)',
        fecha: lead.created_at || '',
        phone: normPhone,
        phoneDisplay: normPhone ? formatPhoneDisplay(normPhone) : '',
      });
    } else if (normPhone) {
      phoneOnly.push({
        email: '',
        nombre: lead.nombre_apoderado || 'Desconocido',
        nino: lead.nombre_nino || '',
        edad: lead.edad_nino || '',
        curso: cursoNorm,
        segment,
        segmentLabel: SEGMENT_LABELS[segment],
        estado,
        origen: lead.origen || 'registro web',
        origenLista: 'Solo teléfono (sin email)',
        fecha: lead.created_at || '',
        phone: normPhone,
        phoneDisplay: formatPhoneDisplay(normPhone),
      });
    }
  }

  for (const c of chatLeads || []) {
    const em = (c.apoderado_email || '').trim().toLowerCase();
    if (!em || seenEmails.has(em) || blacklisted.has(em) || c.apoderado_name === 'UNSUBSCRIBED') continue;
    seenEmails.add(em);
    directoryAll.push({
      email: em,
      nombre: c.apoderado_name || 'Desconocido',
      nino: '',
      edad: '',
      curso: 'Consultas Generales',
      segment: 'OTROS',
      segmentLabel: SEGMENT_LABELS.OTROS,
      estado: 'nuevo',
      origen: 'chatbot',
      origenLista: 'Directorio (Chatbot)',
      fecha: c.created_at || '',
      phone: null,
      phoneDisplay: '',
    });
  }

  const sendable = [];
  const withoutPhone = [];
  let duplicatePhonesSkipped = 0;

  // Ordenar por segmento y fecha descendente
  const sortFn = (a, b) => {
    const sa = SEGMENT_ORDER.indexOf(a.segment);
    const sb = SEGMENT_ORDER.indexOf(b.segment);
    if (sa !== sb) return sa - sb;
    return new Date(b.fecha || 0).getTime() - new Date(a.fecha || 0).getTime();
  };

  for (const row of directoryAll) {
    if (!row.phone) {
      withoutPhone.push(row);
      continue;
    }
    if (seenPhones.has(row.phone)) {
      duplicatePhonesSkipped++;
      continue;
    }
    seenPhones.add(row.phone);
    const message = renderMessage(row.segment, row.nombre);
    sendable.push({
      ...row,
      message,
      waUrl: `https://wa.me/${row.phone}?text=${encodeURIComponent(message)}`,
    });
  }

  // Agregar los leads solo-teléfono (si no están ya por teléfono)
  for (const row of phoneOnly) {
    if (!row.phone || seenPhones.has(row.phone)) {
      duplicatePhonesSkipped++;
      continue;
    }
    seenPhones.add(row.phone);
    const message = renderMessage(row.segment, row.nombre);
    sendable.push({
      ...row,
      message,
      waUrl: `https://wa.me/${row.phone}?text=${encodeURIComponent(message)}`,
    });
  }

  sendable.sort(sortFn);
  withoutPhone.sort(sortFn);

  const summary = {};
  for (const seg of SEGMENT_ORDER) {
    const dirRows = directoryAll.filter((r) => r.segment === seg);
    const sendRows = sendable.filter((r) => r.segment === seg);
    const noPhoneRows = withoutPhone.filter((r) => r.segment === seg);
    summary[seg] = {
      label: SEGMENT_LABELS[seg],
      directorio: dirRows.length,
      enviables_wa: sendRows.length,
      solo_email: noPhoneRows.length,
    };
  }

  return {
    activeYear: ACTIVE_YEAR,
    generatedAt: new Date().toISOString(),
    totals: {
      directorio: directoryAll.length,
      enviables_wa: sendable.length,
      solo_telefono_agregados: sendable.filter((r) => r.origenLista.startsWith('Solo teléfono')).length,
      sin_telefono: withoutPhone.length,
      duplicados_tel_omitidos: duplicatePhonesSkipped,
    },
    summary,
    templates: TEMPLATES,
    sendable,
    withoutPhone,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const env = loadEnv(path.join(ROOT, '.env.local'));
  const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

  // Modo prueba de 1 solo mensaje
  if (args.testPhone) {
    const seg = args.segment && TEMPLATES[args.segment] ? args.segment : 'BIGRADO_2_3';
    const norm = normalizePhone(args.testPhone);
    if (!norm) throw new Error('Teléfono de prueba inválido.');
    const status = await getBaileysStatus();
    if (status !== 'connected') {
      throw new Error(`Motor WhatsApp no conectado (estado: ${status}). Abre http://localhost:3001/qr primero.`);
    }
    const msg = renderMessage(seg, '');
    const res = await fetch(`${BAILEYS_URL}/api/send-message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: norm, message: msg }),
    });
    if (!res.ok) throw new Error(`Fallo envío de prueba: HTTP ${res.status}`);
    console.log(`[TEST OK] Segmento=${seg} destino=***${norm.slice(-4)} año=${ACTIVE_YEAR}`);
    return;
  }

  const queue = await buildQueue(supabase);
  const baileysStatus = await getBaileysStatus();

  // Guardar JSON + exportar Excel si se solicitó
  if (args.exportXlsx) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    fs.writeFileSync(QUEUE_PATH, JSON.stringify(queue, null, 2), 'utf8');
    const pyScript = path.join(ROOT, 'scripts', 'build_wa_excel.py');
    execFileSync(PYTHON_BIN, [pyScript, QUEUE_PATH, EXCEL_PATH], { stdio: 'inherit' });
    console.log(`[XLSX OK] ${EXCEL_PATH}`);
  }

  // Reporte agregado (Cero PII)
  console.log(`=== Campaña WhatsApp Trekan · Ciclo ${ACTIVE_YEAR} ===`);
  console.log(`Motor Baileys (${BAILEYS_URL}): ${baileysStatus}`);
  console.log('Totales:', JSON.stringify(queue.totals));
  console.log('Por segmento:');
  for (const seg of SEGMENT_ORDER) {
    const s = queue.summary[seg];
    console.log(`  - ${seg} (${s.label}): directorio=${s.directorio} | enviables_wa=${s.enviables_wa} | solo_email=${s.solo_email}`);
  }

  if (args.dryRun) {
    console.log('\nVistas previas anónimas (Cero PII):');
    for (const seg of SEGMENT_ORDER) {
      console.log(`\n--- [${seg}] ---`);
      console.log(TEMPLATES[seg].replace(/\{nombre\}/g, '[Nombre]'));
    }
    return;
  }

  // Modo --send real
  if (baileysStatus !== 'connected') {
    throw new Error(`Motor WhatsApp no conectado (estado: ${baileysStatus}). Escanea primero en http://localhost:3001/qr`);
  }

  const sentLog = loadSentLog();
  let targets = queue.sendable;
  if (args.segment) {
    targets = targets.filter((r) => r.segment === args.segment);
  }
  targets = targets.filter((r) => !sentLog[`${r.phone}:${ACTIVE_YEAR}`]);
  if (args.limit && args.limit > 0) {
    targets = targets.slice(0, args.limit);
  }

  if (targets.length === 0) {
    console.log('No hay destinatarios pendientes por enviar con esos filtros.');
    return;
  }

  console.log(`\nIniciando envío controlado de ${targets.length} mensajes (pausa ${args.minDelay}-${args.maxDelay}s)...`);
  let sentCount = 0;
  let failCount = 0;

  for (let i = 0; i < targets.length; i++) {
    const st = await getBaileysStatus();
    if (st !== 'connected') {
      console.error(`[DETENIDO] Se perdió conexión con Baileys (estado: ${st}). Checkpoint guardado.`);
      break;
    }

    const item = targets[i];
    const masked = `***${item.phone.slice(-4)}`;
    try {
      const res = await fetch(`${BAILEYS_URL}/api/send-message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: item.phone, message: item.message }),
      });
      if (res.ok) {
        sentCount++;
        sentLog[`${item.phone}:${ACTIVE_YEAR}`] = {
          segment: item.segment,
          sentAt: new Date().toISOString(),
          maskedPhone: masked,
        };
        saveSentLog(sentLog);
        process.stdout.write(`[${i + 1}/${targets.length}] ${item.segment} ${masked} -> OK`);
      } else {
        failCount++;
        process.stdout.write(`[${i + 1}/${targets.length}] ${item.segment} ${masked} -> ERROR HTTP ${res.status}`);
      }
    } catch (err) {
      failCount++;
      process.stdout.write(`[${i + 1}/${targets.length}] ${item.segment} ${masked} -> ERROR ${err?.message || err}`);
    }

    if (i < targets.length - 1) {
      const isRest = (i + 1) % 15 === 0;
      const delaySec = isRest
        ? 90 + Math.floor(Math.random() * 31)
        : args.minDelay + Math.floor(Math.random() * (args.maxDelay - args.minDelay + 1));
      console.log(` | próxima pausa ${delaySec}s${isRest ? ' (descanso lote 15)' : ''}`);
      await sleep(delaySec * 1000);
    } else {
      console.log(' | último enviado');
    }
  }

  console.log(`\nResumen envío: OK=${sentCount} | ERROR=${failCount} | Log=${SENT_LOG_PATH}`);
}

main().catch((err) => {
  console.error('Error:', err?.message || err);
  process.exit(1);
});
