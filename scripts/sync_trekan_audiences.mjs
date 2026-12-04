import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { loadLocalEnv, REPO_ROOT } from './lib/trekan_paid_media_core.mjs';

const GRAPH = 'https://graph.facebook.com/v21.0';

function sha256(val) {
  return crypto.createHash('sha256').update(val).digest('hex');
}

function normEmail(v) {
  const s = String(v || '').trim().toLowerCase();
  return s.includes('@') && s.includes('.') ? s : '';
}

function normPhone(v) {
  let d = String(v || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.length === 9 && d.startsWith('9')) d = `56${d}`;
  else if (d.length === 8) d = `569${d}`;
  return d.length >= 8 ? d : '';
}

function readXlsxContacts(xlsxPaths) {
  if (!xlsxPaths.length) return [];
  const py = `
import json, sys, openpyxl
out = []
for p in sys.argv[1:]:
    wb = openpyxl.load_workbook(p, read_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    if not rows: continue
    hdr = [str(x).strip().lower() for x in rows[0]]
    for r in rows[1:]:
        d = dict(zip(hdr, r))
        out.append({
            "email": d.get("email") or "",
            "phone": d.get("phone") or "",
            "fn": d.get("fn") or "",
            "ln": d.get("ln") or "",
        })
print(json.dumps(out))
`;
  const raw = execFileSync('python3', ['-c', py, ...xlsxPaths], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
  return JSON.parse(raw);
}

async function fetchSupabaseLeads(env) {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return [];
  const res = await fetch(`${url}/rest/v1/leads_admision?select=nombre_apoderado,telefono_apoderado,email_apoderado&limit=2000`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}`);
  const rows = await res.json();
  return rows.map((r) => {
    const parts = String(r.nombre_apoderado || '').trim().split(/\s+/);
    return {
      email: r.email_apoderado || '',
      phone: r.telefono_apoderado || '',
      fn: parts[0] || '',
      ln: parts.slice(1).join(' ') || '',
    };
  });
}

async function graphPost(endpoint, token, body) {
  const res = await fetch(`${GRAPH}/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, access_token: token }),
  });
  const data = await res.json();
  if (data.error) throw new Error(`${endpoint}: ${data.error.message} (code ${data.error.code}, subcode ${data.error.error_subcode || '-'})`);
  return data;
}

async function graphGet(endpoint, token) {
  const sep = endpoint.includes('?') ? '&' : '?';
  const res = await fetch(`${GRAPH}/${endpoint}${sep}access_token=${encodeURIComponent(token)}`);
  const data = await res.json();
  if (data.error) throw new Error(`${endpoint}: ${data.error.message}`);
  return data;
}

async function findOrCreateAudience(adAccountId, token, spec) {
  const existing = await graphGet(`${adAccountId}/customaudiences?fields=id,name,subtype&limit=100`, token);
  const found = (existing.data || []).find((a) => a.name === spec.name);
  if (found) return { id: found.id, created: false };
  const created = await graphPost(`${adAccountId}/customaudiences`, token, spec);
  return { id: created.id, created: true };
}

