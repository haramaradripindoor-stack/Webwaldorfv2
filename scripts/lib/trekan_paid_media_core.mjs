import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const REPO_ROOT = path.resolve(__dirname, '..', '..');

export const DEFAULT_AD_ACCOUNT_ID = 'act_179839693305358';
export const DEFAULT_PIXEL_ID = '1351193506984796';
const GRAPH_API_VERSION = 'v21.0';

/**
 * Loads key=value pairs from .env.local without overwriting existing process.env vars.
 */
export function loadLocalEnv(repoRoot = REPO_ROOT) {
  const envPath = path.join(repoRoot, '.env.local');
  const loaded = { ...process.env };
  if (!fs.existsSync(envPath)) return loaded;

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (!(key in loaded)) {
      loaded[key] = val;
    }
  }
  return loaded;
}

/**
 * Queries leads_admision in Supabase and returns aggregated funnel metrics (no PII).
 */
export async function fetchTrekanFunnelMetrics(env = loadLocalEnv()) {
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return { ok: false, error: 'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY' };
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const { data, error } = await supabase
    .from('leads_admision')
    .select('id, estado, origen, curso_postula, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    return { ok: false, error: error.message };
  }

  const rows = data || [];
  const byStatus = {};
  const byOrigin = {};
  const byDay = {};

  for (const row of rows) {
    const estado = row.estado || 'sin_estado';
    const origen = row.origen || 'Desconocido';
    const day = row.created_at ? String(row.created_at).slice(0, 10) : 'sin_fecha';

    byStatus[estado] = (byStatus[estado] || 0) + 1;
    byOrigin[origen] = (byOrigin[origen] || 0) + 1;

    if (!byDay[day]) {
      byDay[day] = { fecha: day, total_leads: 0, nuevos: 0, entrevistas: 0, evaluaciones: 0, matriculados: 0 };
    }
    byDay[day].total_leads += 1;
    if (estado === 'nuevo') byDay[day].nuevos += 1;
    if (estado === 'entrevista') byDay[day].entrevistas += 1;
    if (estado === 'evaluacion') byDay[day].evaluaciones += 1;
    if (estado === 'matriculado') byDay[day].matriculados += 1;
  }

  const total = rows.length;
  const matriculados = byStatus.matriculado || 0;
  const entrevistas = byStatus.entrevista || 0;

  return {
    ok: true,
    total_leads: total,
    by_status: byStatus,
    by_origin: byOrigin,
    daily_series: Object.values(byDay).sort((a, b) => a.fecha.localeCompare(b.fecha)),
    conversion_rates: {
      lead_to_entrevista_pct: total > 0 ? Number(((entrevistas / total) * 100).toFixed(2)) : 0,
      lead_to_matriculado_pct: total > 0 ? Number(((matriculados / total) * 100).toFixed(2)) : 0,
    },
  };
}

function extractLeadActions(actions = [], costPerAction = []) {
  const leadAction = actions.find((a) => a.action_type === 'lead' || a.action_type === 'onsite_conversion.lead_grouped');
  const leadCost = costPerAction.find((a) => a.action_type === 'lead' || a.action_type === 'onsite_conversion.lead_grouped');
  return {
    leads: leadAction ? Number(leadAction.value) : 0,
    cpl: leadCost ? Number(leadCost.value) : 0,
  };
}

/**
 * Audits Meta Ads campaigns & insights for Trekan and emits actionable alerts.
 */
