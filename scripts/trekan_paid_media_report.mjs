import path from 'node:path';
import {
  REPO_ROOT,
  loadLocalEnv,
} from './lib/trekan_paid_media_core.mjs';
import {
  RANGE_MAP,
  generatePaidMediaReport,
  writePaidMediaReportFiles,
  sendPaidMediaEmail,
} from './lib/paid_media_report_builder.mjs';

function parseCliArgs(argv) {
  const opts = {
    client: 'trekan',
    days: 30,
    maxCpl: 8000,
    alertsOnly: false,
    failOnAlert: false,
    geoBenchmark: false,
    sendEmail: false,
    to: '',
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
    } else if (arg === '--email' || arg === '--send-email') {
      opts.sendEmail = true;
    } else if (arg === '--to' && argv[i + 1]) {
      opts.to = argv[++i].trim();
    } else if (arg.startsWith('--to=')) {
      opts.to = arg.slice('--to='.length).trim();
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

function printAlertsSummary({ client, today, days, metaAudit, googleAdsAudit, ga4Report, funnel, alerts }) {
  const headerState = alerts.length > 0 ? '[ALERTA]' : '[OK]';
  console.log(`${headerState} [${client}] ${today} (${days}d) | ${alerts.length} alertas activas`);

  if (alerts.length === 0) {
    console.log('- Sin alertas de pauta activas.');
  } else {
    for (const a of alerts) {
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

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const env = loadLocalEnv(REPO_ROOT, opts.client);
  const reportsDir = path.join(REPO_ROOT, 'reports');

  const report = await generatePaidMediaReport(env, {
    client: opts.client,
    days: opts.days,
    maxCpl: opts.maxCpl,
    alertsOnly: opts.alertsOnly,
    geoBenchmark: opts.geoBenchmark,
    url: opts.url,
    brand: opts.brand,
    promptsFile: opts.promptsFile,
    maxPrompts: opts.maxPrompts,
    reportsDir,
  });

  if (opts.alertsOnly) {
    printAlertsSummary(report);
    if (opts.failOnAlert && report.alerts.length > 0) process.exitCode = 2;
    return;
  }

  const { xlsxPath, mdPath } = writePaidMediaReportFiles(report, reportsDir);

  console.log(`✅ Informe Paid Media [${report.client}] (${report.days}d) generado:`);
  console.log(`   - Excel: ${xlsxPath}`);
  console.log(`   - Markdown: ${mdPath}`);
  console.log(`   - Alertas activas: ${report.alerts.length}`);

  if (opts.sendEmail) {
    const emailRes = await sendPaidMediaEmail({ env, report, to: opts.to });
    if (emailRes.ok) {
      console.log(`   - Email Resend enviado (${emailRes.sentTo.join(', ')})`);
    } else {
      console.error(`⚠️ No se pudo enviar email: [${emailRes.code}] ${emailRes.error}`);
      process.exitCode = 1;
    }
  }
}

main().catch((err) => {
  console.error('❌ Error generando informe Paid Media:', err.message);
  process.exitCode = 1;
});
