import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { supabaseAdmin } from '@/lib/supabase-admin';

export const dynamic = 'force-dynamic';

type MediaAsset = {
  url: string;
  name: string;
  folder: string;
  ext: string;
  sizeBytes: number;
  source: 'public' | 'supabase';
  recommendedAlt: string;
};

const IMAGE_EXTS = new Set(['.webp', '.avif', '.png', '.jpg', '.jpeg', '.svg']);

function buildRecommendedAlt(filename: string, folder: string): string {
  const base = filename
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\d{6,}\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const label = base ? base.charAt(0).toUpperCase() + base.slice(1) : 'Recurso visual';
  return `${label} — ${folder.replace('/', ' ')} | Colegio Waldorf Trekan Puerto Varas`;
}

function scanFolder(absDir: string, publicPrefix: string, maxItems: number, out: MediaAsset[]) {
  if (out.length >= maxItems) return;
  let entries: fs.Dirent[] = [];
  try {
    entries = fs.readdirSync(absDir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (out.length >= maxItems) return;
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.join(absDir, entry.name);
    if (entry.isDirectory()) {
      scanFolder(fullPath, `${publicPrefix}/${entry.name}`, maxItems, out);
      continue;
    }
    const ext = path.extname(entry.name).toLowerCase();
    if (!IMAGE_EXTS.has(ext)) continue;
    let sizeBytes = 0;
    try {
      sizeBytes = fs.statSync(fullPath).size;
    } catch {
      continue;
    }
    out.push({
      url: `${publicPrefix}/${entry.name}`,
      name: entry.name,
      folder: publicPrefix.replace(/^\/+/, ''),
      ext: ext.replace('.', ''),
      sizeBytes,
      source: 'public',
      recommendedAlt: buildRecommendedAlt(entry.name, publicPrefix.replace(/^\/+/, '')),
    });
  }
}

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const assets: MediaAsset[] = [];
  const cwd = process.cwd();
  const roots: Array<{ dir: string; prefix: string }> = [
    { dir: path.join(cwd, 'public', 'assets', 'bento'), prefix: '/assets/bento' },
    { dir: path.join(cwd, 'public', 'assets', 'marca-oficial'), prefix: '/assets/marca-oficial' },
    { dir: path.join(cwd, 'public', 'assets', 'pedagogia'), prefix: '/assets/pedagogia' },
    { dir: path.join(cwd, 'public', 'assets', 'pilares'), prefix: '/assets/pilares' },
    { dir: path.join(cwd, 'public', 'assets', 'noticias'), prefix: '/assets/noticias' },
    { dir: path.join(cwd, 'public', 'assets', 'galeria'), prefix: '/assets/galeria' },
    { dir: path.join(cwd, 'public', 'assets', 'email'), prefix: '/assets/email' },
    { dir: path.join(cwd, 'public', 'brand'), prefix: '/brand' },
    { dir: path.join(cwd, 'public', 'imagenes-web'), prefix: '/imagenes-web' },
    { dir: path.join(cwd, 'public', 'images'), prefix: '/images' },
  ];

  for (const r of roots) {
    scanFolder(r.dir, r.prefix, 180, assets);
  }

  // Intentar listar archivos recientes en bucket trekan_media (máximo 40)
  try {
    const { data: storageFiles } = await supabaseAdmin.storage
      .from('trekan_media')
      .list('', { limit: 40, sortBy: { column: 'created_at', order: 'desc' } });

    if (storageFiles) {
      for (const f of storageFiles) {
        if (!f.name || f.name.startsWith('.')) continue;
        const ext = path.extname(f.name).toLowerCase();
        if (!IMAGE_EXTS.has(ext)) continue;
        const { data: pub } = supabaseAdmin.storage.from('trekan_media').getPublicUrl(f.name);
        assets.push({
          url: pub.publicUrl,
          name: f.name,
          folder: 'supabase/trekan_media',
          ext: ext.replace('.', ''),
          sizeBytes: Number((f.metadata as { size?: number } | null)?.size || 0),
          source: 'supabase',
          recommendedAlt: buildRecommendedAlt(f.name, 'trekan media'),
        });
      }
    }
  } catch {
    // Bucket opcional o sin acceso
  }

  const modernCount = assets.filter((a) => a.ext === 'webp' || a.ext === 'avif' || a.ext === 'svg').length;
  const legacyCount = assets.filter((a) => a.ext === 'jpg' || a.ext === 'jpeg' || a.ext === 'png').length;

  return NextResponse.json({
    total: assets.length,
    modernCount,
    legacyCount,
    assets,
  });
}

