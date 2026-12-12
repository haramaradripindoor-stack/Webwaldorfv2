import Navbar from '@/components/Navbar'
import Hero from '@/components/Hero'
import TextReveal from '@/components/TextReveal'
import MasonryGallery from '@/components/MasonryGallery'
import dynamic from 'next/dynamic'

// Lazy loaded client components (Code Splitting)
const PedagogiaHorizontal = dynamic(() => import('@/components/PedagogiaHorizontal'))
const ActividadesSection = dynamic(() => import('@/components/ActividadesSection'))
const NewsSection = dynamic(() => import('@/components/NewsSection'))
const BentoGrid = dynamic(() => import('@/components/BentoGrid'))
const TeamSection = dynamic(() => import('@/components/TeamSection'))
const ComunidadSection = dynamic(() => import('@/components/ComunidadSection'))
const ImmersiveTestimonials = dynamic(() => import('@/components/ImmersiveTestimonials'), { ssr: false })
const FAQSection = dynamic(() => import('@/components/FAQSection'))
const MicroSegmentador = dynamic(() => import('@/components/MicroSegmentador'), { ssr: false })
const DeslizadorCompromiso = dynamic(() => import('@/components/DeslizadorCompromiso'), { ssr: false })
const ContactSection = dynamic(() => import('@/components/ContactSection'))
const MapSection = dynamic(() => import('@/components/MapSection'), { ssr: false })
const InstagramSection = dynamic(() => import('@/components/InstagramSection'), { ssr: false })
const RadicalTransparency = dynamic(() => import('@/components/RadicalTransparency'))
const ProblemSection = dynamic(() => import('@/components/conversion/ProblemSection'))
const TransformationSection = dynamic(() => import('@/components/conversion/TransformationSection'))
const LivingGalleryDeck = dynamic(() => import('@/components/conversion/LivingGalleryDeck'))
const ObjectionKillersSection = dynamic(() => import('@/components/conversion/ObjectionKillersSection'))
const ComparisonTableSection = dynamic(() => import('@/components/conversion/ComparisonTableSection'))
const ValueAnchorSection = dynamic(() => import('@/components/conversion/ValueAnchorSection'))
const MobileStickyAdmisionBar = dynamic(() => import('@/components/conversion/MobileStickyAdmisionBar'))

import Footer from '@/components/Footer'
import { getMarkdownPosts } from '@/lib/markdown'
import { createPublicClient } from '@/utils/supabase/server'
import { buildFaqJsonLd } from '@/lib/faq-schema'


export const revalidate = 3600; // Cache de 1 hora para Vercel Edge

