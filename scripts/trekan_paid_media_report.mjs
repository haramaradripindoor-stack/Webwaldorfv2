import fs from 'node:fs';
import path from 'node:path';
import XLSX from 'xlsx';
import {
  REPO_ROOT,
  loadLocalEnv,
  fetchTrekanFunnelMetrics,
  auditTrekanMetaAds,
} from './lib/trekan_paid_media_core.mjs';
import {
  fetchTrekanGa4Report,
  auditTrekanGoogleAds,
} from './lib/trekan_google_mcp.mjs';
import {
  resolveGeoClientConfig,
  runTechnicalGeoAudit,
  runGeoLlmBenchmark,
} from './lib/paid_media_geo_audit.mjs';

const RANGE_MAP = {
  7: { meta: 'last_7d', google: 'LAST_7_DAYS', ga4: '7daysAgo' },
  14: { meta: 'last_14d', google: 'LAST_14_DAYS', ga4: '14daysAgo' },
  30: { meta: 'last_30d', google: 'LAST_30_DAYS', ga4: '30daysAgo' },
};

function parseCliArgs(argv) {
  const opts = {
    client: 'trekan',
    days: 30,
    maxCpl: 8000,
    alertsOnly: false,
    failOnAlert: false,
    geoBenchmark: false,
    url: '',
    brand: '',
    promptsFile: '',
    maxPrompts: 10,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--alerts-only') {
      opts.alertsOnly = true;
    } else if (arg === '--fail-on-alert') {
      opts.failOnAlert = true;
    } else if (arg === '--geo-benchmark') {
      opts.geoBenchmark = true;
    } else if (arg === '--client' && argv[i + 1]) {
      opts.client = argv[++i].trim();
    } else if (arg.startsWith('--client=')) {
      opts.client = arg.slice('--client='.length).trim();
    } else if (arg === '--days' && argv[i + 1]) {
      opts.days = Number(argv[++i]);
    } else if (arg.startsWith('--days=')) {
      opts.days = Number(arg.slice('--days='.length));
    } else if (arg === '--max-cpl' && argv[i + 1]) {
      opts.maxCpl = Number(argv[++i]);
    } else if (arg.startsWith('--max-cpl=')) {
      opts.maxCpl = Number(arg.slice('--max-cpl='.length));
    } else if (arg === '--url' && argv[i + 1]) {
      opts.url = argv[++i].trim();
    } else if (arg.startsWith('--url=')) {
      opts.url = arg.slice('--url='.length).trim();
    } else if (arg === '--brand' && argv[i + 1]) {
      opts.brand = argv[++i].trim();
    } else if (arg.startsWith('--brand=')) {
      opts.brand = arg.slice('--brand='.length).trim();
    } else if (arg === '--prompts' && argv[i + 1]) {
      opts.promptsFile = argv[++i].trim();
    } else if (arg.startsWith('--prompts=')) {
      opts.promptsFile = arg.slice('--prompts='.length).trim();
    } else if (arg === '--max-prompts' && argv[i + 1]) {
      opts.maxPrompts = Number(argv[++i]);
    } else if (arg.startsWith('--max-prompts=')) {
      opts.maxPrompts = Number(arg.slice('--max-prompts='.length));
    }
  }

  if (!RANGE_MAP[opts.days]) opts.days = 30;
  if (!Number.isFinite(opts.maxCpl) || opts.maxCpl <= 0) opts.maxCpl = 8000;
  if (!Number.isFinite(opts.maxPrompts) || opts.maxPrompts <= 0) opts.maxPrompts = 10;
  if (!opts.client) opts.client = 'trekan';
  return opts;
}

function collectAlerts(metaAudit, googleAdsAudit) {
  const alerts = [];
  for (const item of metaAudit.alerts_summary || []) {
    alerts.push({ canal: 'Meta Ads', campana: item.campaign_name, alertas: item.alerts.join(', ') });
  }
  for (const item of googleAdsAudit.alerts_summary || []) {
    alerts.push({ canal: 'Google Ads', campana: item.campaign_name, alertas: item.alerts.join(', ') });
  }
  return alerts;
}

