import Link from 'next/link';
import { BookOpen, ShieldAlert, CheckCircle2, ArrowRight } from 'lucide-react';

const MODULES = [
  { href: '/admin/cms', title: 'Core 1 · CMS Hub & Portada', desc: 'Edita secciones del home con flujo Borrador → Vista Previa → Publicación ISR (<1s) y rollback en 1 clic.' },
  { href: '/admin/noticias', title: 'Core 2 · Diario / Editorial AEO', desc: 'Publica artículos con `published_at` vs `last_reviewed_at`, alerta >90 días, madurez AEO L1–L5 y preview JSON-LD.' },
  { href: '/admin/media', title: 'Core 3 · Biblioteca Multimedia', desc: 'Audita imágenes `webp`/`avif` vs `jpg`/`png`, revisa pesos, copia URL y texto `alt` sugerido.' },
  { href: '/admin/admisiones', title: 'Core 4 · Admisiones CRM', desc: 'Embudo de apoderados con atribución `ai_referrer` y `utm_*`, tablero Kanban, Matriz Excel y exportación `.xlsx`.' },
  { href: '/admin/analitica', title: 'Core 5 + Mkt 3 · Analítica, Bots & UX', desc: 'Semáforo Zero-Leak, LLM Bot Insights, UX sin session replay (Scroll/Viewport/CTAs), `ai_referrer` y constructor UTM.' },
  { href: '/admin/campanas', title: 'Mkt 1 · Email & Campañas', desc: 'Diseña boletines con Unlayer y gestiona segmentos de apoderados.' },
  { href: '/admin/whatsapp', title: 'Mkt 2 · Motor WhatsApp', desc: 'Plantillas de respuesta rápida y trazabilidad de conversación.' },
];

export default function AdminManualPage() {
  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-waldorf-sage)]">
          LIDR Core 6 · Manual Operativo
        </p>
        <h2 className="font-serif text-3xl font-bold text-[var(--color-waldorf-moss)]">
          Guía de Operación — Panel Trekan
        </h2>
        <p className="mt-1 text-sm text-[var(--color-waldorf-text-light)]">
          Estándar homogéneo LIDR Admin v1 aplicado a Colegio Waldorf Trekan (Puerto Varas).
        </p>
      </div>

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
