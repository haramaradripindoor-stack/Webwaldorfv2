import Link from 'next/link';
import { LayoutTemplate, Newspaper, CalendarDays, BookOpen, Image as ImageIcon, ArrowRight, Bell } from 'lucide-react';

const CMS_MODULES = [
  {
    href: '/admin/portada',
    title: 'Editor de Portada (Home)',
    desc: 'Hero, Text Reveal y Galería Masonry con flujo Borrador → Vista Previa → Publicación ISR y rollback.',
    icon: LayoutTemplate,
  },
  {
    href: '/admin/anuncios',
    title: 'Pop-ups & Barras por Página',
    desc: 'Múltiples pop-ups o barras superiores por ruta o globales, con periodicidad, vigencia y CTA.',
    icon: Bell,
  },
  {
    href: '/admin/noticias',
    title: 'Diario / Noticias (AEO)',
    desc: 'Artículos editoriales, control de frescura `last_reviewed_at`, madurez L1–L5 y schema JSON-LD.',
    icon: Newspaper,
  },
  {
    href: '/admin/actividades',
    title: 'Actividades & Ritmo Escolar',
    desc: 'Calendario estacional, talleres y eventos de la comunidad en Parque Ivian.',
    icon: CalendarDays,
  },
  {
    href: '/admin/cms/recursos',
    title: 'Recursos & Guías (Lead Magnets)',
    desc: 'Gestión de documentos descargables PDF para familias interesadas.',
    icon: BookOpen,
  },
  {
    href: '/admin/media',
    title: 'Biblioteca Multimedia',
    desc: 'Inventario unificado de activos locales y Supabase Storage con auditoría de formato y `alt`.',
    icon: ImageIcon,
  },
  {
    href: '/admin/manual#motor-whatsapp',
    title: 'Manual Operativo & Kit WhatsApp',
    desc: 'Guía paso a paso y descarga del instalador local para Mac y Windows para enviar campañas desde el CRM.',
    icon: BookOpen,
  },
];

export default function CMSHubPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-waldorf-sage)]">
            LIDR Core 1 · Centro de Contenidos
          </p>
          <h2 className="font-serif text-3xl font-bold text-[var(--color-waldorf-moss)]">
            CMS Colegio Waldorf Trekan
          </h2>
          <p className="mt-1 text-sm text-[var(--color-waldorf-text-light)]">
            Acceso centralizado a bloques editables, editorial AEO, recursos y biblioteca visual.
          </p>
        </div>
        <a
          href="/?edit=1"
          target="_blank"
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-waldorf-moss)] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-90"
        >
          Abrir Edición en Vivo sobre la Web →
        </a>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {CMS_MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link
              key={mod.href}
              href={mod.href}
              className="group rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-white p-6 shadow-sm transition-colors hover:border-[var(--color-waldorf-moss)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-waldorf-cream)] text-[var(--color-waldorf-moss)]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[var(--color-waldorf-moss)]">
                    {mod.title}
                  </h3>
                </div>
                <ArrowRight className="mt-1 h-4 w-4 text-[var(--color-waldorf-sage)] transition-transform group-hover:translate-x-1" />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[var(--color-waldorf-text-light)]">
                {mod.desc}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
