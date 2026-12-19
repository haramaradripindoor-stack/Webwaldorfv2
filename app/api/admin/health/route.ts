import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { supabaseAdmin } from '@/lib/supabase-admin';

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

function checkReadinessFiles(): FileCheck[] {
  const cwd = process.cwd();
  const candidates: Array<{ label: string; fullPath: string }> = [
    { label: 'DESIGN.md', fullPath: path.join(cwd, 'DESIGN.md') },
    { label: 'AGENTS.md', fullPath: path.join(cwd, 'AGENTS.md') },
    { label: 'public/llms.txt', fullPath: path.join(cwd, 'public', 'llms.txt') },
    { label: 'app/llms.txt/route.ts', fullPath: path.join(cwd, 'app', 'llms.txt', 'route.ts') },
    { label: 'public/llms-full.txt', fullPath: path.join(cwd, 'public', 'llms-full.txt') },
    { label: 'public/robots.txt', fullPath: path.join(cwd, 'public', 'robots.txt') },
  ];

  return candidates.map((item) => {
    try {
      const stat = fs.statSync(item.fullPath);
      return { label: item.label, exists: stat.isFile(), bytes: stat.size };
    } catch {
      return { label: item.label, exists: false, bytes: 0 };
    }
  });
}

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  // Zero-Leak: únicamente booleanos evaluados en servidor. Jamás serializar valores.
  const envChecks: EnvCheck[] = [
    {
      id: 'ga4',
      label: 'GA4 Property ID',
      category: 'Medición & Ads',
      configured: Boolean(process.env.GA4_PROPERTY_ID),
      note: 'Reportes de tráfico y eventos clave',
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
      .select('id, published_at, updated_at')
      .limit(500);

    if (newsRows) {
      totalNoticias = newsRows.length;
      const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;
      const now = Date.now();
      staleNoticias = newsRows.filter((n) => {
        const ref = (n as { updated_at?: string; published_at?: string }).updated_at || n.published_at;
        if (!ref) return true;
        return now - new Date(ref).getTime() > ninetyDaysMs;
      }).length;
    }
  } catch {
    // Silencioso
  }

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    envChecks,
    readinessFiles: checkReadinessFiles(),
    metrics: {
      totalLeads,
      totalNoticias,
      staleNoticias,
      originCounts,
      statusCounts,
      aiReferrerCounts,
      hasAiReferrerColumn,
    },
    paidMediaConnected: Boolean(
      process.env.GA4_PROPERTY_ID &&
        (process.env.GOOGLE_ADS_CUSTOMER_ID || process.env.META_ACCESS_TOKEN)
    ),
  });
}
