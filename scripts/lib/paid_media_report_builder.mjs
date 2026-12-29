import fs from 'node:fs';
import path from 'node:path';
import * as XLSX from 'xlsx';
import {
  REPO_ROOT,
  fetchTrekanFunnelMetrics,
  auditTrekanMetaAds,
} from './trekan_paid_media_core.mjs';
import {
  fetchTrekanGa4Report,
  auditTrekanGoogleAds,
  fetchTrekanSearchConsoleQueries,
} from './trekan_google_mcp.mjs';
import {
  resolveGeoClientConfig,
  runTechnicalGeoAudit,
  runGeoLlmBenchmark,
  loadLatestGeoBaseline,
  loadLatestGeoBaselineFromSupabase,
} from './paid_media_geo_audit.mjs';

export const RANGE_MAP = {
  7: { meta: 'last_7d', google: 'LAST_7_DAYS', ga4: '7daysAgo' },
  14: { meta: 'last_14d', google: 'LAST_14_DAYS', ga4: '14daysAgo' },
  30: { meta: 'last_30d', google: 'LAST_30_DAYS', ga4: '30daysAgo' },
};

export function normalizeReportDays(value) {
  const days = Number(value);
  return RANGE_MAP[days] ? days : 30;
}

export function collectAlerts(metaAudit, googleAdsAudit) {
  const alerts = [];
  for (const item of metaAudit?.alerts_summary || []) {
    alerts.push({ canal: 'Meta Ads', campana: item.campaign_name, alertas: item.alerts.join(', ') });
  }
  for (const item of googleAdsAudit?.alerts_summary || []) {
    alerts.push({ canal: 'Google Ads', campana: item.campaign_name, alertas: item.alerts.join(', ') });
  }
  return alerts;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildMarkdownReport({
  client,
  today,
  days,
  maxCpl,
  metaAudit,
  googleAdsAudit,
  ga4Report,
  gscReport,
  funnel,
  geoAudit,
  geoBenchmark,
  geoCompetitorSummary,
  allAlerts,
  kpiMetrics,
}) {
  const lines = [
    `# Informe Paid Media — ${client} (${today})`,
    '',
    `- **Ventana analizada:** últimos **${days} días** | **Umbral alerta CPL/CPA:** \`$${maxCpl.toLocaleString('es-CL')} CLP\``,
    `- **Fuentes:** Meta Ads (${metaAudit.ok ? 'OK' : metaAudit.code}) · Google Ads (${googleAdsAudit.ok ? 'OK' : googleAdsAudit.code}) · GA4 (${ga4Report.ok ? 'OK' : ga4Report.code}) · CRM Supabase (${funnel.ok ? 'OK' : funnel.skipped ? 'No configurado' : 'Error'})`,
    '',
    '## 1. Resumen Ejecutivo',
    '',
    '| Métrica | Valor |',
    '| :--- | :--- |',
    ...kpiMetrics.map((m) => `| ${m.metrica} | ${m.valor} |`),
    '',
    '## 2. Alertas de Optimización',
    '',
  ];

  if (allAlerts.length === 0) {
    lines.push('Sin alertas activas en campañas habilitadas.');
  } else {
    lines.push('| Canal | Campaña | Alertas |', '| :--- | :--- | :--- |');
    for (const a of allAlerts) {
      lines.push(`| ${a.canal} | ${a.campana} | ${a.alertas} |`);
    }
  }

  lines.push('', '## 3. Meta Ads (Campañas)', '');
  if (!metaAudit.ok) {
    lines.push(`Estado: \`${metaAudit.code}\` — ${metaAudit.error}`);
  } else if (metaAudit.campaigns.length === 0) {
    lines.push('Sin campañas registradas en la cuenta.');
  } else {
    lines.push('| Campaña | Estado | Gasto (CLP) | Impresiones | Clics | CTR % | Leads | CPL (CLP) |', '| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |');
    for (const c of metaAudit.campaigns) {
      lines.push(`| ${c.campaign_name} | ${c.status} | $${c.spend.toLocaleString('es-CL')} | ${c.impressions} | ${c.clicks} | ${c.ctr}% | ${c.leads} | $${c.cpl.toLocaleString('es-CL')} |`);
    }
  }

  lines.push('', '## 4. Google Ads (Campañas)', '');
  if (!googleAdsAudit.ok) {
    lines.push(`Estado: \`${googleAdsAudit.code}\` — ${googleAdsAudit.action_required || googleAdsAudit.error}`);
  } else if (googleAdsAudit.campaigns.length === 0) {
    lines.push('Sin campañas con gasto o activas en el rango.');
  } else {
    lines.push('| Campaña | Canal | Estado | Gasto (CLP) | Clics | CTR % | Conv. | CPA (CLP) |', '| :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: |');
    for (const c of googleAdsAudit.campaigns) {
      lines.push(`| ${c.campaign_name} | ${c.channel} | ${c.status} | $${c.spend_clp.toLocaleString('es-CL')} | ${c.clicks} | ${c.ctr_pct}% | ${c.conversions} | $${c.cpa_clp.toLocaleString('es-CL')} |`);
    }
  }

  lines.push('', '## 5. GA4 — Top Fuentes / Medios', '');
  if (!ga4Report.ok) {
    lines.push(`Estado: \`${ga4Report.code}\` — ${ga4Report.action_required || ga4Report.error}`);
  } else {
    lines.push('| Fuente / Medio | Sesiones | Usuarios Activos | Eventos Clave | Conv. % |', '| :--- | ---: | ---: | ---: | ---: |');
    for (const s of ga4Report.sources || []) {
      const convPct = s.sessions > 0 ? ((s.keyEvents / s.sessions) * 100).toFixed(2) : '0.00';
      lines.push(`| ${s.sessionSourceMedium} | ${s.sessions} | ${s.activeUsers} | ${s.keyEvents} | ${convPct}% |`);
    }
  }

  lines.push('', '## 6. Lo Más Buscado (Google Search Console)', '');
  if (!gscReport || gscReport.skipped) {
    lines.push('Estado: No ejecutado en modo alertas.');
  } else if (!gscReport.ok) {
    lines.push(`Estado: \`${gscReport.code}\` — ${gscReport.action_required || gscReport.error}`);
  } else if ((gscReport.queries || []).length === 0) {
    lines.push(`Sin consultas devueltas para \`${gscReport.site_url}\` (${gscReport.start_date} → ${gscReport.end_date}).`);
  } else {
    lines.push(
      `- **Propiedad:** \`${gscReport.site_url}\` · **Rango:** ${gscReport.start_date} → ${gscReport.end_date} · **Clics:** ${gscReport.total_clicks} · **Impresiones:** ${gscReport.total_impressions}`,
      '',
      '| Consulta | Clics | Impresiones | CTR % | Pos. Promedio | Diagnóstico |',
      '| :--- | ---: | ---: | ---: | ---: | :--- |',
      ...gscReport.queries.slice(0, 20).map(
        (q) => `| ${q.query} | ${q.clicks} | ${q.impressions} | ${q.ctr_pct}% | ${q.position} | ${q.diagnostico} |`
      )
    );
  }

  lines.push('', '## 7. Auditoría Técnica SEO/GEO & Visibilidad IA', '');
  if (!geoAudit || geoAudit.skipped) {
    lines.push(`Estado: ${geoAudit?.reason || 'Sin SITE_URL configurado para auditar.'}`);
  } else if (!geoAudit.ok) {
    lines.push(`Estado: \`${geoAudit.code}\` — ${geoAudit.error}`);
  } else {
    lines.push(
      `- **Dominio auditado:** ${geoAudit.site_url} · **Score Técnico SEO/GEO:** **${geoAudit.score_pct}%** (\`${geoAudit.counts.pass}\` PASS / \`${geoAudit.counts.warn}\` WARN / \`${geoAudit.counts.fail}\` FAIL)`,
      `- **Sesiones referidas desde IA (GA4):** **${geoAudit.ai_sessions_total}**`,
      '',
      '| Categoría | Chequeo | Estado | Detalle | URL |',
      '| :--- | :--- | :--- | :--- | :--- |',
      ...geoAudit.checks.map((c) => `| ${c.categoria} | ${c.item} | ${c.estado} | ${c.detalle} | ${c.url} |`)
    );
  }

  if (geoBenchmark) {
    lines.push('', '### Benchmark Multi-LLM (Share of Voice IA)', '');
    if (!geoBenchmark.ok) {
      lines.push(`Estado: \`${geoBenchmark.code}\` — ${geoBenchmark.reason || 'Sin respuestas exitosas'}`);
    } else {
      const deltaLabel =
        geoBenchmark.baseline?.delta_pct !== null && geoBenchmark.baseline?.delta_pct !== undefined
          ? `${geoBenchmark.baseline.delta_pct >= 0 ? '+' : ''}${geoBenchmark.baseline.delta_pct}% vs baseline (${geoBenchmark.baseline.previous_sov_pct}%)`
          : 'Primer baseline guardado';
      lines.push(
        `- **Marca evaluada:** ${geoBenchmark.brand_name} · **Share of Voice Global:** **${geoBenchmark.overall_share_of_voice_pct}%** (${geoBenchmark.mentions_count}/${geoBenchmark.successful_calls} respuestas) · **Delta:** ${deltaLabel}`,
        '',
        '| Proveedor / Modelo | Prompts OK | Menciones | Share of Voice % |',
        '| :--- | ---: | ---: | ---: |',
        ...geoBenchmark.by_provider.map(
          (p) => `| ${p.provider} (${p.modelo_usado}) | ${p.prompts_ok}/${p.prompts_total} | ${p.menciones} | ${p.share_of_voice_pct}% |`
        )
      );
    }
  }

  if (geoCompetitorSummary && geoCompetitorSummary.competitors.length > 0) {
    lines.push('', '### Competencia & Menciones en IA', '');
    lines.push(
      `- **Marca propia (${geoCompetitorSummary.brandName}):** ${geoCompetitorSummary.overallSovPct}% Share of Voice · **Medición:** ${geoCompetitorSummary.measuredAt || today}`,
      '',
      '| Competidor / Referente | Menciones | Share of Voice % | Origen |',
      '| :--- | ---: | ---: | :--- |',
      ...geoCompetitorSummary.competitors.map(
        (c) => `| ${c.name} | ${c.mentions} | ${c.share_of_voice_pct}% | ${c.source} |`
      )
    );
  }

  return lines.join('\n') + '\n';
}

function buildWorkbook({
  kpiSummary,
  alertRows,
  metaAudit,
  googleAdsAudit,
  ga4Report,
  gscReport,
  funnel,
  geoAudit,
  geoBenchmark,
  geoCompetitorSummary,
}) {
  const metaRows = metaAudit.ok
    ? metaAudit.campaigns.map((c) => ({
        campaign_id: c.campaign_id,
        campaign_name: c.campaign_name,
        status: c.status,
        objective: c.objective,
        spend_clp: c.spend,
        impressions: c.impressions,
        clicks: c.clicks,
        ctr_pct: c.ctr,
        cpc_clp: c.cpc,
        frequency: c.frequency,
        leads: c.leads,
        cpl_clp: c.cpl,
        alerts: c.alerts.join('; '),
      }))
    : [{ status: metaAudit.code, error: metaAudit.error, action_required: metaAudit.action_required || '' }];

  const googleAdsRows = googleAdsAudit.ok
    ? (googleAdsAudit.campaigns.length > 0
        ? googleAdsAudit.campaigns.map((c) => ({ ...c, alerts: c.alerts.join('; ') }))
        : [{ status: 'OK_EMPTY', note: 'Sin campañas en el rango seleccionado' }])
    : [{ status: googleAdsAudit.code, error: googleAdsAudit.error, action_required: googleAdsAudit.action_required || '' }];

  const ga4SourceRows = ga4Report.ok
    ? (ga4Report.sources || []).map((s) => ({
        sessionSourceMedium: s.sessionSourceMedium,
        sessions: s.sessions,
        activeUsers: s.activeUsers,
        keyEvents: s.keyEvents,
        conv_pct: s.sessions > 0 ? Number(((s.keyEvents / s.sessions) * 100).toFixed(2)) : 0,
      }))
    : [{ status: ga4Report.code, error: ga4Report.error, action_required: ga4Report.action_required || '' }];

  const ga4PageRows = ga4Report.ok
    ? (ga4Report.top_pages || []).map((p) => ({
        pagePath: p.pagePath,
        screenPageViews: p.screenPageViews,
        sessions: p.sessions,
        keyEvents: p.keyEvents,
      }))
    : [{ status: ga4Report.code, error: ga4Report.error, action_required: ga4Report.action_required || '' }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(kpiSummary), 'Resumen_Ejecutivo');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(alertRows), 'Alertas');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(metaRows), 'Meta_Ads');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(googleAdsRows), 'Google_Ads');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ga4SourceRows), 'GA4_Fuentes');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ga4PageRows), 'GA4_Paginas');

  const gscRows = gscReport?.ok
    ? (gscReport.queries.length > 0
        ? gscReport.queries.map((q) => ({
            query: q.query,
            clicks: q.clicks,
            impressions: q.impressions,
            ctr_pct: q.ctr_pct,
            position: q.position,
            diagnostico: q.diagnostico,
          }))
        : [{ status: 'OK_EMPTY', note: 'Sin consultas devueltas en el rango' }])
    : [{ status: gscReport?.code || 'SKIPPED', error: gscReport?.error || '', action_required: gscReport?.action_required || '' }];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(gscRows), 'Lo_Mas_Buscado_GSC');

  if (geoCompetitorSummary) {
    const compRows = [
      {
        entidad: geoCompetitorSummary.brandName,
        tipo: 'MARCA_PROPIA',
        menciones: geoCompetitorSummary.mentionsCount ?? '-',
        share_of_voice_pct: geoCompetitorSummary.overallSovPct ?? 0,
        origen: geoCompetitorSummary.source,
      },
      ...geoCompetitorSummary.competitors.map((c) => ({
        entidad: c.name,
        tipo: 'COMPETIDOR',
        menciones: c.mentions,
        share_of_voice_pct: c.share_of_voice_pct,
        origen: c.source,
      })),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(compRows), 'Competencia_GEO');
  }

  if (funnel.ok) {
    const crmRows = [
      ...Object.entries(funnel.by_status).map(([item, cantidad]) => ({ tipo: 'Estado', item, cantidad })),
      ...Object.entries(funnel.by_origin).map(([item, cantidad]) => ({ tipo: 'Origen', item, cantidad })),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(crmRows), 'Embudo_CRM');
  }

  const geoAuditRows = geoAudit.ok
    ? [
        ...geoAudit.checks,
        ...(geoAudit.ai_referrals || []).map((r) => ({
          categoria: 'Tráfico Referido IA (GA4)',
          item: r.fuente_medio,
          estado: r.sesiones > 0 ? 'ACTIVO' : 'CERO',
          detalle: `${r.sesiones} sesiones / ${r.usuarios_activos} usuarios / ${r.eventos_clave} keyEvents`,
          url: geoAudit.site_url,
        })),
      ]
    : [{ categoria: 'GEO', item: 'Estado', estado: geoAudit.code || 'SKIPPED', detalle: geoAudit.reason || geoAudit.error, url: '' }];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(geoAuditRows), 'GEO_Auditoria');

  if (geoBenchmark) {
    const geoBenchRows = geoBenchmark.ok
      ? [
          ...geoBenchmark.by_provider.map((p) => ({
            tipo: 'RESUMEN_PROVEEDOR',
            provider: p.provider,
            model: p.modelo_usado,
            prompt_num: '-',
            prompt: `Score ${p.share_of_voice_pct}% (${p.menciones}/${p.prompts_ok} menciones)`,
            mentioned: p.menciones,
            matched_aliases: geoBenchmark.baseline?.delta_pct !== null && geoBenchmark.baseline?.delta_pct !== undefined
              ? `Delta: ${geoBenchmark.baseline.delta_pct >= 0 ? '+' : ''}${geoBenchmark.baseline.delta_pct}%`
              : 'Primer baseline',
            snippet: '',
            error: p.errores > 0 ? `${p.errores} errores` : '',
          })),
          ...geoBenchmark.results.map((r) => ({
            tipo: 'PROMPT',
            provider: r.provider,
            model: r.model,
            prompt_num: r.prompt_num,
            prompt: r.prompt,
            mentioned: r.mentioned ? 'SI' : 'NO',
            matched_aliases: r.matched_aliases,
            snippet: r.snippet,
            error: r.error,
          })),
        ]
      : [{ tipo: 'ERROR', provider: 'ALL', model: '', prompt_num: 0, prompt: geoBenchmark.code, mentioned: 'NO', matched_aliases: '', snippet: '', error: geoBenchmark.reason || '' }];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(geoBenchRows), 'GEO_Benchmark_LLM');
  }

  return wb;
}

