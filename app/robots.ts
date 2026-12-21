import { MetadataRoute } from 'next'

const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'ClaudeBot',
  'Google-Extended',
  'Applebot-Extended',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/postular', '/login', '/darse-de-baja', '/*.mp4$', '/*.webm$'],
      },
      ...AI_CRAWLERS.map((bot) => ({
        userAgent: bot,
        allow: ['/', '/llms.txt', '/noticias/', '/actividades/', '/admision', '/recursos'],
        disallow: ['/admin/', '/postular', '/login', '/darse-de-baja'],
      })),
      {
        userAgent: 'Googlebot-Video',
        disallow: ['/imagenes-web/', '/assets/'],
      },
    ],
    sitemap: 'https://www.colegiowaldorftrekan.cl/sitemap.xml',
  }
}