export async function auditTrekanMetaAds(env = loadLocalEnv(), options = {}) {
  const adAccountId = env.META_AD_ACCOUNT_ID || DEFAULT_AD_ACCOUNT_ID;
  const token = options.token || env.META_MANAGEMENT_TOKEN || env.META_ACCESS_TOKEN;
  const datePreset = options.datePreset || 'last_30d';
  const maxCplClp = options.maxCplClp || 8000;

  if (!token) {
    return {
      ok: false,
      code: 'MISSING_TOKEN',
      error: 'No META_MANAGEMENT_TOKEN or META_ACCESS_TOKEN configured in .env.local',
      action_required: 'Generate a permanent System User token with ads_read + ads_management in Meta Business Manager.',
    };
  }

  const fields = 'id,name,status,effective_status,objective,daily_budget,start_time,stop_time';
  const insightFields = 'campaign_id,campaign_name,spend,impressions,clicks,ctr,cpc,frequency,actions,cost_per_action_type';

  const [campRes, insRes] = await Promise.all([
    fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${adAccountId}/campaigns?fields=${fields}&limit=25&access_token=${encodeURIComponent(token)}`),
    fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${adAccountId}/insights?level=campaign&date_preset=${datePreset}&fields=${insightFields}&limit=25&access_token=${encodeURIComponent(token)}`),
  ]);

  const [campJson, insJson] = await Promise.all([campRes.json(), insRes.json()]);

  if (campJson.error) {
    return {
      ok: false,
      code: campJson.error.code === 190 ? 'TOKEN_EXPIRED' : 'GRAPH_API_ERROR',
      error: campJson.error.message,
      action_required: 'Regenerate a non-expiring System User Token in Meta Business Manager (ads_read, ads_management) and update META_MANAGEMENT_TOKEN in .env.local.',
    };
  }

  const campaigns = campJson.data || [];
  const insights = insJson.data || [];
  const insightMap = new Map(insights.map((row) => [row.campaign_id, row]));

  const rows = campaigns.map((c) => {
    const ins = insightMap.get(c.id) || {};
    const { leads, cpl } = extractLeadActions(ins.actions, ins.cost_per_action_type);
    const spend = Number(ins.spend || 0);
    const ctr = Number(ins.ctr || 0);
    const frequency = Number(ins.frequency || 0);

    const alerts = [];
    if (c.effective_status === 'ACTIVE' && spend > 0 && ctr < 1.0) alerts.push('LOW_CTR (<1%)');
    if (c.effective_status === 'ACTIVE' && leads > 0 && cpl > maxCplClp) alerts.push(`HIGH_CPL (>${maxCplClp} CLP)`);
    if (c.effective_status === 'ACTIVE' && spend >= maxCplClp * 2 && leads === 0) alerts.push('SPEND_NO_LEADS (>=2x target CPL)');
    if (frequency >= 3.5) alerts.push('AD_FATIGUE (frequency >= 3.5)');

    return {
      campaign_id: c.id,
      campaign_name: c.name,
      status: c.effective_status || c.status,
      objective: c.objective,
      daily_budget: c.daily_budget ? Number(c.daily_budget) : 0,
      spend,
      impressions: Number(ins.impressions || 0),
      clicks: Number(ins.clicks || 0),
      ctr,
      cpc: Number(ins.cpc || 0),
      frequency,
      leads,
      cpl,
      alerts,
    };
  });

  return {
    ok: true,
    ad_account_id: adAccountId,
    date_preset: datePreset,
    campaigns: rows,
    alerts_summary: rows.filter((r) => r.alerts.length > 0).map((r) => ({ campaign_name: r.campaign_name, alerts: r.alerts })),
  };
}

import { inspectGoogleMcpConfig } from './trekan_google_mcp.mjs';

/**
 * Checks Pixel / CAPI / GA4 / Google Ads MCP configuration health and queries Meta pixel metadata when token supports it.
 */
export async function checkTrekanPixelHealth(env = loadLocalEnv()) {
  const pixelId = env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID || DEFAULT_PIXEL_ID;
  const capiTokenSet = Boolean(env.META_CAPI_ACCESS_TOKEN);
  const mgmtToken = env.META_MANAGEMENT_TOKEN || env.META_ACCESS_TOKEN;

  const status = {
    pixel_id: pixelId,
    gtm_id: env.NEXT_PUBLIC_GTM_ID || 'GTM-NWT7GVSD',
    capi_token_configured: capiTokenSet,
    management_token_configured: Boolean(mgmtToken),
    pixel_api_check: null,
    google: inspectGoogleMcpConfig(env),
  };

  if (mgmtToken) {
    try {
      const res = await fetch(
        `https://graph.facebook.com/${GRAPH_API_VERSION}/${pixelId}?fields=id,name,last_fired_time,is_unavailable&access_token=${encodeURIComponent(mgmtToken)}`
      );
      status.pixel_api_check = await res.json();
    } catch (err) {
      status.pixel_api_check = { error: err.message };
    }
  }

  return status;
}
