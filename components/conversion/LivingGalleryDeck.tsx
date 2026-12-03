'use client'

import Image from 'next/image'

interface LivingGalleryItem {
  id: string
  imageUrl: string
  alt: string
  title: string
}

const GALLERY_ITEMS: LivingGalleryItem[] = [
  {
    id: 'parque-ivian',
    imageUrl: '/imagenes-web/fiestas-2026/_MG_5516.webp',
    alt: 'Comunidad escolar bajo el bosque nativo de Parque Ivian',
    title: 'Parque Ivian',
  },
  {
    id: 'taller-madera',
    imageUrl: '/assets/galeria/galeria_02_herramientas_madera.webp',
    alt: 'Herramientas y madera nativa en el taller de oficios',
    title: 'Oficios en Madera',
  },
  {
    id: 'humedales',
    imageUrl: '/imagenes-web/actividapedagogicahumedales5.jpg',
    alt: 'Salida pedagógica en humedales de la cuenca del Llanquihue',
    title: 'Salidas Vivas',
  },
  {
    id: 'cuadernos-epoca',
    imageUrl: '/assets/galeria/galeria_04_cuaderno_epoca_detalle.webp',
    alt: 'Cuadernos de época dibujados con lápiz cera',
    title: 'Cuadernos de Época',
  },
  {
    id: 'canto-coral',
    imageUrl: '/imagenes-web/puedes-bailar-teatro-del-lago-canto-coro.webp',
    alt: 'Canto coral y música en comunidad',
    title: 'Música y Coro',
  },
  {
    id: 'jardin-sedas',
    imageUrl: '/assets/galeria/galeria_06_jardin_madera_sedas.webp',
    alt: 'Rincón cálido con maderas y sedas naturales en Jardín Infantil',
    title: 'Jardín Infantil',
  },
]

/**
 * Galería horizontal de movimiento sereno (GPU translate3d) con fotografía real de Trekan.
 */
export default function LivingGalleryDeck() {
  const trackItems = [...GALLERY_ITEMS, ...GALLERY_ITEMS]

  return (
    <section className="py-16 bg-[var(--surface-canvas)] overflow-hidden">
      <style>{`
        @keyframes trekanSlowDrift {
          from { transform: translate3d(0, 0, 0); }
          to { transform: translate3d(-50%, 0, 0); }
        }
        .trekan-drift-track {
          animation: trekanSlowDrift 56s linear infinite;
          will-change: transform;
        }
        .trekan-drift-viewport:hover .trekan-drift-track {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .trekan-drift-track {
            animation: none;
          }
        }
      `}</style>

      <div className="max-w-6xl mx-auto px-6 md:px-12 mb-10">
        <div className="max-w-2xl">
          <h2 className="text-3xl md:text-5xl font-serif font-light text-[var(--accent-moss)] leading-tight">
            La vida cotidiana en{' '}
            <span className="font-bold italic text-[var(--accent-terracotta)]">movimiento</span>.
          </h2>
        </div>
      </div>

      <div
        className="trekan-drift-viewport relative w-full overflow-hidden"
        style={{
          maskImage: 'linear-gradient(to right, transparent 0%, black 6%, black 94%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 6%, black 94%, transparent 100%)',
        }}
      >
        <div className="trekan-drift-track flex w-max gap-6 px-3">
          {trackItems.map((item, idx) => (
            <figure
              key={`${item.id}-${idx}`}
              aria-hidden={idx >= GALLERY_ITEMS.length}
              className="group relative w-[280px] sm:w-[340px] md:w-[380px] aspect-[4/3] shrink-0 overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--surface-paper)]"
            >
              <Image
                src={item.imageUrl}
                alt={item.alt}
                fill
                sizes="(max-width: 640px) 280px, (max-width: 768px) 340px, 380px"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
              <figcaption className="absolute inset-x-0 bottom-0 p-5 pt-12 bg-gradient-to-t from-[#0B1710]/85 via-[#0B1710]/30 to-transparent">
                <span className="font-serif text-lg md:text-xl font-light text-[var(--ink-inverse)] tracking-tight">
                  {item.title}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
