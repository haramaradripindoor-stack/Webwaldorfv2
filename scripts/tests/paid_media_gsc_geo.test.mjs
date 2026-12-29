import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fetchTrekanSearchConsoleQueries } from '../lib/trekan_google_mcp.mjs';
import {
  resolveGeoClientConfig,
  extractCompetitorMentions,
  loadLatestGeoBaseline,
  loadLatestGeoBaselineFromSupabase,
  saveGeoBaselineToSupabase,
} from '../lib/paid_media_geo_audit.mjs';
import { buildMarkdownReport } from '../lib/paid_media_report_builder.mjs';

test('fetchTrekanSearchConsoleQueries handles missing site and credentials cleanly', async () => {
  const noSite = await fetchTrekanSearchConsoleQueries({ CLIENT_ID: 'cliente_demo' });
  assert.equal(noSite.ok, false);
  assert.equal(noSite.code, 'GSC_MISSING_SITE');

  const noCreds = await fetchTrekanSearchConsoleQueries({
    CLIENT_ID: 'cliente_demo',
    SITE_URL: 'https://ejemplo.cl',
  });
  assert.equal(noCreds.ok, false);
  assert.equal(noCreds.code, 'GSC_MISSING_CREDENTIALS');
});

test('extractCompetitorMentions tracks explicit COMPETITOR_ALIASES without counting own brand', () => {
  const cfg = resolveGeoClientConfig({
    CLIENT_ID: 'trekan',
    COMPETITOR_ALIASES: 'Colegio Alemán Puerto Varas, Colegio Puerto Varas, Colegio Waldorf Trekan',
  });
  const replies = [
    'Opciones en la zona: Colegio Waldorf Trekan, Colegio Alemán Puerto Varas y Colegio Puerto Varas.',
    'También se menciona Colegio Alemán Puerto Varas como alternativa consolidada.',
  ];
  const competitors = extractCompetitorMentions(replies, cfg);
  assert.equal(competitors.length, 2);
  assert.equal(competitors[0].name, 'Colegio Alemán Puerto Varas');
  assert.equal(competitors[0].mentions, 2);
  assert.equal(competitors[0].share_of_voice_pct, 100);
  assert.equal(competitors[1].name, 'Colegio Puerto Varas');
  assert.equal(competitors[1].mentions, 1);
  assert.equal(competitors[1].share_of_voice_pct, 50);
  assert.equal(competitors[0].source, 'COMPETITOR_ALIASES');
});

test('extractCompetitorMentions auto-detects named schools excluding own brand and generic words', () => {
  const cfg = resolveGeoClientConfig({ CLIENT_ID: 'trekan' });
  const replies = [
    'Puedes evaluar Colegio Waldorf Trekan, Colegio Germania y un Colegio alternativo.',
    'Colegio Germania y Escuela Bosque Austral aparecen en comentarios locales.',
  ];
  const competitors = extractCompetitorMentions(replies, cfg);
  const names = competitors.map((c) => c.name);
  assert.ok(names.includes('Colegio Germania'));
  assert.ok(names.includes('Escuela Bosque Austral'));
  assert.ok(!names.some((n) => /trekan/i.test(n)));
  assert.equal(competitors.find((c) => c.name === 'Colegio Germania').mentions, 2);
  assert.equal(competitors.find((c) => c.name === 'Colegio Germania').source, 'auto_llm');
});

