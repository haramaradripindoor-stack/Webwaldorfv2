import './globals.css'
import type { Metadata } from 'next'
import Script from 'next/script'
import AIChatWidget from '@/components/AIChatWidget'
import AwwwardsEffects from '@/components/AwwwardsEffects'
import TrackingListener from '@/components/TrackingListener'
import { VisualEditProvider } from '@/components/cms/VisualEditProvider'
import SiteAnnouncements from '@/components/SiteAnnouncements'
import dynamic from 'next/dynamic'
import { Nunito_Sans, Merriweather } from 'next/font/google'

const nunitoSans = Nunito_Sans({ 
  subsets: ['latin'], 
  variable: '--font-sans',
  display: 'swap',
  weight: ['300', '400', '600', '700'],
})

const merriweather = Merriweather({
  subsets: ['latin'],
  weight: ['300', '400', '700'],
  variable: '--font-serif',
  display: 'swap',
})




export const metadata: Metadata = {
  metadataBase: new URL('https://www.colegiowaldorftrekan.cl'),
  title: {
    default: 'Colegio Waldorf Trekan | Puerto Varas, Los Lagos',
    template: '%s | Trekan'
  },
  description: 'Colegio Waldorf Trekan en Puerto Varas. Un espacio de contención, belleza y ritmo natural para el desarrollo infantil de 3 a 14 años en la Región de Los Lagos.',
  keywords: [
    'Trekan',
    'Trekán',
    'Colegio Trekan',
    'Escuela Trekan',
    'Colegio Waldorf Trekan',
    'Trekan Puerto Varas',
    'Trekan Chile',
    'colegio waldorf puerto varas',
    'proyecto waldorf puerto varas',
    'pedagogia waldorf los lagos',
    'educación alternativa puerto varas',
    'educacion sin pantallas puerto varas',
    'crianza con ritmo y contención',
    'colegios con metodología waldorf'
  ],
  alternates: {
    canonical: 'https://www.colegiowaldorftrekan.cl',
  },
  openGraph: {
    title: 'Colegio Waldorf Trekan | Un Espacio de Desarrollo Integral en Puerto Varas',
    description: 'Donde la infancia respira. Un ambiente guiado por el ritmo, la belleza y la contención orgánica en Puerto Varas.',
    url: 'https://www.colegiowaldorftrekan.cl',
    siteName: 'Trekan',
    locale: 'es_CL',
    images: [
      {
        url: 'https://www.colegiowaldorftrekan.cl/assets/galeria/galeria_01_casona_parque.webp',
        width: 1200,
        height: 630,
        alt: 'Colegio Waldorf Trekan en Parque Ivian, Puerto Varas',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Colegio Waldorf Trekan | Pedagogía Waldorf en Puerto Varas',
    description: 'Educación con el corazón en armonía con la naturaleza. Colegio con metodología Waldorf para niños de 3 a 14 años.',
    images: ['https://www.colegiowaldorftrekan.cl/assets/galeria/galeria_01_casona_parque.webp'],
  },
  icons: {
    icon: '/brand/trekan_isotipo_puro_verde.svg',
    shortcut: '/brand/trekan_isotipo_puro_verde.svg',
    apple: '/brand/trekan_isotipo_puro_verde_2048px.png',
  }
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://www.colegiowaldorftrekan.cl/#website",
        "url": "https://www.colegiowaldorftrekan.cl",
        "name": "Trekan",
        "alternateName": [
          "Colegio Trekan",
          "Colegio Waldorf Trekan",
          "Trekán",
          "Trekan Puerto Varas",
          "Escuela Trekan"
        ],
        "description": "Sitio web oficial del Colegio Waldorf Trekan en Puerto Varas, Región de Los Lagos, Chile.",
        "inLanguage": "es-CL",
        "publisher": {
          "@id": "https://www.colegiowaldorftrekan.cl/#organization"
        }
      },
      {
        "@type": "School",
        "@id": "https://www.colegiowaldorftrekan.cl/#organization",
        "name": "Colegio Waldorf Trekan",
        "alternateName": [
          "Trekan",
          "Colegio Trekan",
          "Trekán",
          "Trekan Puerto Varas",
          "Escuela Waldorf Trekan",
          "Colegio Waldorf Trekan PV"
        ],
        "url": "https://www.colegiowaldorftrekan.cl",
        "logo": "https://www.colegiowaldorftrekan.cl/brand/trekan_sello_completo_verde_2048px.png",
        "image": "https://www.colegiowaldorftrekan.cl/assets/pilares/casona_bosque_parque_ivian.webp",
        "description": "Colegio Waldorf en Puerto Varas para niños de 3 a 14 años. Educación hacia la libertad sustentada en la Antroposofía y la Trimembración Social.",
        "telephone": "+56 9 6776 5106",
        "email": "admision@colegiowaldorftrekan.cl",
        "sameAs": [
          "https://www.instagram.com/waldorftrekanpv/",
          "https://www.facebook.com/profile.php?id=61573063135723",
          "https://www.grandescolegios.cl/colegio/colegio-waldorf-trekan"
        ],
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "Las Azaleas 96, Parque Ivian 1",
          "addressLocality": "Puerto Varas",
          "addressRegion": "Región de Los Lagos",
          "postalCode": "5550000",
          "addressCountry": "CL"
        },
        "geo": {
          "@type": "GeoCoordinates",
          "latitude": "-41.319460",
          "longitude": "-72.985380"
        },
        "areaServed": {
          "@type": "GeoCircle",
          "geoMidpoint": {
            "@type": "GeoCoordinates",
            "latitude": "-41.319460",
            "longitude": "-72.985380"
          },
          "geoRadius": "50000"
        },
        "openingHoursSpecification": [
          {
            "@type": "OpeningHoursSpecification",
            "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
            "opens": "08:00",
            "closes": "15:00"
          }
        ],
        "founder": {
          "@id": "https://www.colegiowaldorftrekan.cl/#ivonneparada"
        },
        "hasOfferCatalog": {
          "@type": "OfferCatalog",
          "name": "Programas Educativos Waldorf",
          "itemListElement": [
            {
              "@type": "Offer",
              "itemOffered": {
                "@type": "EducationalOccupationalProgram",
                "name": "Jardín Infantil Waldorf",
                "description": "Programa preescolar enfocado en el juego libre, el ritmo y la conexión con la naturaleza."
              }
            },
            {
              "@type": "Offer",
              "itemOffered": {
                "@type": "EducationalOccupationalProgram",
                "name": "Educación Básica Waldorf",
                "description": "Educación primaria basada en currículum Waldorf, arte, música y desarrollo anímico."
              }
            }
          ]
        }
      },
      {
        "@type": "Person",
        "@id": "https://www.colegiowaldorftrekan.cl/#ivonneparada",
        "name": "Ivonne Parada Aravena",
        "jobTitle": "Familia Fundadora y Especialista en Convivencia Escolar",
        "worksFor": {
          "@id": "https://www.colegiowaldorftrekan.cl/#organization"
        },
        "description": "Trabajadora Social UV, especialista en convivencia escolar con formación en peritaje social, polivagal y gestalt."
      }
    ]
  }

  // GTM reemplaza gtag.js directo cuando NEXT_PUBLIC_GTM_ID está definido (evita doble disparo de GA4)
  const rawGtmId = process.env.NEXT_PUBLIC_GTM_ID?.trim()
  const GTM_ID = rawGtmId && /^GTM-[A-Z0-9]+$/i.test(rawGtmId) ? rawGtmId : ''
  const GA_ID = process.env.NEXT_PUBLIC_GA_ID?.trim() || 'G-WNCT5SCLQ9'
  const META_PIXEL_ID = process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID

  return (
    <html lang="es" className={`${nunitoSans.variable} ${merriweather.variable}`}>
      <head>
        <meta name="facebook-domain-verification" content="agvo9ll62pcc7vaxjb3mlqy67ppczp" />
        {/* Preconnect a orígenes críticos para reducir LCP */}
        <link rel="preconnect" href="https://ebpioebxcyjpjgiqpjaw.supabase.co" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://ebpioebxcyjpjgiqpjaw.supabase.co" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="preload"
          href="/fonts/antroposofia.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        {/* Schema JSON-LD */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="font-sans antialiased bg-[var(--color-waldorf-cream)] text-[var(--color-waldorf-text)]">
        {/* Google Tag Manager (noscript) */}
        {GTM_ID && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
            />
          </noscript>
        )}
        {/* Google Tag Manager (prioritario cuando NEXT_PUBLIC_GTM_ID está definido) */}
        {GTM_ID ? (
          <Script id="google-tag-manager" strategy="afterInteractive">
            {`
              (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','${GTM_ID}');
            `}
          </Script>
        ) : (
          GA_ID && (
            <>
              {/* Google Analytics 4 directo (fallback cuando no hay GTM activo) */}
              <Script
                src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
                strategy="afterInteractive"
              />
              <Script id="google-analytics-4" strategy="afterInteractive">
                {`
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${GA_ID}');
                `}
              </Script>
            </>
          )
        )}
        {/* Detección de tráfico desde motores IA (compatible con GTM dataLayer y gtag directo) */}
        {(GTM_ID || GA_ID) && (
          <Script id="ai-referrer-landing" strategy="afterInteractive">
            {`
              (function(){
                try {
                  var aiHosts = ['chatgpt.com','chat.openai.com','perplexity.ai','claude.ai','gemini.google.com','copilot.microsoft.com','you.com','phind.com','meta.ai'];
                  var ref = document.referrer;
                  var matched = null;
                  if (ref) {
                    var h = new URL(ref).hostname.toLowerCase().replace(/^www\\./, '');
                    for (var i = 0; i < aiHosts.length; i++) {
                      if (h === aiHosts[i] || h.slice(-(aiHosts[i].length + 1)) === '.' + aiHosts[i]) {
                        matched = aiHosts[i];
                        break;
                      }
                    }
                  }
                  if (matched) sessionStorage.setItem('lidr_ai_referrer', matched);
                  var active = matched || sessionStorage.getItem('lidr_ai_referrer');
                  if (active && sessionStorage.getItem('lidr_ai_referrer_sent') !== active) {
                    var payload = {
                      ai_referrer: active,
                      is_ai_referrer: true,
                      landing_path: window.location.pathname
                    };
                    if (typeof window.gtag === 'function') {
                      window.gtag('event', 'ai_referrer_landing', payload);
                    } else {
                      window.dataLayer = window.dataLayer || [];
                      window.dataLayer.push({
                        event: 'ai_referrer_landing',
                        ai_referrer: active,
                        is_ai_referrer: true,
                        landing_path: window.location.pathname
                      });
                    }
                    sessionStorage.setItem('lidr_ai_referrer_sent', active);
                  }
                } catch (e) {}
              })();
            `}
          </Script>
        )}
        {/* Meta Pixel Code (limitado estrictamente al dominio oficial en producción) */}
        {META_PIXEL_ID && (
          <Script id="meta-pixel" strategy="afterInteractive">
            {`
              if (window.location.hostname === 'colegiowaldorftrekan.cl' || window.location.hostname === 'www.colegiowaldorftrekan.cl') {
                !function(f,b,e,v,n,t,s)
                {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                n.queue=[];t=b.createElement(e);t.async=!0;
                t.src=v;s=b.getElementsByTagName(e)[0];
                s.parentNode.insertBefore(t,s)}(window, document,'script',
                'https://connect.facebook.net/en_US/fbevents.js');
                fbq('init', '${META_PIXEL_ID}');
                fbq('track', 'PageView');
              }
            `}
          </Script>
        )}
        <a 
          href="#main-content" 
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[99999] focus:px-5 focus:py-2.5 focus:bg-[#1a2e25] focus:text-[#FAF8F5] focus:font-bold focus:rounded-full focus:shadow-2xl focus:outline-none focus:ring-2 focus:ring-[#EBBA7A]"
        >
          Saltar al contenido principal
        </a>

        {/* Meta Pixel (noscript) */}
        {META_PIXEL_ID && (
          <noscript>
            <img height="1" width="1" style={{display: 'none'}} alt=""
                 src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
            />
          </noscript>
        )}
        
        {/* Google Translate Hidden Element & Scripts - lazyOnload para no bloquear main thread */}
        <div id="google_translate_element" style={{ display: 'none' }} />
        <Script 
          src="https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit" 
          strategy="lazyOnload" 
        />
        <Script id="google-translate-init" strategy="lazyOnload">
          {`
            function googleTranslateElementInit() {
              new window.google.translate.TranslateElement(
                { pageLanguage: 'es', includedLanguages: 'es,en,de', autoDisplay: false }, 
                'google_translate_element'
              );
            }
          `}
        </Script>

        <AwwwardsEffects>
          <VisualEditProvider>
            <SiteAnnouncements />
            <div id="main-content">
              {children}
            </div>
          </VisualEditProvider>
        </AwwwardsEffects>
        

        
        {/* Widget Flotante Global */}
        <AIChatWidget />
        <TrackingListener />
      </body>
    </html>
  )
}
