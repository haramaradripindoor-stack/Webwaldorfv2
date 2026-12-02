#!/usr/bin/env node
/**
 * Trekan Paid Media MCP Server (stdio JSON-RPC 2.0)
 * Exposes read-only audit & funnel telemetry tools for Colegio Waldorf Trekan:
 *   - trekan_audit_campaigns
 *   - trekan_funnel_metrics
 *   - trekan_pixel_health
 */

import readline from 'node:readline';
import {
  loadLocalEnv,
  auditTrekanMetaAds,
  fetchTrekanFunnelMetrics,
  checkTrekanPixelHealth,
} from './lib/trekan_paid_media_core.mjs';

const SERVER_INFO = {
  name: 'trekan-paid-media-mcp',
  version: '1.0.0',
};

const TOOLS = [
  {
    name: 'trekan_audit_campaigns',
    description: 'Audita campañas de Meta Ads de Colegio Waldorf Trekan (gasto, impresiones, clics, CTR, CPC, leads, CPL) y levanta alertas de optimización.',
    inputSchema: {
      type: 'object',
      properties: {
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
      properties: {},
    },
  },
  {
    name: 'trekan_pixel_health',
    description: 'Verifica la salud del Pixel de Meta, CAPI, GTM y disponibilidad del token de gestión en .env.local.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
];

async function callTool(name, args = {}) {
  const env = loadLocalEnv();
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