test('loadLatestGeoBaseline reads valid cache and ignores corrupt or missing files', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'geo-base-test-'));
  try {
    assert.equal(loadLatestGeoBaseline('missing', tmpDir), null);
    const baselineDir = path.join(tmpDir, 'geo_baselines');
    fs.mkdirSync(baselineDir, { recursive: true });
    fs.writeFileSync(
      path.join(baselineDir, 'demo_latest.json'),
      JSON.stringify({
        brand_name: 'Demo',
        overall_share_of_voice_pct: 40,
        competitors: [{ name: 'Rival A', mentions: 3, share_of_voice_pct: 60, source: 'auto_llm' }],
      }),
      'utf8'
    );
    const loaded = loadLatestGeoBaseline('demo', tmpDir);
    assert.equal(loaded.overall_share_of_voice_pct, 40);
    assert.equal(loaded.competitors[0].name, 'Rival A');

    fs.writeFileSync(path.join(baselineDir, 'bad_latest.json'), '{not-json', 'utf8');
    assert.equal(loadLatestGeoBaseline('bad', tmpDir), null);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('buildMarkdownReport renders Search Console and competitor sections', () => {
  const md = buildMarkdownReport({
    client: 'trekan',
    today: '2026-12-29',
    days: 7,
    maxCpl: 8000,
    metaAudit: { ok: false, code: 'SKIPPED', error: 'test' },
    googleAdsAudit: { ok: false, code: 'SKIPPED', error: 'test' },
    ga4Report: { ok: false, code: 'SKIPPED', error: 'test' },
    gscReport: {
      ok: true,
      site_url: 'sc-domain:colegiowaldorftrekan.cl',
      start_date: '2026-12-20',
      end_date: '2026-12-27',
      total_clicks: 42,
      total_impressions: 510,
      queries: [
        {
          query: 'colegio waldorf puerto varas',
          clicks: 42,
          impressions: 510,
          ctr_pct: 8.24,
          position: 2.1,
          diagnostico: '-',
        },
      ],
    },
    funnel: { ok: false, skipped: true },
    geoAudit: { skipped: true, reason: 'test' },
    geoBenchmark: null,
    geoCompetitorSummary: {
      brandName: 'Colegio Waldorf Trekan',
      measuredAt: '2026-12-29T12:00:00Z',
      overallSovPct: 50,
      competitors: [
        { name: 'Colegio Alemán Puerto Varas', mentions: 4, share_of_voice_pct: 80, source: 'auto_llm' },
      ],
    },
    allAlerts: [],
    kpiMetrics: [{ metrica: 'Fecha', valor: '2026-12-29' }],
  });

  assert.match(md, /## 6\. Lo Más Buscado \(Google Search Console\)/);
  assert.match(md, /colegio waldorf puerto varas/);
  assert.match(md, /### Competencia & Menciones en IA/);
  assert.match(md, /Colegio Alemán Puerto Varas/);
});

test('saveGeoBaselineToSupabase and loadLatestGeoBaselineFromSupabase handle REST round-trip and missing env', async () => {
  const skipped = await saveGeoBaselineToSupabase({}, { client: 'demo' });
  assert.equal(skipped.ok, false);
  assert.equal(skipped.skipped, true);
  assert.equal(await loadLatestGeoBaselineFromSupabase({}, 'demo'), null);

  let savedBody = null;
  let savedUrl = '';
  const fakeEnv = {
    NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'test-service-key',
  };
  const fakeFetch = async (url, init = {}) => {
    if (init.method === 'POST') {
      savedUrl = url;
      savedBody = JSON.parse(init.body);
      return { ok: true, status: 201 };
    }
    return {
      ok: true,
      status: 200,
      json: async () => [
        {
          client_id: 'trekan',
          brand_name: 'Colegio Waldorf Trekan',
          site_url: 'https://www.colegiowaldorftrekan.cl',
          measured_at: '2026-12-29T20:00:00Z',
          prompts_count: 10,
          successful_calls: 20,
          mentions_count: 8,
          overall_share_of_voice_pct: '40.00',
          previous_sov_pct: '35.00',
          delta_pct: '5.00',
          by_provider: [],
          competitors: [{ name: 'Colegio Germania', mentions: 6, share_of_voice_pct: 30, source: 'auto_llm' }],
        },
      ],
    };
  };

  const saveRes = await saveGeoBaselineToSupabase(
    fakeEnv,
    { client: 'trekan', brand_name: 'Colegio Waldorf Trekan', overall_share_of_voice_pct: 40, competitors: [] },
    fakeFetch
  );
  assert.equal(saveRes.ok, true);
  assert.match(savedUrl, /\/rest\/v1\/geo_baselines\?on_conflict=client_id$/);
  assert.equal(savedBody.client_id, 'trekan');

  const loaded = await loadLatestGeoBaselineFromSupabase(fakeEnv, 'trekan', fakeFetch);
  assert.equal(loaded.overall_share_of_voice_pct, 40);
  assert.equal(loaded.previous_sov_pct, 35);
  assert.equal(loaded.delta_pct, 5);
  assert.equal(loaded.competitors[0].name, 'Colegio Germania');
});
