import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import {
  generatePaidMediaReport,
  normalizeReportDays,
  sendPaidMediaEmail,
} from '@/scripts/lib/paid_media_report_builder.mjs';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getServerEnv(): Record<string, string | undefined> {
  return { ...process.env, CLIENT_ID: 'trekan' };
}

type PaidMediaReportResult = Awaited<ReturnType<typeof generatePaidMediaReport>>;

function extractActionNote(
  channel: string,
  section: { ok: boolean; code?: unknown; action_required?: unknown }
) {
  if (!section.ok && typeof section.action_required === 'string' && section.action_required) {
    return {
      channel,
      code: typeof section.code === 'string' ? section.code : 'ERROR',
      message: section.action_required,
    };
  }
  return null;
}

function buildSanitizedReportJson(report: PaidMediaReportResult) {
  const actionNotes = [
    extractActionNote('Meta Ads', report.metaAudit),
    extractActionNote('Google Ads', report.googleAdsAudit),
    extractActionNote('GA4', report.ga4Report),
    report.gscReport ? extractActionNote('Search Console', report.gscReport) : null,
  ].filter(Boolean);

  const metaCampaigns = report.metaAudit.ok && 'campaigns' in report.metaAudit && Array.isArray(report.metaAudit.campaigns)
    ? report.metaAudit.campaigns.slice(0, 10).map((c: {
        campaign_name: string;
        status: string;
        spend: number;
        clicks: number;
        ctr: number;
        leads: number;
        cpl: number;
      }) => ({
        campaign_name: c.campaign_name,
        status: c.status,
        spend: c.spend,
        clicks: c.clicks,
        ctr: c.ctr,
        leads: c.leads,
        cpl: c.cpl,
      }))
    : [];

  const ga4Sources = report.ga4Report.ok && 'sources' in report.ga4Report && Array.isArray(report.ga4Report.sources)
    ? report.ga4Report.sources.slice(0, 8)
    : [];

  const gscQueries = report.gscReport?.ok && Array.isArray(report.gscReport.queries)
    ? report.gscReport.queries.slice(0, 10)
    : [];

  const geoCompetitors = report.geoCompetitorSummary
    ? {
        brandName: report.geoCompetitorSummary.brandName,
        measuredAt: report.geoCompetitorSummary.measuredAt,
        overallSovPct: report.geoCompetitorSummary.overallSovPct,
        previousSovPct: report.geoCompetitorSummary.previousSovPct,
        deltaPct: report.geoCompetitorSummary.deltaPct,
        source: report.geoCompetitorSummary.source,
        competitors: Array.isArray(report.geoCompetitorSummary.competitors)
          ? report.geoCompetitorSummary.competitors.slice(0, 10)
          : [],
      }
    : null;

  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    today: report.today,
    days: report.days,
    fileName: report.fileName,
    summary: report.summary,
    statuses: report.statuses,
    alerts: report.alerts,
    actionNotes,
    metaCampaigns,
    ga4Sources,
    gscQueries,
    geoCompetitors,
  };
}

export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(req.url);
    const days = normalizeReportDays(searchParams.get('days'));
    const format = searchParams.get('format') === 'json' ? 'json' : 'xlsx';

    const report = await generatePaidMediaReport(getServerEnv(), {
      client: 'trekan',
      days,
      geoBenchmark: false,
    });

    if (format === 'json') {
      return NextResponse.json(buildSanitizedReportJson(report), {
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    if (!report.xlsxBuffer) {
      return NextResponse.json({ error: 'No se pudo generar el libro Excel' }, { status: 500 });
    }

    return new NextResponse(new Uint8Array(report.xlsxBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${report.fileName}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error generando informe Paid Media';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: { days?: number; to?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  let recipient = '';
  if (typeof body.to === 'string' && body.to.trim()) {
    const emails = body.to
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (emails.length === 0 || emails.some((e) => !EMAIL_RE.test(e))) {
      return NextResponse.json({ ok: false, error: 'Formato de email inválido en destinatario.' }, { status: 400 });
    }
    recipient = emails.join(',');
  }

  try {
    const days = normalizeReportDays(body.days);
    const env = getServerEnv();
    const report = await generatePaidMediaReport(env, {
      client: 'trekan',
      days,
      geoBenchmark: false,
    });

    const emailResult = await sendPaidMediaEmail({
      env,
      report,
      to: recipient || env.PAID_MEDIA_REPORT_EMAIL || env.ADMIN_EMAIL || auth.user?.email || '',
    });

    if (!emailResult.ok) {
      return NextResponse.json(
        { ok: false, code: emailResult.code, error: emailResult.error },
        { status: emailResult.code === 'MISSING_RESEND_API_KEY' ? 400 : 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      sentTo: emailResult.sentTo,
      emailId: emailResult.emailId,
      fileName: report.fileName,
      summary: report.summary,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error enviando informe Paid Media';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