const ALLOWED_PUBLIC_PREFIXES = [
  '/assets/bento/',
  '/assets/marca-oficial/',
  '/assets/pedagogia/',
  '/assets/pilares/',
  '/assets/noticias/',
  '/assets/galeria/',
  '/assets/email/',
  '/brand/',
  '/imagenes-web/',
  '/images/',
];

export async function DELETE(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: { source?: 'public' | 'supabase'; url?: string; name?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 });
  }

  const { source, url, name } = body;
  if (!source || !url) {
    return NextResponse.json({ error: 'Faltan parámetros source y url' }, { status: 400 });
  }

  if (source === 'supabase') {
    const marker = '/trekan_media/';
    const idx = url.indexOf(marker);
    const objectPath = idx >= 0 ? decodeURIComponent(url.slice(idx + marker.length)) : name;
    if (!objectPath || objectPath.includes('..')) {
      return NextResponse.json({ error: 'Ruta de Storage inválida' }, { status: 400 });
    }
    const { error } = await supabaseAdmin.storage.from('trekan_media').remove([objectPath]);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, deleted: objectPath, source: 'supabase' });
  }

  if (source === 'public') {
    if (!ALLOWED_PUBLIC_PREFIXES.some((p) => url.startsWith(p))) {
      return NextResponse.json({ error: 'Carpeta pública no permitida' }, { status: 403 });
    }
    const publicRoot = path.resolve(process.cwd(), 'public');
    const targetPath = path.resolve(publicRoot, url.replace(/^\/+/, ''));
    if (!targetPath.startsWith(publicRoot + path.sep)) {
      return NextResponse.json({ error: 'Ruta inválida' }, { status: 400 });
    }
    try {
      if (!fs.existsSync(targetPath)) {
        return NextResponse.json({ error: 'El archivo ya no existe' }, { status: 404 });
      }
      fs.unlinkSync(targetPath);
      return NextResponse.json({ ok: true, deleted: url, source: 'public' });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'EROFS' || code === 'EACCES') {
        return NextResponse.json(
          {
            error:
              'En producción (Vercel) los archivos locales de public/ son de solo lectura; elimínalos desde Git o usa Supabase Storage.',
          },
          { status: 400 }
        );
      }
      return NextResponse.json({ error: 'No se pudo eliminar el archivo local' }, { status: 500 });
    }
  }

  return NextResponse.json({ error: 'Origen no soportado' }, { status: 400 });
}

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Archivo requerido' }, { status: 400 });
    }
    const ext = path.extname(file.name).toLowerCase() || '.webp';
    const safeName = file.name
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .slice(0, 48);
    const objectName = `cms-${safeName || 'imagen'}-${Date.now()}${ext}`;
    const arrayBuffer = await file.arrayBuffer();

    const { error } = await supabaseAdmin.storage
      .from('trekan_media')
      .upload(objectName, Buffer.from(arrayBuffer), {
        contentType: file.type || 'image/webp',
        upsert: false,
      });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const { data: pub } = supabaseAdmin.storage.from('trekan_media').getPublicUrl(objectName);
    return NextResponse.json({ ok: true, url: pub.publicUrl, name: objectName });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error subiendo archivo' },
      { status: 500 }
    );
  }
}