function printAlertsSummary({ client, today, days, metaAudit, googleAdsAudit, ga4Report, funnel, allAlerts }) {
  const headerState = allAlerts.length > 0 ? '[ALERTA]' : '[OK]';
  console.log(`${headerState} [${client}] ${today} (${days}d) | ${allAlerts.length} alertas activas`);

  if (allAlerts.length === 0) {
    console.log('- Sin alertas de pauta activas.');
  } else {
    for (const a of allAlerts) {
      console.log(`- ${a.canal} | ${a.campana}: ${a.alertas}`);
    }
  }

  const metaSpend = metaAudit.ok ? metaAudit.campaigns.reduce((s, c) => s + c.spend, 0) : 0;
  const metaLeads = metaAudit.ok ? metaAudit.campaigns.reduce((s, c) => s + c.leads, 0) : 0;
  const gAdsSpend = googleAdsAudit.ok ? googleAdsAudit.campaigns.reduce((s, c) => s + c.spend_clp, 0) : 0;
  const gAdsConv = googleAdsAudit.ok ? googleAdsAudit.campaigns.reduce((s, c) => s + c.conversions, 0) : 0;
  const gaSessions = ga4Report.ok ? Number(ga4Report.overview?.sessions || 0) : 0;
  const gaKeyEvents = ga4Report.ok ? Number(ga4Report.overview?.keyEvents || 0) : 0;

  console.log(
    `Meta: ${metaAudit.ok ? `$${metaSpend.toLocaleString('es-CL')} CLP / ${metaLeads} leads` : metaAudit.code}` +
      ` | Google Ads: ${googleAdsAudit.ok ? `$${gAdsSpend.toLocaleString('es-CL')} CLP / ${gAdsConv} conv` : googleAdsAudit.code}` +
      ` | GA4: ${ga4Report.ok ? `${gaSessions} ses / ${gaKeyEvents} keyEvents` : ga4Report.code}` +
      (funnel.ok ? ` | CRM: ${funnel.total_leads} leads (${funnel.by_status.matriculado || 0} mat)` : '')
  );
}

function buildMarkdownReport({
  client,
  today,
  days,
  maxCpl,
  metaAudit,
  googleAdsAudit,
  ga4Report,
  funnel,
  geoAudit,
  geoBenchmark,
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

  lines.push('', '## 6. Auditoría Técnica SEO/GEO & Visibilidad IA', '');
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

  return lines.join('\n') + '\n';
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const env = loadLocalEnv(REPO_ROOT, opts.client);
  const ranges = RANGE_MAP[opts.days];
  const today = new Date().toISOString().slice(0, 10);

  const [metaAudit, googleAdsAudit, ga4Report, funnel] = await Promise.all([
    auditTrekanMetaAds(env, { datePreset: ranges.meta, maxCplClp: opts.maxCpl }),
    auditTrekanGoogleAds(env, { dateRange: ranges.google, maxCpaClp: opts.maxCpl }),
    fetchTrekanGa4Report(env, { startDate: ranges.ga4, endDate: 'today' }),
    env.NEXT_PUBLIC_SUPABASE_URL
      ? fetchTrekanFunnelMetrics(env)
      : Promise.resolve({ ok: false, skipped: true, reason: 'Sin CRM Supabase configurado' }),
  ]);

  const allAlerts = collectAlerts(metaAudit, googleAdsAudit);

  if (opts.alertsOnly) {
    printAlertsSummary({ client: opts.client, today, days: opts.days, metaAudit, googleAdsAudit, ga4Report, funnel, allAlerts });
    if (opts.failOnAlert && allAlerts.length > 0) process.exitCode = 2;
    return;
  }

  const reportsDir = path.join(REPO_ROOT, 'reports');
  fs.mkdirSync(reportsDir, { recursive: true });

  const geoConfig = resolveGeoClientConfig(env, {
    client: opts.client,
    url: opts.url,
    brand: opts.brand,
    promptsFile: opts.promptsFile,
  });
  const extraGeoUrls = geoConfig.isTrekan && !opts.url ? [`${geoConfig.siteUrl}/admision`] : [];

  const [geoAudit, geoBenchmark] = await Promise.all([
    runTechnicalGeoAudit({ siteUrl: geoConfig.siteUrl, extraUrls: extraGeoUrls, ga4Report }),
    opts.geoBenchmark
      ? runGeoLlmBenchmark(env, geoConfig, { maxPrompts: opts.maxPrompts, reportsDir })
      : Promise.resolve(null),
  ]);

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
    { metrica: 'Cliente', valor: opts.client },
    { metrica: 'Rango Días', valor: opts.days },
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

  const baseName = `${opts.client}_informe_paid_media_${today}`;
  const xlsxPath = path.join(reportsDir, `${baseName}.xlsx`);
  const mdPath = path.join(reportsDir, `${baseName}.md`);

  XLSX.writeFile(wb, xlsxPath);
  fs.writeFileSync(
    mdPath,
    buildMarkdownReport({
      client: opts.client,
      today,
      days: opts.days,
      maxCpl: opts.maxCpl,
      metaAudit,
      googleAdsAudit,
      ga4Report,
      funnel,
      geoAudit,
      geoBenchmark,
      allAlerts,
      kpiMetrics: kpiSummary,
    }),
    'utf8'
  );

  console.log(`✅ Informe Paid Media [${opts.client}] (${opts.days}d) generado:`);
  console.log(`   - Excel: ${xlsxPath}`);
  console.log(`   - Markdown: ${mdPath}`);
  console.log(`   - Alertas activas: ${allAlerts.length}`);
}

main().catch((err) => {
  console.error('❌ Error generando informe Paid Media:', err.message);
  process.exitCode = 1;
});
