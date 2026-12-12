#!/usr/bin/env node
/**
 * Trekan Paid Media MCP Server (stdio JSON-RPC 2.0)
 * Exposes audit & funnel telemetry tools for Colegio Waldorf Trekan:
 *   - trekan_audit_campaigns (Meta Ads)
 *   - trekan_funnel_metrics (Supabase CRM)
 *   - trekan_pixel_health (Pixel + CAPI + GTM + GA4 + Google Ads readiness)
 *   - trekan_ga4_report (GA4 Data API)
 *   - trekan_ga4_key_events (GA4 Admin API Key Events)
 *   - trekan_google_ads_campaigns (Google Ads GAQL)
 *   - trekan_google_ads_keywords (Google Ads Search Keywords)
 */

import readline from 'node:readline';
import {
  loadLocalEnv,
  auditTrekanMetaAds,
  fetchTrekanFunnelMetrics,
  checkTrekanPixelHealth,
} from './lib/trekan_paid_media_core.mjs';
import {
  fetchTrekanGa4Report,
  fetchTrekanGa4KeyEvents,
  auditTrekanGoogleAds,
  fetchTrekanGoogleAdsKeywords,
} from './lib/trekan_google_mcp.mjs';

const SERVER_INFO = {
  name: 'trekan-paid-media-mcp',
  version: '1.1.0',
};

const CLIENT_ID_SCHEMA = {
  type: 'string',
  description: 'ID de cliente agencia (lee .env.clients/<client_id>.env). Default: trekan (.env.local)',
};

const TOOLS = [
  {
    name: 'trekan_audit_campaigns',
    description: 'Audita campañas de Meta Ads de Colegio Waldorf Trekan o un cliente agencia (gasto, impresiones, clics, CTR, CPC, leads, CPL) y levanta alertas de optimización.',
    inputSchema: {
      type: 'object',
      properties: {
        client_id: CLIENT_ID_SCHEMA,
        date_preset: { type: 'string', description: 'Rango Meta Ads (last_7d, last_30d, maximum). Default: last_30d' },
        max_cpl_clp: { type: 'number', description: 'Umbral máximo de CPL en CLP para alertas. Default: 8000' },
      },
    },
  },
  {
    name: 'trekan_funnel_metrics',
    description: 'Consulta métricas agregadas del embudo de admisión real en Supabase (leads_admision por estado, origen, serie diaria y tasas de conversión, sin PII).',
    inputSchema: {
      type: 'object',
      properties: {
        client_id: CLIENT_ID_SCHEMA,
      },
    },
  },
  {
    name: 'trekan_pixel_health',
    description: 'Verifica la salud del Pixel de Meta, CAPI, GA4 y Google Ads (tokens y configuración en .env.local o .env.clients/<client_id>.env).',
    inputSchema: {
      type: 'object',
      properties: {
        client_id: CLIENT_ID_SCHEMA,
      },
    },
  },
  {
    name: 'trekan_ga4_report',
    description: 'Consulta GA4 Data API: sesiones, usuarios activos, fuentes/medios, eventos clave (generate_lead) y páginas principales.',
    inputSchema: {
      type: 'object',
      properties: {
        client_id: CLIENT_ID_SCHEMA,
        start_date: { type: 'string', description: 'Fecha inicio GA4 (ej. 30daysAgo, 7daysAgo, YYYY-MM-DD). Default: 30daysAgo' },
        end_date: { type: 'string', description: 'Fecha fin GA4 (ej. today, yesterday, YYYY-MM-DD). Default: today' },
        property_id: { type: 'string', description: 'GA4 numeric Property ID (opcional si GA4_PROPERTY_ID está en .env).' },
      },
    },
  },
  {
    name: 'trekan_ga4_key_events',
    description: 'Lista Eventos Clave en GA4 Admin API y verifica si generate_lead está activo (opcionalmente puede crearlo si ensure_generate_lead=true).',
    inputSchema: {
      type: 'object',
      properties: {
        client_id: CLIENT_ID_SCHEMA,
        property_id: { type: 'string', description: 'GA4 numeric Property ID (opcional si GA4_PROPERTY_ID está en .env).' },
        ensure_generate_lead: { type: 'boolean', description: 'Si true, crea generate_lead como Evento Clave si falta. Default: false' },
      },
    },
  },
  {
    name: 'trekan_google_ads_campaigns',
    description: 'Audita campañas de Google Ads (impresiones, clics, CTR, CPC, gasto CLP, conversiones y CPA) vía GAQL.',
    inputSchema: {
      type: 'object',
      properties: {
        client_id: CLIENT_ID_SCHEMA,
        date_range: { type: 'string', description: 'Rango GAQL (TODAY, YESTERDAY, LAST_7_DAYS, LAST_14_DAYS, LAST_30_DAYS, THIS_MONTH). Default: LAST_30_DAYS' },
        customer_id: { type: 'string', description: 'Google Ads Customer ID (opcional si GOOGLE_ADS_CUSTOMER_ID está en .env).' },
        max_cpa_clp: { type: 'number', description: 'Umbral máximo CPA en CLP para alertas. Default: 8000' },
      },
    },
  },
  {
    name: 'trekan_google_ads_keywords',
    description: 'Consulta palabras clave de Google Ads Search (match type, Quality Score, clics, CTR, gasto y conversiones).',
    inputSchema: {
      type: 'object',
      properties: {
        client_id: CLIENT_ID_SCHEMA,
        date_range: { type: 'string', description: 'Rango GAQL (LAST_7_DAYS, LAST_14_DAYS, LAST_30_DAYS, THIS_MONTH). Default: LAST_30_DAYS' },
        customer_id: { type: 'string', description: 'Google Ads Customer ID (opcional si GOOGLE_ADS_CUSTOMER_ID está en .env).' },
      },
    },
  },
];

async function callTool(name, args = {}) {
  const env = loadLocalEnv(undefined, args.client_id);
  switch (name) {
    case 'trekan_audit_campaigns':
      return await auditTrekanMetaAds(env, {
        datePreset: args.date_preset || 'last_30d',
        maxCplClp: args.max_cpl_clp || 8000,
      });
    case 'trekan_funnel_metrics':
      return await fetchTrekanFunnelMetrics(env);
    case 'trekan_pixel_health':
      return await checkTrekanPixelHealth(env);
    case 'trekan_ga4_report':
      return await fetchTrekanGa4Report(env, {
        startDate: args.start_date,
        endDate: args.end_date,
        propertyId: args.property_id,
      });
    case 'trekan_ga4_key_events':
      return await fetchTrekanGa4KeyEvents(env, {
        propertyId: args.property_id,
        ensureGenerateLead: args.ensure_generate_lead,
      });
    case 'trekan_google_ads_campaigns':
      return await auditTrekanGoogleAds(env, {
        dateRange: args.date_range,
        customerId: args.customer_id,
        maxCpaClp: args.max_cpa_clp,
      });
    case 'trekan_google_ads_keywords':
      return await fetchTrekanGoogleAdsKeywords(env, {
        dateRange: args.date_range,
        customerId: args.customer_id,
      });
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }

  const { id, method, params } = req;
  if (id === undefined) return; // Notification

  try {
    if (method === 'initialize') {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      });
    } else if (method === 'tools/list') {
      send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    } else if (method === 'tools/call') {
      const result = await callTool(params?.name, params?.arguments);
      send({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        },
      });
    } else {
      send({
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      });
    }
  } catch (err) {
    send({
      jsonrpc: '2.0',
      id,
      error: { code: -32000, message: err.message },
    });
  }
});
