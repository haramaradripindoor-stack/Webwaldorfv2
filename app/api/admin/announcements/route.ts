import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { supabaseAdmin } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const all = searchParams.get('all') === '1';

  if (all) {
    const auth = await requireAdmin();
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { data, error } = await supabaseAdmin
      .from('site_announcements')
      .select('*')
      .order('priority', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ items: [], error: error.message }, { status: 200 });
    }
    return NextResponse.json({ items: data || [] });
  }

  const { data, error } = await supabaseAdmin
    .from('site_announcements')
    .select('*')
    .eq('is_active', true)
    .order('priority', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ items: [] }, { status: 200 });
  }

  return NextResponse.json({ items: data || [] });
}

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 });
  }

  const title = String(body.title || '').trim();
  if (!title) {
    return NextResponse.json({ error: 'El título es obligatorio' }, { status: 400 });
  }

  const payload = {
    title,
    badge: String(body.badge || '').trim(),
    body: String(body.body || '').trim(),
    image_url: String(body.image_url || '').trim(),
    mode: ['bar', 'modal', 'both'].includes(String(body.mode)) ? String(body.mode) : 'modal',
    scope: ['global', 'routes'].includes(String(body.scope)) ? String(body.scope) : 'global',
    routes: Array.isArray(body.routes) ? body.routes.map((r) => String(r).trim()).filter(Boolean) : [],
    frequency: ['always', 'once_session', 'once_day', 'every_n_days', 'once_ever'].includes(String(body.frequency))
      ? String(body.frequency)
      : 'once_day',
    frequency_days: Math.max(1, Number(body.frequency_days) || 3),
    delay_seconds: Math.max(0, Number(body.delay_seconds) || 0),
    cta_label: String(body.cta_label || '').trim(),
    cta_href: String(body.cta_href || '').trim(),
    dismiss_label: String(body.dismiss_label || 'Cerrar').trim() || 'Cerrar',
    starts_at: body.starts_at ? String(body.starts_at) : null,
    ends_at: body.ends_at ? String(body.ends_at) : null,
    is_active: body.is_active !== false,
    priority: Number(body.priority) || 10,
    updated_at: new Date().toISOString(),
  };

  const id = body.id ? String(body.id) : null;
  const { data, error } = id
    ? await supabaseAdmin.from('site_announcements').update(payload).eq('id', id).select().single()
    : await supabaseAdmin.from('site_announcements').insert([payload]).select().single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true, item: data });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: { id?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 });
  }

  if (!body.id) {
    return NextResponse.json({ error: 'Falta id' }, { status: 400 });
  }

  const { error } = await supabaseAdmin.from('site_announcements').delete().eq('id', body.id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true });
}
