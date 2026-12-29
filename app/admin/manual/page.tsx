import Link from 'next/link';
import {
  BookOpen,
  ShieldAlert,
  CheckCircle2,
  ArrowRight,
  Download,
  FileText,
  Smartphone,
  ExternalLink,
  Chrome,
  ShieldCheck,
} from 'lucide-react';
import ADMISION_CONFIG from '@/config/admision';

const MODULES = [
  { href: '/admin/cms', title: 'Core 1 · CMS Hub & Portada', desc: 'Edita secciones del home con flujo Borrador → Vista Previa → Publicación ISR (<1s) y rollback en 1 clic.' },
  { href: '/admin/noticias', title: 'Core 2 · Diario / Editorial AEO', desc: 'Publica artículos con `published_at` vs `last_reviewed_at`, alerta >90 días, madurez AEO L1–L5 y preview JSON-LD.' },
  { href: '/admin/media', title: 'Core 3 · Biblioteca Multimedia', desc: 'Audita imágenes `webp`/`avif` vs `jpg`/`png`, revisa pesos, copia URL y texto `alt` sugerido.' },
  { href: '/admin/admisiones', title: 'Core 4 · Admisiones CRM', desc: 'Embudo de apoderados con atribución `ai_referrer` y `utm_*`, tablero Kanban, Matriz Excel, envío WhatsApp/Correo y exportación `.xlsx`.' },
  { href: '/admin/analitica', title: 'Core 5 + Mkt 3 · Analítica, Bots & UX', desc: 'Semáforo Zero-Leak, LLM Bot Insights, UX sin session replay (Scroll/Viewport/CTAs), `ai_referrer` y constructor UTM.' },
  { href: '/admin/campanas', title: 'Mkt 1 · Email & Campañas', desc: 'Diseña boletines con Unlayer y gestiona segmentos de apoderados.' },
  { href: '/admin/whatsapp', title: 'Mkt 2 · Motor WhatsApp', desc: 'Estado de conexión local, vinculación QR Zero-Leak y descarga del kit instalador para Mac y Windows.' },
];

const INSTALL_STEPS = [
  {
    num: '1',
    title: 'Instala Node.js LTS (solo la primera vez)',
    body: (
      <>
        Descarga e instala la versión <strong>LTS</strong> desde{' '}
        <a
          href="https://nodejs.org"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-[var(--color-waldorf-moss)] underline underline-offset-2"
        >
          nodejs.org <ExternalLink className="h-3 w-3" />
        </a>
        . Si no sabes si ya lo tienes, abre el iniciador del paso 2: él mismo te avisará si falta.
      </>
    ),
  },
  {
    num: '2',
    title: 'Descomprime el kit y abre el iniciador',
    body: (
      <>
        Extrae <code>motor-whatsapp-trekan.zip</code> en una carpeta fija (ej. Documentos). En{' '}
        <strong>Mac</strong> abre <code>Iniciar-WhatsApp-Trekan.command</code> (si macOS pide
        permiso: clic derecho → <em>Abrir</em> → <em>Abrir</em>). En <strong>Windows</strong> abre{' '}
        <code>Iniciar-WhatsApp-Trekan.bat</code> (si aparece aviso: <em>Más información</em> →{' '}
        <em>Ejecutar de todas formas</em>). Mantén la ventana abierta mientras envíes mensajes.
      </>
    ),
  },
  {
    num: '3',
    title: 'Escanea el QR con el WhatsApp de Admisión',
    body: (
      <>
        Se abrirá automáticamente <code>http://localhost:3001/qr</code>. En el celular del colegio ve
        a <em>WhatsApp → Dispositivos vinculados → Vincular un dispositivo</em> y escanea el código.
        Espera el mensaje <strong>«WhatsApp conectado y listo»</strong>.
      </>
    ),
  },
  {
    num: '4',
    title: 'Filtra y envía desde Admisiones CRM',
    body: (
      <>
        Abre{' '}
        <Link
          href="/admin/admisiones"
          className="font-semibold text-[var(--color-waldorf-moss)] underline underline-offset-2"
        >
          /admin/admisiones
        </Link>{' '}
        en Google Chrome o Microsoft Edge, filtra por curso o etapa (o marca filas), pulsa{' '}
        <strong>Comunicar</strong> y elige la pestaña <strong>WhatsApp</strong> o{' '}
        <strong>Correo</strong>.
      </>
    ),
  },
];