/**
 * Generates an in-memory Paid Media + SEO/GEO report (.xlsx Buffer + Markdown + structured summary).
 */
export async function generatePaidMediaReport(env, options = {}) {
  const client = String(options.client || env.CLIENT_ID || 'trekan').trim() || 'trekan';
  const days = normalizeReportDays(options.days);
  const maxCpl = Number.isFinite(Number(options.maxCpl)) && Number(options.maxCpl) > 0 ? Number(options.maxCpl) : 8000;
  const maxPrompts = Number.isFinite(Number(options.maxPrompts)) && Number(options.maxPrompts) > 0 ? Number(options.maxPrompts) : 10;
  const ranges = RANGE_MAP[days];
  const today = new Date().toISOString().slice(0, 10);

  const [metaAudit, googleAdsAudit, ga4Report, funnel] = await Promise.all([
    auditTrekanMetaAds(env, { datePreset: ranges.meta, maxCplClp: maxCpl }),
    auditTrekanGoogleAds(env, { dateRange: ranges.google, maxCpaClp: maxCpl }),
    fetchTrekanGa4Report(env, { startDate: ranges.ga4, endDate: 'today' }),
    env.NEXT_PUBLIC_SUPABASE_URL
      ? fetchTrekanFunnelMetrics(env)
      : Promise.resolve({ ok: false, skipped: true, reason: 'Sin CRM Supabase configurado' }),
  ]);

  const allAlerts = collectAlerts(metaAudit, googleAdsAudit);

  if (options.alertsOnly) {
    return {
      client,
      today,
      days,
      maxCpl,
      metaAudit,
      googleAdsAudit,
      ga4Report,
      funnel,
      alerts: allAlerts,
      geoAudit: null,
      geoBenchmark: null,
      kpiSummary: [],
      workbook: null,
      xlsxBuffer: null,
      markdown: '',
      fileName: `${client}_informe_paid_media_${today}.xlsx`,
      mdFileName: `${client}_informe_paid_media_${today}.md`,
    };
  }

  const reportsDir = options.reportsDir || path.join(REPO_ROOT, 'reports');
  const geoConfig = resolveGeoClientConfig(env, {
    client,
    url: options.url || '',
    brand: options.brand || '',
    promptsFile: options.promptsFile || '',
  });
  const extraGeoUrls = geoConfig.isTrekan && !options.url ? [`${geoConfig.siteUrl}/admision`] : [];

  const [geoAudit, geoBenchmark, gscReport] = await Promise.all([
    runTechnicalGeoAudit({ siteUrl: geoConfig.siteUrl, extraUrls: extraGeoUrls, ga4Report }),
    options.geoBenchmark
      ? runGeoLlmBenchmark(env, geoConfig, {
          maxPrompts,
          reportsDir,
        })
      : Promise.resolve(null),
    fetchTrekanSearchConsoleQueries(env, {
      client,
      siteUrl: env.GSC_SITE_URL || geoConfig.siteUrl,
      days,
      rowLimit: 25,
    }),
  ]);

  let cachedBaseline = null;
  let cachedBaselineSource = 'cached_baseline';
  if (!geoBenchmark?.ok) {
    cachedBaseline = loadLatestGeoBaseline(client, reportsDir);
    if (!cachedBaseline) {
      cachedBaseline = await loadLatestGeoBaselineFromSupabase(env, client);
      if (cachedBaseline) cachedBaselineSource = 'supabase_baseline';
    }
  }
  const geoCompetitorSummary = geoBenchmark?.ok
    ? {
        brandName: geoBenchmark.brand_name,
        measuredAt: new Date().toISOString(),
        overallSovPct: geoBenchmark.overall_share_of_voice_pct,
        previousSovPct: geoBenchmark.baseline?.previous_sov_pct ?? null,
        deltaPct: geoBenchmark.baseline?.delta_pct ?? null,
        mentionsCount: geoBenchmark.mentions_count,
        competitors: geoBenchmark.competitors || [],
        source: 'live_benchmark',
      }
    : cachedBaseline
      ? {
          brandName: cachedBaseline.brand_name || geoConfig.brandName,
          measuredAt: cachedBaseline.measured_at || null,
          overallSovPct: cachedBaseline.overall_share_of_voice_pct,
          previousSovPct: cachedBaseline.previous_sov_pct ?? null,
          deltaPct: cachedBaseline.delta_pct ?? null,
          mentionsCount: cachedBaseline.mentions_count ?? null,
          competitors: Array.isArray(cachedBaseline.competitors) ? cachedBaseline.competitors : [],
          source: cachedBaselineSource,
        }
      : null;

  const metaSpend = metaAudit.ok ? metaAudit.campaigns.reduce((acc, c) => acc + c.spend, 0) : 0;
  const metaClicks = metaAudit.ok ? metaAudit.campaigns.reduce((acc, c) => acc + c.clicks, 0) : 0;
  const metaLeads = metaAudit.ok ? metaAudit.campaigns.reduce((acc, c) => acc + c.leads, 0) : 0;
  const gAdsSpend = googleAdsAudit.ok ? googleAdsAudit.campaigns.reduce((acc, c) => acc + c.spend_clp, 0) : 0;
  const gAdsConv = googleAdsAudit.ok ? googleAdsAudit.campaigns.reduce((acc, c) => acc + c.conversions, 0) : 0;
  const totalSpend = metaSpend + gAdsSpend;
  const gaOverview = ga4Report.ok ? ga4Report.overview || {} : {};
  const cplRealCrm = funnel.ok && totalSpend > 0 && funnel.total_leads > 0
    ? Number((totalSpend / funnel.total_leads).toFixed(0))
    : 0;

  const kpiSummary = [
    { metrica: 'Fecha Generación', valor: today },
    { metrica: 'Cliente', valor: client },
    { metrica: 'Rango Días', valor: days },
    { metrica: 'Inversión Meta Ads (CLP)', valor: metaSpend },
    { metrica: 'Clics Meta Ads', valor: metaClicks },
    { metrica: 'Leads Meta Ads', valor: metaLeads },
    { metrica: 'Inversión Google Ads (CLP)', valor: gAdsSpend },
    { metrica: 'Conversiones Google Ads', valor: gAdsConv },
    { metrica: 'Inversión Total Pauta (CLP)', valor: totalSpend },
    { metrica: 'Sesiones GA4', valor: Number(gaOverview.sessions || 0) },
    { metrica: 'Usuarios Activos GA4', valor: Number(gaOverview.activeUsers || 0) },
    { metrica: 'Eventos Clave GA4', valor: Number(gaOverview.keyEvents || 0) },
    { metrica: 'Total Leads CRM (Histórico)', valor: funnel.ok ? funnel.total_leads : 'N/A' },
    { metrica: 'Matriculados CRM (Histórico)', valor: funnel.ok ? (funnel.by_status.matriculado || 0) : 'N/A' },
    { metrica: 'Ratio Inversión Ventana / Leads CRM (CLP)', valor: cplRealCrm || 'N/A' },
    { metrica: 'Alertas Activas', valor: allAlerts.length },
    { metrica: 'Estado Meta Ads API', valor: metaAudit.ok ? 'OK' : metaAudit.code },
    { metrica: 'Estado Google Ads API', valor: googleAdsAudit.ok ? 'OK' : googleAdsAudit.code },
    { metrica: 'Estado GA4 API', valor: ga4Report.ok ? 'OK' : ga4Report.code },
    { metrica: 'Estado Search Console API', valor: gscReport.ok ? 'OK' : gscReport.code },
    { metrica: 'Clics Orgánicos GSC', valor: gscReport.ok ? gscReport.total_clicks : 'N/A' },
    { metrica: 'Impresiones Orgánicas GSC', valor: gscReport.ok ? gscReport.total_impressions : 'N/A' },
    { metrica: 'Top Consulta GSC', valor: gscReport.ok && gscReport.queries[0] ? gscReport.queries[0].query : 'N/A' },
    { metrica: 'Competidores Detectados IA', valor: geoCompetitorSummary ? geoCompetitorSummary.competitors.length : 'N/A' },
    { metrica: 'Score Técnico SEO/GEO (%)', valor: geoAudit.ok ? `${geoAudit.score_pct}%` : (geoAudit.code || 'N/A') },
    { metrica: 'Sesiones Referidas IA (GA4)', valor: geoAudit.ok ? geoAudit.ai_sessions_total : 'N/A' },
    ...(geoBenchmark
      ? [
          {
            metrica: 'Share of Voice IA (%)',
            valor: geoBenchmark.ok ? `${geoBenchmark.overall_share_of_voice_pct}%` : (geoBenchmark.code || 'N/A'),
          },
          {
            metrica: 'Delta GEO vs Baseline (%)',
            valor:
              geoBenchmark.baseline?.delta_pct !== null && geoBenchmark.baseline?.delta_pct !== undefined
                ? `${geoBenchmark.baseline.delta_pct >= 0 ? '+' : ''}${geoBenchmark.baseline.delta_pct}%`
                : 'Primer baseline',
          },
        ]
      : []),
  ];

  const alertRows = allAlerts.length > 0
    ? allAlerts
    : [{ canal: 'General', campana: 'Todas', alertas: 'Sin alertas activas' }];

  const workbook = buildWorkbook({
    kpiSummary,
    alertRows,
    metaAudit,
    googleAdsAudit,
    ga4Report,
    gscReport,
    funnel,
    geoAudit,
    geoBenchmark,
    geoCompetitorSummary,
  });

  const rawBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  const xlsxBuffer = Buffer.isBuffer(rawBuffer) ? rawBuffer : Buffer.from(rawBuffer);

  const markdown = buildMarkdownReport({
    client,
    today,
    days,
    maxCpl,
    metaAudit,
    googleAdsAudit,
    ga4Report,
    gscReport,
    funnel,
    geoAudit,
    geoBenchmark,
    geoCompetitorSummary,
    allAlerts,
    kpiMetrics: kpiSummary,
  });

  return {
    client,
    today,
    days,
    maxCpl,
    fileName: `${client}_informe_paid_media_${today}.xlsx`,
    mdFileName: `${client}_informe_paid_media_${today}.md`,
    summary: {
      metaSpend,
      metaClicks,
      metaLeads,
      metaCpl: metaLeads > 0 ? Math.round(metaSpend / metaLeads) : 0,
      gAdsSpend,
      gAdsConv,
      totalSpend,
      gaSessions: Number(gaOverview.sessions || 0),
      gaActiveUsers: Number(gaOverview.activeUsers || 0),
      gaKeyEvents: Number(gaOverview.keyEvents || 0),
      gscClicks: gscReport?.ok ? gscReport.total_clicks : null,
      gscImpressions: gscReport?.ok ? gscReport.total_impressions : null,
      crmLeads: funnel.ok ? funnel.total_leads : null,
      crmEnrolled: funnel.ok ? (funnel.by_status.matriculado || 0) : null,
      geoScorePct: geoAudit?.ok ? geoAudit.score_pct : null,
      aiSessionsTotal: geoAudit?.ok ? geoAudit.ai_sessions_total : null,
      geoSovPct: geoCompetitorSummary ? geoCompetitorSummary.overallSovPct : null,
      alertsCount: allAlerts.length,
    },
    statuses: {
      meta: metaAudit.ok ? 'OK' : metaAudit.code,
      googleAds: googleAdsAudit.ok ? 'OK' : googleAdsAudit.code,
      ga4: ga4Report.ok ? 'OK' : ga4Report.code,
      gsc: gscReport?.ok ? 'OK' : (gscReport?.code || 'SKIPPED'),
      crm: funnel.ok ? 'OK' : (funnel.skipped ? 'SKIPPED' : 'ERROR'),
      geo: geoAudit?.ok ? 'OK' : (geoAudit?.code || 'SKIPPED'),
    },
    metaAudit,
    googleAdsAudit,
    ga4Report,
    gscReport,
    funnel,
    geoAudit,
    geoBenchmark,
    geoCompetitorSummary,
    alerts: allAlerts,
    kpiSummary,
    workbook,
    xlsxBuffer,
    markdown,
  };
}

