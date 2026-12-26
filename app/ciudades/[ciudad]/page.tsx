import { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import TextReveal from '@/components/TextReveal';
import MasonryGallery from '@/components/MasonryGallery';
import Footer from '@/components/Footer';
import { getMarkdownPosts } from '@/lib/markdown';
import ADMISION_CONFIG from '@/config/admision';

const PedagogiaHorizontal = dynamic(() => import('@/components/PedagogiaHorizontal'));
const ActividadesSection = dynamic(() => import('@/components/ActividadesSection'));
const NewsSection = dynamic(() => import('@/components/NewsSection'));
const BentoGrid = dynamic(() => import('@/components/BentoGrid'));
const TeamSection = dynamic(() => import('@/components/TeamSection'));
const ComunidadSection = dynamic(() => import('@/components/ComunidadSection'));
const ImmersiveTestimonials = dynamic(() => import('@/components/ImmersiveTestimonials'), { ssr: false });
const FAQSection = dynamic(() => import('@/components/FAQSection'));
const MicroSegmentador = dynamic(() => import('@/components/MicroSegmentador'), { ssr: false });
const DeslizadorCompromiso = dynamic(() => import('@/components/DeslizadorCompromiso'), { ssr: false });
const ContactSection = dynamic(() => import('@/components/ContactSection'));
const MapSection = dynamic(() => import('@/components/MapSection'), { ssr: false });
const InstagramSection = dynamic(() => import('@/components/InstagramSection'), { ssr: false });
const RadicalTransparency = dynamic(() => import('@/components/RadicalTransparency'));

const CITY_CONFIG: Record<string, { label: string; lat: number; lon: number; extraKeywords: string[] }> = {
  'puerto-varas': {
    label: 'Puerto Varas',
    lat: -41.3195,
    lon: -72.9854,
    extraKeywords: ['colegios puerto varas', 'jardin infantil puerto varas', 'educacion alternativa puerto varas', 'colegio sin pantallas puerto varas'],
  },
  'puerto-montt': { label: 'Puerto Montt', lat: -41.4693, lon: -72.9424, extraKeywords: ['colegios puerto montt', 'educacion alternativa puerto montt'] },
  'frutillar': { label: 'Frutillar', lat: -41.1274, lon: -73.0287, extraKeywords: ['colegios frutillar', 'educacion alternativa frutillar'] },
  'osorno': { label: 'Osorno', lat: -40.5739, lon: -73.1336, extraKeywords: ['colegios osorno'] },
  'llanquihue': { label: 'Llanquihue', lat: -41.2581, lon: -73.0084, extraKeywords: ['colegios llanquihue', 'jardin infantil llanquihue'] },
  'santiago': { label: 'Santiago', lat: -33.4489, lon: -70.6693, extraKeywords: ['migrar al sur colegio waldorf', 'colegio puerto varas desde santiago'] },
  'valdivia': { label: 'Valdivia', lat: -39.8142, lon: -73.2459, extraKeywords: ['colegio waldorf sur de chile'] },
  'chiloe': { label: 'Chiloé', lat: -42.4823, lon: -73.7644, extraKeywords: ['colegio waldorf los lagos'] },
};

// Generar rutas estáticas para estas ciudades clave
export function generateStaticParams() {
  return Object.keys(CITY_CONFIG).map((ciudad) => ({ ciudad }));
}

// Meta-Tags dinámicos hiper-optimizados por ciudad
export async function generateMetadata({ params }: { params: { ciudad: string } }): Promise<Metadata> {
  const slug = params.ciudad.toLowerCase();
  const city = CITY_CONFIG[slug];
  if (!city) {
    return { title: 'Ciudad no encontrada | Colegio Waldorf Trekan' };
  }

  const ciudadLimpia = city.label;
  const title = `Colegio Waldorf ${ciudadLimpia} | Educación hacia la libertad en Trekan`;
  const description = `¿Buscas un Colegio Waldorf cerca de ${ciudadLimpia}? Conoce Trekan en Puerto Varas: jardín infantil y educación básica sin pantallas en el sur de Chile.`;
  const canonicalUrl = `https://www.colegiowaldorftrekan.cl/colegio-waldorf-${slug}`;
  const baseKeywords = [
    `colegio waldorf ${ciudadLimpia.toLowerCase()}`,
    `educacion waldorf ${ciudadLimpia.toLowerCase()}`,
    `escuela waldorf ${ciudadLimpia.toLowerCase()}`,
    'pedagogia waldorf',
    'sur de chile',
    ...city.extraKeywords,
  ];

  return {
    metadataBase: new URL('https://www.colegiowaldorftrekan.cl'),
    title,
    description,
    keywords: baseKeywords.join(', '),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'Colegio Waldorf Trekan',
      images: [
        {
          url: 'https://www.colegiowaldorftrekan.cl/assets/galeria/galeria_01_casona_parque.webp',
          width: 1200,
          height: 630,
          alt: `Colegio Waldorf Trekan para familias de ${ciudadLimpia}`,
        },
      ],
      locale: 'es_CL',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['https://www.colegiowaldorftrekan.cl/assets/galeria/galeria_01_casona_parque.webp'],
    },
  };
}

