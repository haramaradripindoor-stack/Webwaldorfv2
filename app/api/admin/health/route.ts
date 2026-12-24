import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { isTurnstileEnabled } from '@/lib/security/turnstile';

export const dynamic = 'force-dynamic';

type EnvCheck = {
  id: string;
  label: string;
  category: 'Medición & Ads' | 'Infraestructura' | 'Mensajería & CRM';
  configured: boolean;
  note: string;
};

type FileCheck = {
  label: string;
  exists: boolean;
  bytes: number;
};

async function checkRouteLive(baseUrl: string, routePath: string): Promise<{ ok: boolean; bytes: number }> {
  try {
    const res = await fetch(`${baseUrl}${routePath}`, {
      method: 'GET',
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return { ok: false, bytes: 0 };
    const text = await res.text();
    return { ok: true, bytes: Buffer.byteLength(text, 'utf8') };
  } catch {
    return { ok: false, bytes: 0 };
  }
}

async function checkReadinessFiles(reqUrl?: string): Promise<FileCheck[]> {
  const cwd = process.cwd();
  const fileCandidates: Array<{ label: string; paths: string[] }> = [
    { label: 'DESIGN.md', paths: [path.join(cwd, 'DESIGN.md')] },
    { label: '.agents/AGENTS.md', paths: [path.join(cwd, '.agents', 'AGENTS.md'), path.join(cwd, 'AGENTS.md')] },
    { label: 'public/llms.txt', paths: [path.join(cwd, 'public', 'llms.txt')] },
  ];

  const fileResults: FileCheck[] = fileCandidates.map((item) => {
    for (const fullPath of item.paths) {
      try {
        const stat = fs.statSync(fullPath);
        if (stat.isFile()) {
          return { label: item.label, exists: true, bytes: stat.size };
        }
      } catch {
        // try next fallback
      }
    }
    return { label: item.label, exists: false, bytes: 0 };
  });

  // Rutas dinámicas de Next.js App Router (en Vercel serverless no existen como archivos .ts en runtime)
  let origin = 'https://www.colegiowaldorftrekan.cl';
  if (reqUrl) {
    try {
      origin = new URL(reqUrl).origin;
    } catch {
      // keep production fallback
    }
  }

  const [llmsRes, llmsFullRes, robotsRes, sitemapRes] = await Promise.all([
    checkRouteLive(origin, '/llms.txt'),
    checkRouteLive(origin, '/llms-full.txt'),
    checkRouteLive(origin, '/robots.txt'),
    checkRouteLive(origin, '/sitemap.xml'),
  ]);

  return [
    ...fileResults,
    { label: '/llms.txt (ruta activa)', exists: llmsRes.ok, bytes: llmsRes.bytes },
    { label: '/llms-full.txt (ruta activa)', exists: llmsFullRes.ok, bytes: llmsFullRes.bytes },
    { label: '/robots.txt (app/robots.ts)', exists: robotsRes.ok, bytes: robotsRes.bytes },
    { label: '/sitemap.xml (app/sitemap.ts)', exists: sitemapRes.ok, bytes: sitemapRes.bytes },
  ];
}

export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  // Zero-Leak: únicamente booleanos evaluados en servidor. Jamás serializar valores.
  const envChecks: EnvCheck[] = [
    {
      id: 'ga4',
      label: 'GA4 Property ID (API)',
      category: 'Medición & Ads',
      configured: Boolean(process.env.GA4_PROPERTY_ID),
      note: 'Reportes server-side de tráfico y eventos clave',
    },
    {
      id: 'ga4_web',
      label: 'GA4 Web Measurement ID',
      category: 'Medición & Ads',
      configured: Boolean(process.env.NEXT_PUBLIC_GA_ID || process.env.NEXT_PUBLIC_GTM_ID),
      note: process.env.NEXT_PUBLIC_GTM_ID
        ? 'Gestionado vía GTM (gtag.js directo desactivado para evitar doble carga)'
        : 'Etiqueta gtag.js en cliente (usa fallback si no se define env)',
    },
    {
      id: 'gtm',
      label: 'Google Tag Manager',
      category: 'Medición & Ads',
      configured: Boolean(process.env.NEXT_PUBLIC_GTM_ID),
      note: process.env.NEXT_PUBLIC_GTM_ID
        ? 'Contenedor GTM activo (reemplaza gtag.js directo)'
        : 'Opcional si se usa gtag.js directo',
    },
    {
      id: 'turnstile',
      label: 'Turnstile Anti-Spam',
      category: 'Infraestructura',
      configured: isTurnstileEnabled(),
      note: isTurnstileEnabled()
        ? 'Turnstile invisible/managed + Honeypot activos en todos los formularios'
        : process.env.TURNSTILE_SECRET_KEY || process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
          ? 'Configuración incompleta: requiere TURNSTILE_SECRET_KEY y NEXT_PUBLIC_TURNSTILE_SITE_KEY'
          : 'Honeypot activo en formularios; configura Site Key + Secret Key para activar Turnstile',
    },
    {
      id: 'meta_pixel',
      label: 'Meta Pixel ID',
      category: 'Medición & Ads',
      configured: Boolean(process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID),
      note: 'Seguimiento cliente deduplicado con CAPI',
    },
    {
      id: 'meta_capi',
      label: 'Meta CAPI Token',
      category: 'Medición & Ads',
      configured: Boolean(process.env.META_CAPI_ACCESS_TOKEN || process.env.META_ACCESS_TOKEN),
      note: 'Conversión server-side Lead',
    },
    {
      id: 'google_ads',
      label: 'Google Ads Customer ID',
      category: 'Medición & Ads',
      configured: Boolean(process.env.GOOGLE_ADS_CUSTOMER_ID),
      note: 'Solo lectura vía script CLI / MCP (Fase 2)',
    },
    {
      id: 'supabase_public',
      label: 'Supabase URL + Anon',
      category: 'Infraestructura',
      configured: Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ),
      note: 'Auth, CMS y consultas públicas',
    },
    {
      id: 'supabase_admin',
      label: 'Supabase Service Role',
      category: 'Infraestructura',
      configured: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      note: 'API routes admin y webhooks',
    },
    {
      id: 'cohere',
      label: 'Cohere RAG Embeddings',
      category: 'Infraestructura',
      configured: Boolean(process.env.COHERE_API_KEY),
      note: 'Asistente IA y knowledge_chunks',
    },
    {
      id: 'resend',
      label: 'Resend Email API',
      category: 'Mensajería & CRM',
      configured: Boolean(process.env.RESEND_API_KEY),
      note: 'Alertas de admisión y campañas',
    },
    {
      id: 'smtp',
      label: 'Gmail SMTP',
      category: 'Mensajería & CRM',
      configured: Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD),
      note: 'Envío institucional alternativo',
    },
    {
      id: 'baileys',
      label: 'WhatsApp Baileys API',
      category: 'Mensajería & CRM',
      configured: Boolean(process.env.BAILEYS_API_URL),
      note: 'Bienvenida automática (<50ms ack)',
    },
    {
      id: 'n8n',
      label: 'n8n Webhook',
      category: 'Mensajería & CRM',
      configured: Boolean(process.env.N8N_WEBHOOK_URL),
      note: 'Automatización interna de admisión',
    },
    {
      id: 'sheets',
      label: 'Google Sheets Sync',
      category: 'Mensajería & CRM',
      configured: Boolean(process.env.GOOGLE_SHEET_WEBHOOK_URL),
      note: 'Respaldo operativo de planilla',
    },
  ];

  // Resumen agregado sin PII desde Supabase
  let totalLeads = 0;
  let totalNoticias = 0;
  let staleNoticias = 0;
  const originCounts: Record<string, number> = {};
  const statusCounts: Record<string, number> = {};
  const aiReferrerCounts: Record<string, number> = {};
  let hasAiReferrerColumn = false;

  try {
    const { data: leads } = await supabaseAdmin
      .from('leads_admision')
      .select('origen, estado, created_at')
      .order('created_at', { ascending: false })
      .limit(1000);

    if (leads) {
      totalLeads = leads.length;
      for (const row of leads) {
        const orig = (row.origen || 'Sin origen').trim();
        originCounts[orig] = (originCounts[orig] || 0) + 1;
        const est = (row.estado || 'nuevo').trim();
        statusCounts[est] = (statusCounts[est] || 0) + 1;
      }
    }

    // Intentar leer columna opcional ai_referrer sin romper si aún no está migrada
    const { data: aiRows, error: aiErr } = await supabaseAdmin
      .from('leads_admision')
      .select('ai_referrer')
      .not('ai_referrer', 'is', null)
      .limit(1000);

    if (!aiErr && aiRows) {
      hasAiReferrerColumn = true;
      for (const row of aiRows) {
        const host = String((row as { ai_referrer?: string }).ai_referrer || '').trim();
        if (host) aiReferrerCounts[host] = (aiReferrerCounts[host] || 0) + 1;
      }
    }
  } catch {
    // Silencioso en caso de tabla aún no disponible
  }

  try {
    const { data: newsRows } = await supabaseAdmin
      .from('noticias')
      .select('id, published_at, updated_at, last_reviewed_at')
      .limit(500);

    if (newsRows) {
      totalNoticias = newsRows.length;
      const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;
      const now = Date.now();
      staleNoticias = newsRows.filter((n) => {
        const row = n as {
          last_reviewed_at?: string;
          updated_at?: string;
          published_at?: string;
        };
        const ref = row.last_reviewed_at || row.updated_at || row.published_at;
        if (!ref) return true;
        return now - new Date(ref).getTime() > ninetyDaysMs;
      }).length;
    }
  } catch {
    // Silencioso
  }

  // LLM Bot Insights (ai_bot_crawls) + UX Analytics sin Session Replay (analytics_events)
  let botTrackingAvailable = false;
  let totalBotCrawls = 0;
  const botCounts: Record<string, number> = {};
  const botPageCounts: Record<string, number> = {};

  try {
    const sinceIso = new Date(Date.now() - 30 * 86400000).toISOString();
    const { data: botRows, error: botErr } = await supabaseAdmin
      .from('ai_bot_crawls')
      .select('bot_name, path')
      .gte('created_at', sinceIso)
      .order('created_at', { ascending: false })
      .limit(1000);

    if (!botErr && botRows) {
      botTrackingAvailable = true;
      totalBotCrawls = botRows.length;
      for (const r of botRows) {
        const bot = String(r.bot_name || 'Bot');
        const p = String(r.path || '/');
        botCounts[bot] = (botCounts[bot] || 0) + 1;
        botPageCounts[p] = (botPageCounts[p] || 0) + 1;
      }
    }
  } catch {
    // Tabla opcional
  }

  let uxTrackingAvailable = false;
  const topPages: Record<string, number> = {};
  const scrollMilestones: Record<string, number> = { '25': 0, '50': 0, '75': 0, '100': 0 };
  const ctaClicks: Record<string, number> = {};
  const viewportBuckets: Record<string, number> = { '<700px': 0, '700-900px': 0, '>900px': 0 };

  try {
    const sinceIso = new Date(Date.now() - 30 * 86400000).toISOString();
    const { data: uxRows, error: uxErr } = await supabaseAdmin
      .from('analytics_events')
      .select('event_type, path, label, scroll_depth, viewport_height')
      .gte('created_at', sinceIso)
      .order('created_at', { ascending: false })
      .limit(1500);

    if (!uxErr && uxRows) {
      uxTrackingAvailable = true;
      for (const ev of uxRows) {
        const p = String(ev.path || '/');
        if (ev.event_type === 'page_engagement') {
          topPages[p] = (topPages[p] || 0) + 1;
          const vh = Number(ev.viewport_height || 0);
          if (vh > 0) {
            if (vh < 700) viewportBuckets['<700px'] += 1;
            else if (vh <= 900) viewportBuckets['700-900px'] += 1;
            else viewportBuckets['>900px'] += 1;
          }
        } else if (ev.event_type === 'scroll_depth' && ev.scroll_depth) {
          const k = String(ev.scroll_depth);
          if (k in scrollMilestones) scrollMilestones[k] += 1;
        } else if (ev.event_type === 'cta_click') {
          const lbl = String(ev.label || 'cta');
          ctaClicks[lbl] = (ctaClicks[lbl] || 0) + 1;
        }
      }
    }
  } catch {
    // Tabla opcional
  }

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    envChecks,
    readinessFiles: await checkReadinessFiles(req.url),
    metrics: {
      totalLeads,
      totalNoticias,
      staleNoticias,
      originCounts,
      statusCounts,
      aiReferrerCounts,
      hasAiReferrerColumn,
    },
    botInsights: {
      available: botTrackingAvailable,
      totalCrawls30d: totalBotCrawls,
      botCounts,
      botPageCounts,
    },
    uxAnalytics: {
      available: uxTrackingAvailable,
      topPages,
      scrollMilestones,
      ctaClicks,
      viewportBuckets,
    },
    paidMediaConnected: Boolean(
      process.env.GA4_PROPERTY_ID &&
        (process.env.GOOGLE_ADS_CUSTOMER_ID || process.env.META_ACCESS_TOKEN)
    ),
  });
}
