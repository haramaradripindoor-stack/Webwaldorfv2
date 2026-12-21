import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';

const ALLOWED_EVENTS = new Set(['scroll_depth', 'cta_click', 'page_engagement']);

export async function POST(req: Request) {
  try {
    const raw = await req.json();
    const eventType = String(raw?.event_type || '').trim();
    const rawPath = String(raw?.path || '/').trim();

    if (!ALLOWED_EVENTS.has(eventType) || !rawPath.startsWith('/')) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    if (rawPath.startsWith('/admin') || rawPath.startsWith('/login')) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const row = {
      event_type: eventType,
      path: rawPath.slice(0, 160),
      label: typeof raw.label === 'string' ? raw.label.trim().slice(0, 120) : null,
      scroll_depth:
        typeof raw.scroll_depth === 'number' && Number.isFinite(raw.scroll_depth)
          ? Math.min(100, Math.max(0, Math.round(raw.scroll_depth)))
          : null,
      viewport_height:
        typeof raw.viewport_height === 'number' && Number.isFinite(raw.viewport_height)
          ? Math.min(4000, Math.max(200, Math.round(raw.viewport_height)))
          : null,
      ai_referrer: typeof raw.ai_referrer === 'string' ? raw.ai_referrer.trim().slice(0, 120) : null,
      utm_source: typeof raw.utm_source === 'string' ? raw.utm_source.trim().slice(0, 120) : null,
    };

    const { error } = await supabaseAdmin.from('analytics_events').insert([row]);
    if (error) {
      return NextResponse.json({ ok: true, pendingMigration: true }, { status: 202 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true }, { status: 202 });
  }
}
