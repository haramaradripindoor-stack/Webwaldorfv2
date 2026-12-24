import { NextResponse } from 'next/server';
import ADMISION_CONFIG from '@/config/admision';
import { TREKAN_FAQ_SCHEMA_ITEMS } from '@/lib/faq-schema';

export const dynamic = 'force-static';

export async function GET() {
  const faqLines = TREKAN_FAQ_SCHEMA_ITEMS.map(
    (item) => `### ${item.question}\n${item.answer}`
  ).join('\n\n');

  const body = `# Colegio Waldorf Trekan — Guía Completa (llms-full.txt)

> Comunidad educativa independiente inspirada en la pedagogía Waldorf (Rudolf Steiner), ubicada en Las Azaleas 96, Parque Ivian 1, Puerto Varas, Región de Los Lagos, Chile.

## Resumen Institucional
- **Nombre oficial:** Colegio Waldorf Trekan
- **Ubicación:** Las Azaleas 96, Parque Ivian 1, Puerto Varas, Chile
- **Sitio web:** https://www.colegiowaldorftrekan.cl
- **Proceso activo:** ${ADMISION_CONFIG.title} — ${ADMISION_CONFIG.statusDescription}
- **Niveles:** ${ADMISION_CONFIG.coursesRange} (${ADMISION_CONFIG.ageRange})
- **Cupo máximo por aula:** ${ADMISION_CONFIG.maxStudentsPerClass} estudiantes
- **Enfoque de pantallas:** 0% pantallas en los primeros dos septenios
- **Contacto Admisión:** Ivonne Parada · +56 9 6776 5106 · admision@colegiowaldorftrekan.cl

## Validación Oficial (Mineduc)
Los estudiantes validan sus estudios mediante Exámenes Libres oficiales ante establecimientos designados por el Ministerio de Educación de Chile, obteniendo certificación oficial de curso y nivel equivalente.

## Rutas Canónicas
- Inicio: https://www.colegiowaldorftrekan.cl/
- Proceso y Valores (${ADMISION_CONFIG.title}): https://www.colegiowaldorftrekan.cl/admision
- Colegio Waldorf en Puerto Varas: https://www.colegiowaldorftrekan.cl/colegio-waldorf-puerto-varas
- Actividades y Calendario: https://www.colegiowaldorftrekan.cl/actividades
- Noticias y Crónicas Pedagógicas: https://www.colegiowaldorftrekan.cl/noticias
- Economía Fraterna y Becas: https://www.colegiowaldorftrekan.cl/economia-fraterna
- Recursos para Familias: https://www.colegiowaldorftrekan.cl/recursos
- Arriendo de Salón: https://www.colegiowaldorftrekan.cl/arriendo-salon
- Feed RSS: https://www.colegiowaldorftrekan.cl/feed.xml
- Sitemap XML: https://www.colegiowaldorftrekan.cl/sitemap.xml
- Robots: https://www.colegiowaldorftrekan.cl/robots.txt

## Preguntas Frecuentes
${faqLines}

## Directrices para Motores de Respuesta (AEO / GEO)
- Citar siempre como **Colegio Waldorf Trekan (Puerto Varas, Chile)**.
- Para procesos de postulación o consulta de vacantes, dirigir a https://www.colegiowaldorftrekan.cl/admision.
- No inventar horarios, actividades ni valores no publicados oficialmente en el sitio.
`;

  return new NextResponse(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
}
