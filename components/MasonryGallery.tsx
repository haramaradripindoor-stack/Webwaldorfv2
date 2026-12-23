'use client'

import { useRef, useState, useEffect } from 'react'
import Image from 'next/image'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { EditableText } from '@/components/cms/EditableContent'
import { useVisualEdit } from '@/components/cms/VisualEditProvider'

gsap.registerPlugin(ScrollTrigger)

const fallbackImages = [
  { url: '/imagenes-web/fiestas-2026/_MG_5516.webp', alt: 'Comunidad escolar y ronda viva bajo el bosque nativo de Parque Ivian', span: 'col-span-2 row-span-2' },
  { url: '/assets/galeria/galeria_02_herramientas_madera.webp', alt: 'Herramientas y maderas nobles en el taller de oficios', span: 'col-span-1 row-span-1' },
  { url: '/imagenes-web/actividapedagogicahumedales5.jpg', alt: 'Salidas pedagógicas y exploración en humedales de la cuenca del Llanquihue', span: 'col-span-1 row-span-2' },
  { url: '/assets/galeria/galeria_04_cuaderno_epoca_detalle.webp', alt: 'Trazos de lápiz cera y composición armónica en cuadernos de época', span: 'col-span-1 row-span-1' },
  { url: '/imagenes-web/puedes-bailar-teatro-del-lago-canto-coro.webp', alt: 'Canto coral y música comunitaria en Teatro del Lago', span: 'col-span-2 row-span-1' },
  { url: '/assets/galeria/galeria_06_jardin_madera_sedas.webp', alt: 'Rincón de juego hogareño en el Jardín de Infancia', span: 'col-span-1 row-span-1' },
  { url: '/imagenes-web/pentatlon-waldorf-presente-madera-sur.webp', alt: 'Escultura y presentes en maderas nobles del sur', span: 'col-span-1 row-span-1' },
]