export default function AdminManualPage() {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif text-3xl font-bold text-[var(--color-waldorf-moss)]">
          Guía de Operación — Panel Trekan
        </h2>
        <p className="mt-1 text-sm text-[var(--color-waldorf-text-light)]">
          Manual interno y descargas para la gestión del proceso Admisión {ADMISION_CONFIG.activeYear} en Puerto Varas.
        </p>
      </div>

      {/* Sección destacada: Motor WhatsApp y Correo desde CRM */}
      <section
        id="motor-whatsapp"
        className="scroll-mt-6 rounded-2xl border border-[var(--color-waldorf-moss)]/25 bg-[var(--color-waldorf-paper)] p-6 shadow-sm space-y-6"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-[var(--color-waldorf-moss)]">
              <Smartphone className="h-5 w-5 shrink-0" />
              <h3 className="font-serif text-2xl font-bold">
                Instalación y Uso: Motor WhatsApp y Correo desde CRM
              </h3>
            </div>
            <p className="text-sm text-[var(--color-waldorf-text)]">
              Descarga el instalador para Mac y Windows si deseas enviar campañas automáticas de
              WhatsApp desde el propio número del colegio sin depender de otro computador. Si solo
              necesitas envíos 1-a-1, Excel o correos BCC, puedes usar <strong>Comunicar</strong>{' '}
              sin instalar nada.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <a
              href="/api/admin/whatsapp-kit"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-waldorf-moss)] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-opacity hover:opacity-90"
            >
              <Download className="h-4 w-4" />
              Descargar Kit Instalador (Mac y Windows · .zip)
            </a>
            <a
              href="/api/admin/whatsapp-kit?format=guide"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-waldorf-moss)]/30 bg-white px-4 py-2.5 text-xs font-bold text-[var(--color-waldorf-moss)] transition-colors hover:bg-[var(--color-waldorf-cream)]"
            >
              <FileText className="h-4 w-4" />
              Descargar Guía Imprimible (HTML / PDF)
            </a>
          </div>
        </div>

        {/* 4 pasos de instalación */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {INSTALL_STEPS.map((step) => (
            <div
              key={step.num}
              className="flex gap-3 rounded-xl border border-[var(--color-waldorf-sage)]/25 bg-white p-4"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-waldorf-moss)] text-xs font-bold text-white">
                {step.num}
              </div>
              <div className="space-y-1 text-sm">
                <h4 className="font-bold text-[var(--color-waldorf-moss)]">{step.title}</h4>
                <p className="text-xs leading-relaxed text-[var(--color-waldorf-text)]">
                  {step.body}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Comparativa de modalidades */}
        <div className="overflow-hidden rounded-xl border border-[var(--color-waldorf-sage)]/25 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--color-waldorf-cream)]/60 text-[var(--color-waldorf-moss)]">
                <tr>
                  <th className="px-4 py-2.5 font-bold">Modalidad desde /admin/admisiones</th>
                  <th className="px-4 py-2.5 font-bold">Instalación</th>
                  <th className="px-4 py-2.5 font-bold">Uso ideal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-waldorf-sage)]/15 text-[var(--color-waldorf-text)]">
                <tr>
                  <td className="px-4 py-2.5 font-semibold">WhatsApp 1-a-1 (Abrir WA)</td>
                  <td className="px-4 py-2.5 text-emerald-700 font-semibold">No requiere</td>
                  <td className="px-4 py-2.5">Mensajes personalizados rápidos por familia con marca de enviado.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold">Descarga Excel (.xlsx)</td>
                  <td className="px-4 py-2.5 text-emerald-700 font-semibold">No requiere</td>
                  <td className="px-4 py-2.5">Respaldo y enlaces nativos <code>wa.me</code> listos para compartir al equipo.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold">Correo masivo (BCC)</td>
                  <td className="px-4 py-2.5 text-emerald-700 font-semibold">No requiere</td>
                  <td className="px-4 py-2.5">Comunicados editoriales en copia oculta cuidando la privacidad entre familias.</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 font-semibold">WhatsApp automático anti-ban</td>
                  <td className="px-4 py-2.5 text-amber-800 font-semibold">Kit local (.zip)</td>
                  <td className="px-4 py-2.5">Listas largas con pausa aleatoria 25–45 s y descanso 90–120 s cada 15 envíos.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Navegador + Resguardos + Enlaces rápidos */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
            <Chrome className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p className="leading-relaxed">
              <strong>Navegador recomendado:</strong> usa <strong>Google Chrome</strong> o{' '}
              <strong>Microsoft Edge</strong>. Safari puede bloquear la conexión entre{' '}
              <code>https://colegiowaldorftrekan.cl</code> y el motor local{' '}
              <code>localhost:3001</code>.
            </p>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <p className="leading-relaxed">
              <strong>Anti-ban y Zero-Leak:</strong> cero bots de respuesta automática, grupos y
              estados ignorados, QR generado 100% en tu equipo y sesión guardada solo en la carpeta
              local <code>auth_info_baileys</code>.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-1 text-xs font-bold">
          <Link
            href="/admin/whatsapp"
            className="inline-flex items-center gap-1.5 text-[var(--color-waldorf-moss)] hover:underline"
          >
            Abrir Monitor de Conexión (Motor WhatsApp) <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <span className="text-[var(--color-waldorf-sage)]">·</span>
          <Link
            href="/admin/admisiones"
            className="inline-flex items-center gap-1.5 text-[var(--color-waldorf-terracotta)] hover:underline"
          >
            Ir a Admisiones CRM <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {MODULES.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="group rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-white p-5 shadow-sm transition-colors hover:border-[var(--color-waldorf-moss)]"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-serif text-lg font-bold text-[var(--color-waldorf-moss)]">
                {m.title}
              </h3>
              <ArrowRight className="mt-1 h-4 w-4 text-[var(--color-waldorf-sage)] transition-transform group-hover:translate-x-1" />
            </div>
            <p className="mt-1.5 text-sm text-[var(--color-waldorf-text-light)]">{m.desc}</p>
          </Link>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[var(--color-waldorf-sage)]/25 bg-[var(--color-waldorf-paper)] p-6">
          <div className="mb-3 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[var(--color-waldorf-moss)]" />
            <h3 className="font-serif text-lg font-bold text-[var(--color-waldorf-moss)]">
              Regla Editorial (Universal vs Local)
            </h3>
          </div>
          <ul className="space-y-2 text-sm text-[var(--color-waldorf-text)]">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-waldorf-sage)]" />
              Al explicar pedagogía, neurociencia o historia antroposófica usa{' '}
              <strong>«una Escuela Waldorf»</strong> / <strong>«las Escuelas Waldorf»</strong>.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-waldorf-sage)]" />
              Reserva <strong>«Colegio Waldorf Trekan»</strong> para hechos locales, admisión, equipo y territorio en Puerto Varas.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-waldorf-sage)]" />
              Nunca copies `published_at` como fecha de revisión: usa el botón{' '}
              <strong>«Revisado hoy»</strong> en Noticias solo tras verificar el contenido.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[#A84126]/25 bg-white p-6">
          <div className="mb-3 flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#A84126]" />
            <h3 className="font-serif text-lg font-bold text-[#A84126]">
              Checklist Blast-Radius &amp; Límites Zero-Leak
            </h3>
          </div>
          <ul className="space-y-2 text-sm text-[var(--color-waldorf-text)]">
            <li>• Jamás pegar tokens, contraseñas ni `SERVICE_ROLE_KEY` en textos, noticias o correos.</li>
            <li>• No enviar datos personales de menores/apoderados a GA4 ni `dataLayer`.</li>
            <li>• No usar imágenes generadas por IA para verificaciones oficiales (Meta / Google Business).</li>
            <li>• Las pujas de Meta Ads / Google Ads se gestionan fuera de `/admin` (panel solo lectura).</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
