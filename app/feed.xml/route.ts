import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { getMarkdownPosts } from '@/lib/markdown'

export const revalidate = 300

const SITE_URL = 'https://colegiowaldorftrekan.cl'

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export async function GET() {
  let items: Array<{
    slug: string
    title: string
    excerpt?: string
    published_at?: string
    author?: string
  }> = []

  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from('noticias')
      .select('slug, title, excerpt, published_at, author')
      .order('published_at', { ascending: false })
      .limit(20)

    if (data && data.length > 0) {
      items = data
    }
  } catch {
    // Fallback to local markdown posts
  }

  if (items.length === 0) {
    items = getMarkdownPosts('_noticias')
      .slice(0, 20)
      .map((p) => ({
        slug: p.slug,
        title: p.title || p.slug,
        excerpt: p.excerpt || '',
        published_at: p.published_at || p.date,
        author: p.author || 'Equipo Pedagógico Trekan',
      }))
  }

  const rssItems = items
    .map((item) => {
      const link = `${SITE_URL}/noticias/${item.slug}`
      const pubDate = item.published_at
        ? new Date(item.published_at).toUTCString()
        : new Date().toUTCString()
      return `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(item.excerpt || item.title)}</description>
      <author>${escapeXml(item.author || 'Equipo Pedagógico Trekan')}</author>
    </item>`
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Colegio Waldorf Trekan — Noticias y Crónicas</title>
    <link>${SITE_URL}</link>
    <description>Noticias, hitos pedagógicos y comunidad del Colegio Waldorf Trekan en Puerto Varas, Chile.</description>
    <language>es-CL</language>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
${rssItems}
  </channel>
</rss>`

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  })
}
