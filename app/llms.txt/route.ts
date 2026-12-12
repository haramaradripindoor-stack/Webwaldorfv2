import { NextResponse } from 'next/server'
import ADMISION_CONFIG from '@/config/admision'
import { TREKAN_FAQ_SCHEMA_ITEMS } from '@/lib/faq-schema'

export const dynamic = 'force-static'

export async function GET() {
  const faqLines = TREKAN_FAQ_SCHEMA_ITEMS.map(
    (item) => `- **${item.question}** ${item.answer}`
  ).join('\n')

  const body = `# Colegio Waldorf Trekan — Puerto Varas, Chile

> Comunidad educativa independiente inspirada en la pedagogía Waldorf en Parque Ivian, Puerto Varas (Región de Los Lagos, Chile).

## Oferta Académica y ${ADMISION_CONFIG.title}
- Estado: ${ADMISION_CONFIG.statusDescription}
- Niveles: ${ADMISION_CONFIG.coursesRange} (${ADMISION_CONFIG.ageRange})
- Máximo por aula: ${ADMISION_CONFIG.maxStudentsPerClass} estudiantes por curso
- Pantallas: 0% pantallas en los primeros dos septenios
- Ubicación: Las Azaleas 96, Parque Ivian 1, Puerto Varas, Chile
- Contacto Admisión (Ivonne Parada): +56 9 6776 5106 | admision@colegiowaldorftrekan.cl

## Validez Legal (Mineduc)
- Los estudiantes validan sus estudios mediante Exámenes Libres oficiales ante establecimientos designados por el Ministerio de Educación de Chile, obteniendo certificación oficial de curso y nivel equivalente.

## Valores ${ADMISION_CONFIG.activeYear}
- Matrícula: $500.000 CLP (2 cuotas: enero y febrero)
- Escolaridad Básica: $330.000 CLP / mes
- Escolaridad Kínder: $270.000 CLP / mes
- Cuota Materiales anual: $160.000 CLP (2 cuotas: marzo y junio)
- Cuota Incorporación (primera vez): $330.000 CLP
- Aporte Solidario comunitario (voluntario sugerido): $33.000 CLP / mes

## Rutas Principales
- Inicio: https://www.colegiowaldorftrekan.cl/
- Proceso y Valores (${ADMISION_CONFIG.title}): https://www.colegiowaldorftrekan.cl/admision
- Colegio Waldorf en Puerto Varas: https://www.colegiowaldorftrekan.cl/colegio-waldorf-puerto-varas
- Actividades y Ritmo Escolar: https://www.colegiowaldorftrekan.cl/actividades
- Economía Fraterna y Becas: https://www.colegiowaldorftrekan.cl/economia-fraterna
- Recursos para Familias: https://www.colegiowaldorftrekan.cl/recursos
- Noticias y Crónicas: https://www.colegiowaldorftrekan.cl/noticias
- Enlaces Oficiales: https://www.colegiowaldorftrekan.cl/bio

## Preguntas Frecuentes Clave
${faqLines}
`

  return new NextResponse(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  })
}
