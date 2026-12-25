import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import {
  generatePaidMediaReport,
  normalizeReportDays,
  sendPaidMediaEmail,
} from '@/scripts/lib/paid_media_report_builder.mjs';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

async function isAuthorizedCronOrAdmin(req: Request): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization');
  const customHeader = req.headers.get('x-cron-secret');
  if (cronSecret && (authHeader === `Bearer ${cronSecret}` || customHeader === cronSecret)) {
    return true;
  }
  const adminAuth = await requireAdmin();
  return adminAuth.authorized;
}

export async function GET(req: Request) {
  const startedAt = Date.now();
  const allowed = await isAuthorizedCronOrAdmin(req);
  if (!allowed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const days = normalizeReportDays(searchParams.get('days'));
    const onlyOnAlert = searchParams.get('onlyOnAlert') === '1';
    const env: Record<string, string | undefined> = { ...process.env, CLIENT_ID: 'trekan' };

    const report = await generatePaidMediaReport(env, {
      client: 'trekan',
      days,
      geoBenchmark: false,
    });

    const shouldSend = !onlyOnAlert || report.alerts.length > 0;
    const emailResult = shouldSend
      ? await sendPaidMediaEmail({ env, report, subjectPrefix: '[CRON]' })
      : { ok: true, skipped: true, reason: 'Sin alertas activas (onlyOnAlert=1)' };

    return NextResponse.json({
      ok: true,
      today: report.today,
      days: report.days,
      durationMs: Date.now() - startedAt,
      statuses: report.statuses,
      summary: report.summary,
      alerts: report.alerts,
      email: emailResult,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error ejecutando cron Paid Media';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
