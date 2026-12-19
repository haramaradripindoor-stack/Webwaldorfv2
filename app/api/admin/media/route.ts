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