async function main() {
  const env = loadLocalEnv(REPO_ROOT);
  const token = env.META_MANAGEMENT_TOKEN || env.META_ACCESS_TOKEN;
  const adAccountId = env.META_AD_ACCOUNT_ID || 'act_179839693305358';
  const pixelId = env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID || '1351193506984796';
  const pageId = env.META_PAGE_ID || '593570633832768';
  const igId = env.META_IG_ACTOR_ID || '17841470279792011';

  const xlsxPaths = process.argv.slice(2).filter((p) => fs.existsSync(p));
  const [xlsxContacts, sbContacts] = await Promise.all([
    Promise.resolve(readXlsxContacts(xlsxPaths)),
    fetchSupabaseLeads(env),
  ]);

  const merged = new Map();
  for (const row of [...xlsxContacts, ...sbContacts]) {
    const email = normEmail(row.email);
    const phone = normPhone(row.phone);
    const fn = String(row.fn || '').trim().toLowerCase();
    const ln = String(row.ln || '').trim().toLowerCase();
    const key = email || phone;
    if (!key) continue;
    if (!merged.has(key)) {
      merged.set(key, { email, phone, fn, ln });
    } else {
      const cur = merged.get(key);
      if (!cur.email && email) cur.email = email;
      if (!cur.phone && phone) cur.phone = phone;
      if (!cur.fn && fn) cur.fn = fn;
      if (!cur.ln && ln) cur.ln = ln;
    }
  }

  console.log(`Merged unique contacts: ${merged.size} (XLSX raw: ${xlsxContacts.length}, Supabase: ${sbContacts.length})`);

  // 1. Unified Customer List
  const unifiedAud = await findOrCreateAudience(adAccountId, token, {
    name: '[TREKAN] Base Completa Unificada (2024-2026 + Web)',
    subtype: 'CUSTOM',
    description: 'Unión deduplicada de histórico 2024-2027, prospectos 2026 y CRM web Supabase.',
    customer_file_source: 'USER_PROVIDED_ONLY',
  });

  const payloadRows = [];
  for (const c of merged.values()) {
    payloadRows.push([
      c.email ? sha256(c.email) : '',
      c.phone ? sha256(c.phone) : '',
      c.fn ? sha256(c.fn) : '',
      c.ln ? sha256(c.ln) : '',
      sha256('cl'),
    ]);
  }

  for (let i = 0; i < payloadRows.length; i += 500) {
    const chunk = payloadRows.slice(i, i + 500);
    const upRes = await graphPost(`${unifiedAud.id}/users`, token, {
      payload: {
        schema: ['EMAIL', 'PHONE', 'FN', 'LN', 'COUNTRY'],
        data: chunk,
      },
    });
    console.log(`Uploaded chunk ${i}-${i + chunk.length}:`, JSON.stringify(upRes));
  }

  const results = { unifiedCustomerList: unifiedAud };

  // 2. Website Visitors 180d
  try {
    results.websiteVisitors180d = await findOrCreateAudience(adAccountId, token, {
      name: '[TREKAN] Visitantes Web colegiowaldorftrekan.cl (180d)',
      prefill: true,
      description: 'Todo el tráfico del sitio web medido por Pixel TREKANWEB últimos 180 días.',
      rule: JSON.stringify({
        inclusions: {
          operator: 'or',
          rules: [{
            event_sources: [{ id: pixelId, type: 'pixel' }],
            retention_seconds: 180 * 86400,
            filter: { operator: 'and', filters: [{ field: 'url', operator: 'i_contains', value: 'colegiowaldorftrekan' }] },
          }],
        },
      }),
    });
  } catch (e) {
    results.websiteVisitorsError = e.message;
  }

  // 3. Instagram Engagers 365d
  try {
    results.instagramEngagers365d = await findOrCreateAudience(adAccountId, token, {
      name: '[TREKAN] Engagement Instagram @waldorftrekanpv (365d)',
      prefill: true,
      description: 'Personas que interactuaron con Instagram @waldorftrekanpv últimos 365 días.',
      rule: JSON.stringify({
        inclusions: {
          operator: 'or',
          rules: [{
            event_sources: [{ id: igId, type: 'ig_business' }],
            retention_seconds: 365 * 86400,
            filter: { operator: 'and', filters: [{ field: 'event', operator: 'eq', value: 'ig_account_engaged' }] },
          }],
        },
      }),
    });
  } catch (e) {
    results.instagramEngagersError = e.message;
  }

  // 4. Facebook Page Engagers 365d
  try {
    results.facebookEngagers365d = await findOrCreateAudience(adAccountId, token, {
      name: '[TREKAN] Engagement Facebook Trekan (365d)',
      prefill: true,
      description: 'Personas que interactuaron con la página de Facebook últimos 365 días.',
      rule: JSON.stringify({
        inclusions: {
          operator: 'or',
          rules: [{
            event_sources: [{ id: pageId, type: 'page' }],
            retention_seconds: 365 * 86400,
            filter: { operator: 'and', filters: [{ field: 'event', operator: 'eq', value: 'page_engaged' }] },
          }],
        },
      }),
    });
  } catch (e) {
    results.facebookEngagersError = e.message;
  }

  // 5. Lookalike 3% Chile (from Unified List, fallback to Historical Audience if source needs matching delay)
  for (const originId of [unifiedAud.id, '120250205117240041']) {
    try {
      results.lookalike3pct = await findOrCreateAudience(adAccountId, token, {
        name: '[TREKAN] Público Similar 3% Chile - Familias Trekan',
        subtype: 'LOOKALIKE',
        origin_audience_id: originId,
        lookalike_spec: JSON.stringify({ country: 'CL', ratio: 0.03 }),
      });
      results.lookalikeOrigin = originId;
      break;
    } catch (e) {
      results[`lookalikeError_${originId}`] = e.message;
    }
  }

  console.log('=== AUDIENCE SYNC RESULT ===');
  console.log(JSON.stringify(results, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
