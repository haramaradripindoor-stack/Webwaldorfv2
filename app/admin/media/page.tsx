'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Check, Image as ImageIcon, Loader2, Search, AlertTriangle, CheckCircle2, Trash2, Upload } from 'lucide-react';
import { convertImageToWebp } from '@/lib/image-to-webp';

type MediaAsset = {
  url: string;
  name: string;
  folder: string;
  ext: string;
  sizeBytes: number;
  source: 'public' | 'supabase';
  recommendedAlt: string;
};

type MediaResponse = {
  total: number;
  modernCount: number;
  legacyCount: number;
  assets: MediaAsset[];
};

function formatKB(bytes: number): string {
  if (!bytes) return '—';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function AdminMediaPage() {
  const [data, setData] = useState<MediaResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState<'all' | 'modern' | 'legacy' | 'supabase'>('all');
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [actionStatus, setActionStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadMedia = useCallback(async () => {
    const res = await fetch('/api/admin/media');
    if (!res.ok) throw new Error(`Error ${res.status} cargando inventario multimedia`);
    const json = (await res.json()) as MediaResponse;
    setData(json);
  }, []);

  useEffect(() => {
    let active = true;
    loadMedia()
      .catch((err: Error) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadMedia]);

  const filtered = useMemo(() => {
    const assets = data?.assets || [];
    const q = search.trim().toLowerCase();
    return assets
      .filter((a) => {
        if (formatFilter === 'modern') return a.ext === 'webp' || a.ext === 'avif' || a.ext === 'svg';
        if (formatFilter === 'legacy') return a.ext === 'jpg' || a.ext === 'jpeg' || a.ext === 'png';
        if (formatFilter === 'supabase') return a.source === 'supabase';
        return true;
      })
      .filter((a) => {
        if (!q) return true;
        return (
          a.name.toLowerCase().includes(q) ||
          a.folder.toLowerCase().includes(q) ||
          a.recommendedAlt.toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [data, search, formatFilter]);

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedUrl(key);
      setTimeout(() => setCopiedUrl((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // Sin acceso a portapapeles
    }
  };

  const handleDelete = async (asset: MediaAsset) => {
    const key = `${asset.source}-${asset.url}`;
    if (!confirm(`¿Eliminar "${asset.name}" (${asset.source === 'supabase' ? 'Supabase Storage' : 'public/'})? Esta acción no se puede deshacer.`)) {
      return;
    }
    setDeletingKey(key);
    setActionStatus(null);
    try {
      const res = await fetch('/api/admin/media', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: asset.source, url: asset.url, name: asset.name }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `Error ${res.status}`);
      setData((prev) => {
        if (!prev) return prev;
        const remaining = prev.assets.filter((a) => `${a.source}-${a.url}` !== key);
        return {
          total: remaining.length,
          modernCount: remaining.filter((a) => a.ext === 'webp' || a.ext === 'avif' || a.ext === 'svg').length,
          legacyCount: remaining.filter((a) => a.ext === 'jpg' || a.ext === 'jpeg' || a.ext === 'png').length,
          assets: remaining,
        };
      });
    } catch (err: unknown) {
      setActionStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error al eliminar archivo',
      });
    } finally {
      setDeletingKey(null);
    }
  };

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setActionStatus(null);
    let uploadedCount = 0;
    try {
      for (const file of Array.from(files)) {
        const processed = await convertImageToWebp(file, { maxDimension: 1800, quality: 0.85 });
        const fd = new FormData();
        fd.append('file', processed.file);
        const res = await fetch('/api/admin/media', { method: 'POST', body: fd });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || `Error ${res.status} subiendo ${file.name}`);
        uploadedCount += 1;
      }
      await loadMedia();
      setActionStatus({
        type: 'ok',
        text:
          uploadedCount === 1
            ? 'Imagen optimizada a WebP y subida a Supabase Storage (trekan_media).'
            : `${uploadedCount} imágenes optimizadas a WebP y subidas a Supabase Storage (trekan_media).`,
      });
    } catch (err: unknown) {
      setActionStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error al subir archivo',
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center gap-3 text-[var(--color-waldorf-moss)]">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="text-sm font-medium">Inventariando recursos visuales…</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-[#A84126]/30 bg-[#FDFBF7] p-6 text-[#A84126]">
        <p className="font-semibold">No se pudo cargar la biblioteca de medios</p>
        <p className="mt-1 text-sm">{error || 'Sin respuesta del servidor'}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-waldorf-sage)]">
            LIDR Core 3 · Biblioteca Multimedia
          </p>
          <h2 className="font-serif text-3xl font-bold text-[var(--color-waldorf-moss)]">
            Inventario Visual &amp; Auditoría de Formatos
          </h2>
          <p className="mt-1 text-sm text-[var(--color-waldorf-text-light)]">
            Audita recursos locales (`public/`) y del bucket `trekan_media`, sugiere texto `alt` y prioriza formatos `webp`/`avif`.
          </p>
        </div>
        <div className="shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleUpload(e.target.files)}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-waldorf-moss)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--color-waldorf-moss)]/90 disabled:opacity-60"
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {uploading ? 'Subiendo…' : 'Subir imagen'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-[var(--color-waldorf-paper)] p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-waldorf-text-light)]">
            Total indexado
          </p>
          <p className="mt-2 font-serif text-3xl font-bold text-[var(--color-waldorf-moss)]">
            {data.total}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--color-waldorf-sage)]/25 bg-[var(--color-waldorf-paper)] p-5">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--color-waldorf-sage)]">
            <CheckCircle2 className="h-3.5 w-3.5" /> WebP / AVIF / SVG
          </p>
          <p className="mt-2 font-serif text-3xl font-bold text-[var(--color-waldorf-moss)]">
            {data.modernCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#A84126]/20 bg-[var(--color-waldorf-paper)] p-5">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#A84126]">
            <AlertTriangle className="h-3.5 w-3.5" /> JPG / PNG (migrar a WebP)
          </p>
          <p className="mt-2 font-serif text-3xl font-bold text-[#A84126]">
            {data.legacyCount}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por archivo, carpeta o alt…"
            className="w-full rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-[var(--color-waldorf-cream)] py-2 pl-9 pr-3 text-sm outline-none focus:border-[var(--color-waldorf-moss)]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'modern', label: 'WebP/AVIF/SVG' },
              { id: 'legacy', label: 'JPG/PNG' },
              { id: 'supabase', label: 'Supabase' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFormatFilter(f.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                formatFilter === f.id
                  ? 'bg-[var(--color-waldorf-moss)] text-white'
                  : 'border border-[var(--color-waldorf-sage)]/30 bg-[var(--color-waldorf-paper)] text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {actionStatus && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            actionStatus.type === 'ok'
              ? 'border-[var(--color-waldorf-sage)]/30 bg-[var(--color-waldorf-paper)] text-[var(--color-waldorf-moss)]'
              : 'border-[#A84126]/30 bg-[#FDFBF7] text-[#A84126]'
          }`}
        >
          {actionStatus.text}
        </div>
      )}

      <p className="text-xs text-[var(--color-waldorf-text-light)]">
        Mostrando {filtered.length} de {data.total} activos (máximo 60 tarjetas simultáneas por rendimiento).
      </p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((asset) => {
          const isModern = asset.ext === 'webp' || asset.ext === 'avif' || asset.ext === 'svg';
          const isHeavy = asset.sizeBytes > 350 * 1024;
          return (
            <article
              key={`${asset.source}-${asset.url}`}
              className="overflow-hidden rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-white shadow-sm"
            >
              <div className="relative flex h-40 items-center justify-center bg-[var(--color-waldorf-cream)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={asset.url}
                  alt={asset.recommendedAlt}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span
                  className={`absolute right-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    isModern
                      ? 'bg-[var(--color-waldorf-moss)] text-white'
                      : 'bg-[#A84126] text-white'
                  }`}
                >
                  {asset.ext}
                </span>
              </div>

              <div className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[var(--color-waldorf-moss)]">
                      {asset.name}
                    </p>
                    <p className="truncate text-xs text-[var(--color-waldorf-text-light)]">
                      {asset.folder}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      isHeavy
                        ? 'bg-[#A84126]/10 text-[#A84126]'
                        : 'bg-[var(--color-waldorf-cream)] text-[var(--color-waldorf-text-light)]'
                    }`}
                  >
                    {formatKB(asset.sizeBytes)}
                  </span>
                </div>

                <p className="line-clamp-2 rounded-lg bg-[var(--color-waldorf-paper)] p-2 text-[11px] text-[var(--color-waldorf-text-light)]">
                  <span className="font-semibold text-[var(--color-waldorf-moss)]">Alt sugerido:</span>{' '}
                  {asset.recommendedAlt}
                </p>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => copyText(asset.url, asset.url)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-[var(--color-waldorf-cream)] px-3 py-2 text-xs font-semibold text-[var(--color-waldorf-moss)] hover:bg-[#EAE6DF]"
                  >
                    {copiedUrl === asset.url ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copiar URL
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(asset.recommendedAlt, `alt:${asset.url}`)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-white px-3 py-2 text-xs font-semibold text-[var(--color-waldorf-sage)] hover:bg-[var(--color-waldorf-cream)]"
                  >
                    {copiedUrl === `alt:${asset.url}` ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <ImageIcon className="h-3.5 w-3.5" />
                    )}
                    Alt
                  </button>
                  <button
                    type="button"
                    disabled={deletingKey === `${asset.source}-${asset.url}`}
                    onClick={() => handleDelete(asset)}
                    title="Eliminar archivo"
                    className="flex items-center justify-center rounded-xl border border-[#A84126]/30 bg-white px-2.5 py-2 text-xs font-semibold text-[#A84126] hover:bg-[#A84126]/10 disabled:opacity-50"
                  >
                    {deletingKey === `${asset.source}-${asset.url}` ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
