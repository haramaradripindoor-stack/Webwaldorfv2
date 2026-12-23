import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { supabaseAdmin } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdmin();
  const isAdmin = auth.authorized;

  const { data, error } = await supabaseAdmin
    .from('site_pages_content')
    .select('key, value, kind, page_path, label, updated_at');

  if (error) {
    return NextResponse.json({ items: {}, isAdmin, error: error.message }, { status: 200 });
  }

  const items: Record<string, string> = {};
  for (const row of data || []) {
    if (row.key && typeof row.value === 'string') {
      items[row.key] = row.value;
    }
  }

  return NextResponse.json({ items, entries: data || [], isAdmin });
}

export async function PUT(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: {
    key?: string;
    value?: string;
    kind?: string;
    page_path?: string;
    label?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 });
  }

  const key = body.key?.trim();
  if (!key || typeof body.value !== 'string') {
    return NextResponse.json({ error: 'Faltan key o value' }, { status: 400 });
  }

  const pagePath = body.page_path?.trim() || '/';
  const { error } = await supabaseAdmin.from('site_pages_content').upsert(
    {
      key,
      value: body.value,
      kind: body.kind || 'text',
      page_path: pagePath,
      label: body.label || key,
      updated_at: new Date().toISOString(),
      updated_by: auth.user?.email || 'admin',
    },
    { onConflict: 'key' }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath(pagePath);
  revalidatePath('/', 'layout');

  return NextResponse.json({ ok: true, key, value: body.value });
}

export async function DELETE(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: { key?: string; page_path?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 });
  }

  const key = body.key?.trim();
  if (!key) {
    return NextResponse.json({ error: 'Falta key' }, { status: 400 });
  }

  const { error } = await supabaseAdmin.from('site_pages_content').delete().eq('key', key);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath(body.page_path?.trim() || '/');
  revalidatePath('/', 'layout');

  return NextResponse.json({ ok: true, deleted: key });
}