export const revalidate = 3600; // Cache de 1 hora — contenido estático SEO


export default async function RegionalPage({ params }: { params: { ciudad: string } }) {
  const slug = params.ciudad.toLowerCase();
  const city = CITY_CONFIG[slug];
  if (!city) {
    notFound();
  }

  const ciudadLimpia = city.label;

  const regionalHeroData = {
    title: `Comunidad Waldorf cerca de ${ciudadLimpia}`,
    subtitle: `A minutos de tu hogar. Un espacio de naturaleza, arte y ciencia donde la infancia camina con reverencia y propósito.`,
    media_url: '/assets/hero_casona_cinematic.mp4',
    media_type: 'video'
  };

  const textRevealData = `Educar no es llenar un cubo, es encender un fuego. Si vienes de ${ciudadLimpia}, en Trekan respetamos el ritmo natural de cada niño, cultivando la cabeza, el corazón y las manos en perfecta armonía en el sur de Chile.`;
  const masonryData = null;
  const displayNews = getMarkdownPosts('_noticias').slice(0, 5);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "School",
    "name": `Colegio Waldorf Trekan - Sede para familias de ${ciudadLimpia}`,
    "image": "https://www.colegiowaldorftrekan.cl/assets/logo.png",
    "description": `Comunidad educativa Waldorf recibiendo familias de ${ciudadLimpia} y el sur de Chile.`,
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `https://www.colegiowaldorftrekan.cl/colegio-waldorf-${slug}`
    },
    "address": {
      "@type": "PostalAddress",
      "addressLocality": ciudadLimpia,
      "addressRegion": "Los Lagos",
      "addressCountry": "CL"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": city.lat,
      "longitude": city.lon
    },
    "url": `https://www.colegiowaldorftrekan.cl/colegio-waldorf-${slug}`,
    "telephone": "+56967765106",
    "sameAs": [
      "https://www.instagram.com/waldorftrekanpv/",
      "https://www.facebook.com/profile.php?id=61573063135723"
    ],
    "openingHoursSpecification": [
      {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        "opens": "08:00",
        "closes": "15:00"
      }
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main className="min-h-screen bg-[var(--color-waldorf-cream)] overflow-x-clip">
        <Navbar />
        {/* Usamos un Hero ligeramente modificado para el SEO Local */}
        <Hero data={regionalHeroData} />
        
        {/* Banner SEO Estático de Confianza */}
        <div className="bg-[var(--color-waldorf-moss)] text-white text-center py-3 px-4 shadow-inner">
          <p className="text-sm md:text-base font-serif tracking-wide">
            Recibiendo a familias de <strong className="font-bold text-[var(--accent-gold-soft)]">{ciudadLimpia}</strong> y todo el sur de Chile para la admisión {ADMISION_CONFIG.activeYear}.
          </p>
        </div>

        <TextReveal text={textRevealData} />
        <PedagogiaHorizontal />
        <BentoGrid />
        <ComunidadSection />
        <ActividadesSection />
        <ImmersiveTestimonials />
        <NewsSection displayNews={displayNews} />
        <MasonryGallery data={masonryData} />
        <TeamSection />
        <DeslizadorCompromiso />
        <MicroSegmentador />
        <FAQSection />
        <ContactSection />
        <MapSection />
        <InstagramSection />
        <RadicalTransparency />
        <Footer />
      </main>
    </>
  )
}