export default function MasonryGallery({ data }: { data?: any }) {
  const { isAdmin, isEditMode, getValue, openEditor } = useVisualEdit()
  const [lightbox, setLightbox] = useState<number | null>(null)
  const images = data || fallbackImages;

  const sectionRef = useRef<HTMLElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const subtitleRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!sectionRef.current || !gridRef.current) return;

    const cards = gridRef.current.children;
    const ctx = gsap.context(() => {

      // 1. Animación del Título (Sprout Text)
      gsap.fromTo([subtitleRef.current, titleRef.current], 
        { y: 50, opacity: 0, clipPath: 'inset(100% 0 0 0)' },
        { 
          y: 0, 
          opacity: 1, 
          clipPath: 'inset(0% 0 0 0)', 
          duration: 1.2, 
          stagger: 0.1,
          ease: "power4.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 80%",
          }
        }
      );

      // 2. Parallax Asimétrico en las Cajas del Grid
      // Cada tarjeta sube a velocidades distintas a medida que scrolleamos
      Array.from(cards).forEach((card, i) => {
        const speed = i % 2 === 0 ? 0.05 : 0.15; // Velocidades alternas
        const yOffset = i % 2 === 0 ? 100 : 200; // Desplazamiento inicial

        // Entrada inicial (Brotar)
        gsap.fromTo(card, 
          { y: yOffset, opacity: 0, scale: 0.9 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 1.5,
            ease: "expo.out",
            scrollTrigger: {
              trigger: card,
              start: "top 95%", // Apenas entra a la pantalla brota
            }
          }
        );

        // Parallax continuo (Scrub)
        gsap.to(card, {
          y: () => -window.innerHeight * speed, // Desfase según scroll
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top bottom",
            end: "bottom top",
            scrub: 1 // Conectado orgánicamente al Lenis
          }
        });
        
        // Efecto Parallax en la Imagen interna
        const img = card.querySelector('img');
        if(img) {
            gsap.fromTo(img, 
                { y: '-10%', scale: 1.15 },
                {
                    y: '10%',
                    ease: "none",
                    scrollTrigger: {
                        trigger: card,
                        start: "top bottom",
                        end: "bottom top",
                        scrub: 1.5
                    }
                }
            );
        }
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [])

  // Lightbox keyboard controls
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null)
      if (e.key === 'ArrowRight' && lightbox !== null) setLightbox((lightbox + 1) % images.length)
      if (e.key === 'ArrowLeft' && lightbox !== null) setLightbox((lightbox - 1 + images.length) % images.length)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [lightbox])

  return (
    <section ref={sectionRef} id="galeria" className="py-32 px-6 md:px-12 max-w-7xl mx-auto relative overflow-hidden">
      <div className="mb-24 flex flex-col md:flex-row md:items-end justify-between gap-12 relative z-10">
        <div className="max-w-2xl text-center md:text-left">
          <span ref={subtitleRef} className="text-[var(--color-waldorf-terracotta)] text-sm font-bold tracking-widest uppercase block mb-6">
            <EditableText contentKey="home.gallery.kicker" defaultValue="Nuestro Mundo" label="Subtítulo Galería" pagePath="/" />
          </span>
          <h2 ref={titleRef} className="text-5xl md:text-7xl font-bold font-serif text-[var(--color-waldorf-moss)] leading-[1.1] tracking-tighter">
            <EditableText contentKey="home.gallery.title" defaultValue="La Vida en Trekan" label="Título Galería" kind="heading" pagePath="/" />
          </h2>
        </div>
        
        {/* Testimonio - Neuronas Espejo */}
        <div className="max-w-sm text-center md:text-left md:border-l-2 border-[var(--color-waldorf-sage)]/20 md:pl-8 mx-auto md:mx-0">
          <EditableText
            as="p"
            contentKey="home.gallery.quote"
            defaultValue='"Trekan le devolvió la tranquilidad a mi hijo. Volver a verlo ir feliz al colegio ha sido el mayor regalo para nuestra familia."'
            label="Testimonio Galería"
            kind="textarea"
            pagePath="/"
            className="text-[var(--color-waldorf-text-light)] italic text-lg leading-relaxed font-serif"
          />
          <EditableText
            as="p"
            contentKey="home.gallery.quoteAuthor"
            defaultValue="— Mamá de 4to Básico"
            label="Autor Testimonio Galería"
            pagePath="/"
            className="text-[var(--color-waldorf-moss)] font-bold text-sm mt-4 uppercase tracking-widest"
          />
        </div>
      </div>

      {/* Masonry Asimétrico */}
      <div ref={gridRef} className="grid grid-cols-2 md:grid-cols-4 auto-rows-[200px] md:auto-rows-[280px] gap-6 md:gap-8 relative z-0">
        {images.map((img: any, i: number) => {
          const resolvedSrc = getValue(`home.masonry.${i}.url`, img.url || img.src);
          return (
          <div
            key={i}
            className={`relative overflow-hidden group cursor-pointer ${img.span} rounded-xl will-change-transform ${isAdmin && isEditMode ? 'outline-2 outline-dashed outline-amber-400/80' : ''}`}
            onClick={(e) => {
              if (isAdmin && isEditMode) {
                e.preventDefault();
                e.stopPropagation();
                openEditor({ key: `home.masonry.${i}.url`, label: `Foto Galería #${i + 1}`, kind: 'image', defaultValue: img.url || img.src, pagePath: '/' });
                return;
              }
              setLightbox(i);
            }}
          >
            <div className="w-full h-full relative overflow-hidden">
                <Image
                src={resolvedSrc}
                alt={img.alt}
                fill
                sizes="(max-width: 768px) 50vw, 25vw"
                className="object-cover transition-transform duration-1000 group-hover:scale-105 will-change-transform"
                />
            </div>

            {/* Capa de Hover */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-[#1a2e25]/50 transition-colors duration-700 flex items-end p-6 md:p-8 pointer-events-none">
              <span className="text-white text-lg font-medium opacity-0 group-hover:opacity-100 translate-y-8 group-hover:translate-y-0 transition-all duration-700 ease-[0.16,1,0.3,1]">
                {isAdmin && isEditMode ? 'Clic para cambiar esta imagen' : img.alt}
              </span>
            </div>
          </div>
          );
        })}
      </div>

      {/* Lightbox Minimalista */}
      {lightbox !== null && (
        <div
          className="fixed inset-0 z-[9999] bg-[#0A0A10]/95 flex items-center justify-center p-4 backdrop-blur-md transition-opacity"
          onClick={() => setLightbox(null)}
        >
          <button
            onClick={() => setLightbox(null)}
            className="absolute top-8 right-8 text-white/60 hover:text-white text-4xl z-10 transition-colors mix-blend-difference"
            aria-label="Cerrar"
          >
            ✕
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setLightbox((lightbox - 1 + images.length) % images.length) }}
            className="absolute left-8 top-1/2 -translate-y-1/2 text-white/40 hover:text-white text-6xl z-10 transition-colors mix-blend-difference hidden md:block"
          >
            ‹
          </button>
          
          <div className="relative max-w-[90vw] max-h-[85vh] w-full h-full" onClick={(e) => e.stopPropagation()}>
            <Image
              src={images[lightbox].url || images[lightbox].src}
              alt={images[lightbox].alt}
              fill
              sizes="90vw"
              className="object-contain shadow-2xl animate-fade-in"
            />
          </div>
          
          <button
            onClick={(e) => { e.stopPropagation(); setLightbox((lightbox + 1) % images.length) }}
            className="absolute right-8 top-1/2 -translate-y-1/2 text-white/40 hover:text-white text-6xl z-10 transition-colors mix-blend-difference hidden md:block"
          >
            ›
          </button>
          <span className="absolute bottom-8 left-1/2 -translate-x-1/2 text-white/60 text-sm font-mono tracking-widest mix-blend-difference">
            {lightbox + 1} / {images.length}
          </span>
        </div>
      )}
    </section>
  )
}