/**
 * Writes the generated report (.xlsx and .md) to disk.
 */
export function writePaidMediaReportFiles(report, reportsDir = path.join(REPO_ROOT, 'reports')) {
  fs.mkdirSync(reportsDir, { recursive: true });
  const xlsxPath = path.join(reportsDir, report.fileName);
  const mdPath = path.join(reportsDir, report.mdFileName);
  fs.writeFileSync(xlsxPath, report.xlsxBuffer);
  fs.writeFileSync(mdPath, report.markdown, 'utf8');
  return { xlsxPath, mdPath };
}

/**
 * Sends the Paid Media report + .xlsx attachment via Resend REST API.
 */
export async function sendPaidMediaEmail({ env, report, to = '', subjectPrefix = '' }) {
  const apiKey = String(env.RESEND_API_KEY || '').trim();
  if (!apiKey) {
    return { ok: false, code: 'MISSING_RESEND_API_KEY', error: 'RESEND_API_KEY no configurada en el servidor.' };
  }

  const rawRecipients = String(
    to || env.PAID_MEDIA_REPORT_EMAIL || env.ADMIN_EMAIL || 'admision@colegiowaldorftrekan.cl'
  );
  const recipients = rawRecipients
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (recipients.length === 0) {
    return { ok: false, code: 'MISSING_RECIPIENT', error: 'No hay destinatario de email configurado.' };
  }

  const from = String(env.RESEND_FROM_EMAIL || 'Colegio Waldorf Trekan <onboarding@resend.dev>').trim();
  const alertsBadge = report.alerts.length > 0 ? `[${report.alerts.length} ALERTA(S)]` : '[OK]';
  const subject = `${subjectPrefix ? `${subjectPrefix} ` : ''}${alertsBadge} Informe Paid Media & GEO — ${report.client} (${report.today}, ${report.days}d)`;

  const kpiRowsHtml = (report.kpiSummary || [])
    .map(
      (row) =>
        `<tr><td style="padding:6px 10px;border-bottom:1px solid #e6e0d4;color:#2b4c3b;">${escapeHtml(row.metrica)}</td><td style="padding:6px 10px;border-bottom:1px solid #e6e0d4;font-weight:600;text-align:right;">${escapeHtml(row.valor)}</td></tr>`
    )
    .join('');

  const alertsHtml =
    report.alerts.length === 0
      ? '<p style="color:#2b4c3b;font-size:14px;">Sin alertas activas en campañas habilitadas.</p>'
      : `<ul>${report.alerts
          .map(
            (a) =>
              `<li><strong>${escapeHtml(a.canal)} · ${escapeHtml(a.campana)}:</strong> ${escapeHtml(a.alertas)}</li>`
          )
          .join('')}</ul>`;

  const actionNotes = [
    !report.metaAudit?.ok && report.metaAudit?.action_required
      ? `Meta Ads (${report.metaAudit.code}): ${report.metaAudit.action_required}`
      : null,
    !report.googleAdsAudit?.ok && report.googleAdsAudit?.action_required
      ? `Google Ads (${report.googleAdsAudit.code}): ${report.googleAdsAudit.action_required}`
      : null,
    !report.ga4Report?.ok && report.ga4Report?.action_required
      ? `GA4 (${report.ga4Report.code}): ${report.ga4Report.action_required}`
      : null,
  ].filter(Boolean);

  const html = `
    <div style="font-family:Georgia,serif;max-width:680px;margin:0 auto;padding:24px;background:#faf8f3;color:#1f2d24;">
      <p style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#946820;margin:0 0 6px;">Trekan · Paid Media &amp; GEO</p>
      <h2 style="margin:0 0 12px;color:#2b4c3b;">Informe Automático (${escapeHtml(report.days)} días) — ${escapeHtml(report.today)}</h2>
      <p style="font-size:14px;line-height:1.5;margin:0 0 18px;">Se adjunta el libro Excel nativo (<strong>${escapeHtml(report.fileName)}</strong>) con el detalle completo por campaña, fuentes GA4, CRM y auditoría SEO/GEO.</p>
      <h3 style="margin:18px 0 8px;color:#2b4c3b;">Alertas Activas</h3>
      ${alertsHtml}
      ${
        actionNotes.length > 0
          ? `<div style="margin:14px 0;padding:12px;border-left:3px solid #946820;background:#f4eedf;font-size:13px;"><strong>Acciones requeridas:</strong><br/>${actionNotes.map((n) => escapeHtml(n)).join('<br/>')}</div>`
          : ''
      }
      <h3 style="margin:18px 0 8px;color:#2b4c3b;">Resumen Ejecutivo</h3>
      <table style="width:100%;border-collapse:collapse;background:#ffffff;border:1px solid #e6e0d4;font-family:Arial,sans-serif;font-size:13px;">
        <tbody>${kpiRowsHtml}</tbody>
      </table>
      <p style="margin-top:20px;font-size:12px;color:#627067;">
        Panel en vivo: <a href="https://www.colegiowaldorftrekan.cl/admin/analitica" style="color:#2b4c3b;">/admin/analitica</a>
      </p>
    </div>
  `;

  const attachments = report.xlsxBuffer
    ? [
        {
          filename: report.fileName,
          content: report.xlsxBuffer.toString('base64'),
          content_type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        },
      ]
    : undefined;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      from,
      to: recipients,
      subject,
      html,
      attachments,
    }),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      code: 'RESEND_API_ERROR',
      error: payload?.message || `HTTP ${res.status} enviando correo por Resend.`,
    };
  }

  return {
    ok: true,
    emailId: payload?.id || null,
    sentTo: recipients,
  };
}
