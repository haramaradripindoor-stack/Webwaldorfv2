import fs from 'node:fs';
import path from 'node:path';
import XLSX from 'xlsx';
import {
  REPO_ROOT,
  loadLocalEnv,
  fetchTrekanFunnelMetrics,
  auditTrekanMetaAds,
} from './lib/trekan_paid_media_core.mjs';

function toCsv(rows) {
  if (!rows || rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escape = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n') + '\n';
}

async function main() {
  const env = loadLocalEnv();
  const reportsDir = path.join(REPO_ROOT, 'reports');
  fs.mkdirSync(reportsDir, { recursive: true });

  const [funnel, adsAudit] = await Promise.all([
    fetchTrekanFunnelMetrics(env),
    auditTrekanMetaAds(env, { datePreset: 'maximum' }),
  ]);

  if (!funnel.ok) {
    console.error('❌ Error leyendo Supabase leads_admision:', funnel.error);
    process.exitCode = 1;
    return;
  }

  const originRows = Object.entries(funnel.by_origin)
    .map(([origen, leads]) => ({ origen, leads }))
    .sort((a, b) => b.leads - a.leads);

  const statusRows = Object.entries(funnel.by_status)
    .map(([estado, leads]) => ({ estado, leads }))
    .sort((a, b) => b.leads - a.leads);

  const adsRows = adsAudit.ok
    ? adsAudit.campaigns.map((c) => ({
        campaign_id: c.campaign_id,
        campaign_name: c.campaign_name,
        status: c.status,
        objective: c.objective,
        spend_clp: c.spend,
        impressions: c.impressions,
        clicks: c.clicks,
        ctr_pct: c.ctr,
        cpc_clp: c.cpc,
        leads: c.leads,
        cpl_clp: c.cpl,
        alerts: c.alerts.join('; '),
      }))
    : [
        {
          campaign_id: 'TOKEN_REQUIRED',
          campaign_name: 'Meta Ads API requiere System User Token activo',
          status: adsAudit.code || 'ERROR',
          objective: adsAudit.error || '',
          spend_clp: 0,
          impressions: 0,
          clicks: 0,
          ctr_pct: 0,
          cpc_clp: 0,
          leads: 0,
          cpl_clp: 0,
          alerts: adsAudit.action_required || '',
        },
      ];

  const totalSpend = adsAudit.ok
    ? adsAudit.campaigns.reduce((acc, c) => acc + c.spend, 0)
    : 0;
  const cplRealCrm = totalSpend > 0 && funnel.total_leads > 0
    ? Number((totalSpend / funnel.total_leads).toFixed(0))
    : 0;

  const kpiSummary = [
    { metrica: 'Fecha Generación', valor: new Date().toISOString().slice(0, 10) },
    { metrica: 'Total Leads CRM (Supabase)', valor: funnel.total_leads },
    { metrica: 'Leads Matriculados', valor: funnel.by_status.matriculado || 0 },
    { metrica: 'Leads en Entrevista', valor: funnel.by_status.entrevista || 0 },
    { metrica: 'Tasa Lead -> Entrevista (%)', valor: funnel.conversion_rates.lead_to_entrevista_pct },
    { metrica: 'Tasa Lead -> Matriculado (%)', valor: funnel.conversion_rates.lead_to_matriculado_pct },
    { metrica: 'Inversión Meta Ads (CLP)', valor: totalSpend },
    { metrica: 'CPL Real CRM (CLP)', valor: cplRealCrm },
    { metrica: 'Estado API Meta Ads', valor: adsAudit.ok ? 'OK' : `${adsAudit.code}: ${adsAudit.error}` },
  ];

  // 1. Exportar Workbook Excel (.xlsx)
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(kpiSummary), 'Resumen_KPI');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(originRows), 'Leads_Por_Origen');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(statusRows), 'Embudo_Estados');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(funnel.daily_series), 'Serie_Diaria_Leads');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(adsRows), 'Meta_Ads_Campanas');

  const xlsxPath = path.join(reportsDir, 'trekan_paid_media_report.xlsx');
  XLSX.writeFile(wb, xlsxPath);

  // 2. Exportar CSVs planos para Looker Studio / Google Sheets
  const leadsCsvPath = path.join(reportsDir, 'trekan_looker_leads.csv');
  const originsCsvPath = path.join(reportsDir, 'trekan_looker_origins.csv');
  const adsCsvPath = path.join(reportsDir, 'trekan_looker_ads.csv');

  fs.writeFileSync(leadsCsvPath, toCsv(funnel.daily_series), 'utf8');
  fs.writeFileSync(originsCsvPath, toCsv(originRows), 'utf8');
  fs.writeFileSync(adsCsvPath, toCsv(adsRows), 'utf8');

  console.log('✅ Reporte Paid Media Trekan generado:');
  console.log(`   - Excel: ${xlsxPath}`);
  console.log(`   - Looker CSV (diario): ${leadsCsvPath}`);
  console.log(`   - Looker CSV (orígenes): ${originsCsvPath}`);
  console.log(`   - Looker CSV (Meta Ads): ${adsCsvPath}`);
  console.log(`   - Leads totales en Supabase: ${funnel.total_leads} | Matriculados: ${funnel.by_status.matriculado || 0}`);
  if (!adsAudit.ok) {
    console.log(`   ⚠️ Meta Ads API: ${adsAudit.code} -> ${adsAudit.action_required}`);
  }
}

main();