export default async function Home() {
  async function fetchWithTimeout<T>(promise: PromiseLike<T>, timeoutMs = 800): Promise<T> {
    return Promise.race([
      Promise.resolve(promise),
      new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Supabase Timeout')), timeoutMs))
    ]);
  }

  const supabase = createPublicClient();
  
  // Fetch Homepage Content CMS
  let homeContent = null;
  try {
    const { data, error } = await fetchWithTimeout(supabase.from('homepage_content').select('*').eq('id', 1).maybeSingle(), 800);
    if (data && !error) {
      homeContent = data;
    }
  } catch (e) {
    console.error('Error fetching home content:', e);
  }

  // Fallback defaults si falla la DB o no existe la fila
  const heroData = (homeContent?.hero_section && homeContent.hero_section.title !== 'La Vida en Trekan')
    ? homeContent.hero_section
    : { 
        title: 'Donde el niño camina con voluntad', 
        subtitle: 'Colegio Waldorf Trekan • Puerto Varas. Un espacio de naturaleza, arte y ciencia donde la infancia camina con reverencia y propósito.', 
        media_url: '/assets/hero_casona_cinematic.mp4', 
        media_type: 'video' 
      };
  const textRevealData = homeContent?.text_reveal || "Educar no es llenar un cubo, es encender un fuego. En Trekan, respetamos el ritmo natural de cada niño, cultivando la cabeza, el corazón y las manos en perfecta armonía.";
  const masonryData = homeContent?.masonry_gallery || null;

  // Obtener noticias de Supabase y Markdown, y combinarlas
  let displayNews: any[] = [];
  try {
    // 1. Obtener de Supabase
    let supabaseNews: any[] = [];
    const { data, error } = await fetchWithTimeout(supabase
      .from('noticias')
      .select('*')
      .order('published_at', { ascending: false })
      .limit(10), 800);
      
    if (data && !error) {
      supabaseNews = data;
    }

    // 2. Obtener de Markdown
    const markdownNews = getMarkdownPosts('_noticias');

    // 3. Combinar, deduplicar por slug y título (priorizando Supabase) y ordenar por fecha
    const uniqueNewsMap = new Map();
    [...markdownNews, ...supabaseNews].forEach(item => {
      const normalizedTitle = (item.title || '').toLowerCase().trim().replace(/[\W_]+/g, '-');
      const key = normalizedTitle || item.slug;
      
      if (uniqueNewsMap.has(key)) {
        const existing = uniqueNewsMap.get(key);
        if (existing.image_url && !item.image_url) {
          return;
        }
      }
      uniqueNewsMap.set(key, item);
    });
    
    // Filtrar a valores únicos reales
    const uniqueItems = Array.from(uniqueNewsMap.values());
    
    const allCombinedNews = uniqueItems.sort((a, b) => {
      const dateA = new Date(a.published_at || a.created_at || a.date).getTime() || 0;
      const dateB = new Date(b.published_at || b.created_at || b.date).getTime() || 0;
      return dateB - dateA;
    });

    // 4. Tomar las 5 más recientes
    displayNews = allCombinedNews.slice(0, 5);
  } catch (e) {
    console.error('Error fetching news:', e);
    const allNews = getMarkdownPosts('_noticias');
    displayNews = allNews.slice(0, 5);
  }

  const faqJsonLd = buildFaqJsonLd('https://www.colegiowaldorftrekan.cl/')

  return (
      <main className="min-h-screen bg-[var(--surface-canvas)] overflow-x-clip pb-20 md:pb-0">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
        <Navbar />
        
        {/* 1. ABOVE THE FOLD + BARRA DE CONFIANZA */}
        <Hero data={heroData} />

        {/* 2. MAGNIFYING THE PROBLEM (Desgaste escolar convencional, tono sereno) */}
        <ProblemSection />
        <TextReveal text={textRevealData} />

        {/* 3. THE TRANSFORMATION (Antes vs Después + TypeRevealBlock con fotos reales) */}
        <TransformationSection />
        
        {/* 4. EXPERIENCIA VISUAL Y GALERÍA 3D ORGÁNICA */}
        <LivingGalleryDeck />
        <MasonryGallery data={masonryData} />
        
        {/* 5. CAMINO EDUCATIVO Y BENTO GRID (Fórmula Feature -> Beneficio -> Titular) */}
        <PedagogiaHorizontal />
        <BentoGrid />
        
        {/* 6. ELEMENTO HUMANO, COMUNIDAD Y RITMO */}
        <TeamSection />
        <ComunidadSection />
        <ActividadesSection />
        
        {/* 7. OBJECTION KILLERS + PRUEBA SOCIAL + TABLA COMPARATIVA */}
        <ObjectionKillersSection />
        <ImmersiveTestimonials />
        <ComparisonTableSection />

        {/* 8. VALUE ANCHOR + PRECALIFICACIÓN ZEIGARNIK + COMUNIDAD */}
        <ValueAnchorSection />
        <MicroSegmentador />
        <DeslizadorCompromiso />
        
        {/* 9. PULSO ACTUAL, FAQS ESTRATÉGICAS Y CONTACTO CON TOPOGRAFÍA */}
        <NewsSection displayNews={displayNews} />
        <InstagramSection />
        <FAQSection />
        <ContactSection />
        <MapSection />
        <RadicalTransparency />

        <Footer />
        <MobileStickyAdmisionBar />
      </main>

  )
}
