'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  Calendar,
  CheckCircle2,
  Edit,
  Eye,
  Globe,
  Image as ImageIcon,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ADMISION_CONFIG } from '@/config/admision';
import { convertImageToWebp, formatBytes } from '@/lib/image-to-webp';

type Announcement = {
  id?: string;
  title: string;
  badge: string;
  body: string;
  image_url: string;
  mode: 'bar' | 'modal' | 'both';
  scope: 'global' | 'routes';
  routes: string[];
  frequency: 'always' | 'once_session' | 'once_day' | 'every_n_days' | 'once_ever';
  frequency_days: number;
  delay_seconds: number;
  cta_label: string;
  cta_href: string;
  dismiss_label: string;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
  priority: number;
};

type MediaAsset = {
  url: string;
  name: string;
  folder: string;
  ext: string;
  sizeBytes: number;
  source: 'public' | 'supabase';
};

const EMPTY_FORM: Announcement = {
  title: '',
  badge: ADMISION_CONFIG.badge,
  body: '',
  image_url: '',
  mode: 'modal',
  scope: 'global',
  routes: ['/'],
  frequency: 'once_day',
  frequency_days: 3,
  delay_seconds: 1,
  cta_label: 'Conocer más',
  cta_href: '/admision',
  dismiss_label: 'Cerrar',
  starts_at: '',
  ends_at: '',
  is_active: true,
  priority: 10,
};

const PRESET_ROUTES = [
  { path: '/', label: 'Inicio (/)' },
  { path: '/admision', label: 'Admisión (/admision)' },
  { path: '/noticias', label: 'Noticias (/noticias)' },
  { path: '/actividades', label: 'Actividades (/actividades)' },
  { path: '/arriendo-salon', label: 'Arriendo Salón' },
  { path: '/economia-fraterna', label: 'Economía Fraterna' },
  { path: '/recursos', label: 'Recursos' },
  { path: '/trabaja-con-nosotros', label: 'Trabaja con Nosotros' },
];

const FREQUENCY_LABELS: Record<Announcement['frequency'], string> = {
  always: 'Siempre (cada carga)',
  once_session: '1 vez por sesión',
  once_day: '1 vez al día (24h)',
  every_n_days: 'Cada N días',
  once_ever: '1 vez por visitante',
};

function AnnouncementPreviewBar({ item, onClose }: { item: Announcement; onClose?: () => void }) {
  return (
    <div className="relative rounded-xl border border-white/10 bg-[#1B2B24] px-4 py-2.5 text-xs text-[#FAF8F5] sm:text-sm">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-2.5 pr-7 text-center">
        {item.badge && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-waldorf-terracotta)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            <Sparkles className="h-3 w-3" /> {item.badge}
          </span>
        )}
        <span className="font-medium">
          <strong className="font-serif">{item.title || 'Título de tu aviso'}</strong>
          {item.body ? ` — ${item.body}` : ''}
        </span>
        {item.cta_label && item.cta_href && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--color-waldorf-mustard)] px-3 py-1 text-xs font-bold text-[#1a2e25]">
            {item.cta_label} <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar vista previa de barra"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/70 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function AnnouncementPreviewCard({ item, onClose }: { item: Announcement; onClose?: () => void }) {
  return (
    <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-[var(--color-waldorf-sage)]/30 bg-[var(--color-waldorf-paper)] text-[var(--color-waldorf-moss)] shadow-2xl">
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar aviso"
        className="absolute right-4 top-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/70"
      >
        <X className="h-4 w-4" />
      </button>

      {item.image_url && (
        <div className="relative h-52 w-full bg-[var(--color-waldorf-cream)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.image_url}
            alt={item.title || 'Vista previa'}
            className="h-full w-full object-cover"
          />
        </div>
      )}

      <div className="space-y-4 p-6 sm:p-8">
        {item.badge && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-waldorf-moss)]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[var(--color-waldorf-moss)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--color-waldorf-terracotta)]" />
            {item.badge}
          </span>
        )}
        <h3 className="font-serif text-2xl font-bold leading-tight sm:text-3xl">
          {item.title || 'Título de tu pop-up'}
        </h3>
        <p className="text-sm leading-relaxed text-[var(--color-waldorf-text-light)] sm:text-base">
          {item.body || 'Aquí aparecerá el mensaje o invitación para las familias.'}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {item.cta_label && item.cta_href ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--color-waldorf-terracotta)] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white">
              {item.cta_label} <ArrowUpRight className="h-4 w-4" />
            </span>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[var(--color-waldorf-sage)]/30 px-5 py-2.5 text-xs font-semibold text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)]"
          >
            {item.dismiss_label || 'Cerrar'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminAnunciosPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Announcement>(EMPTY_FORM);
  const [customRoute, setCustomRoute] = useState('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [showPicker, setShowPicker] = useState(false);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [mediaSearch, setMediaSearch] = useState('');
  const [mediaSource, setMediaSource] = useState<'all' | 'supabase' | 'public'>('all');

  const [previewItem, setPreviewItem] = useState<Announcement | null>(null);

  const loadItems = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/announcements?all=1', { cache: 'no-store' });
      const json = await res.json();
      setItems(json.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setUploadNote(null);
    setShowForm(true);
    setMsg(null);
  };

  const openEdit = (item: Announcement) => {
    setForm({
      ...EMPTY_FORM,
      ...item,
      starts_at: item.starts_at ? item.starts_at.slice(0, 16) : '',
      ends_at: item.ends_at ? item.ends_at.slice(0, 16) : '',
      routes: Array.isArray(item.routes) ? item.routes : ['/'],
    });
    setUploadNote(null);
    setShowForm(true);
    setMsg(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleRoute = (routePath: string) => {
    setForm((prev) => {
      const exists = prev.routes.includes(routePath);
      return {
        ...prev,
        routes: exists ? prev.routes.filter((r) => r !== routePath) : [...prev.routes, routePath],
      };
    });
  };

  const addCustomRoute = () => {
    const clean = customRoute.trim();
    if (!clean) return;
    const normalized = clean.startsWith('/') ? clean : `/${clean}`;
    if (!form.routes.includes(normalized)) {
      setForm((prev) => ({ ...prev, routes: [...prev.routes, normalized] }));
    }
    setCustomRoute('');
  };

  const handleUploadImage = async (fileList: FileList | null) => {
    const rawFile = fileList?.[0];
    if (!rawFile) return;
    setUploadingImage(true);
    setUploadNote(null);
    setMsg(null);
    try {
      const processed = await convertImageToWebp(rawFile, { maxDimension: 1600, quality: 0.85 });
      const fd = new FormData();
      fd.append('file', processed.file);
      const res = await fetch('/api/admin/media', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok || !json.url) {
        throw new Error(json.error || `Error ${res.status} subiendo imagen`);
      }
      setForm((prev) => ({ ...prev, image_url: json.url }));
      if (processed.converted && processed.originalBytes > 0) {
        const savedPct = Math.round((1 - processed.finalBytes / processed.originalBytes) * 100);
        setUploadNote(
          `Convertida a WebP (${formatBytes(processed.originalBytes)} → ${formatBytes(processed.finalBytes)}${savedPct > 0 ? `, -${savedPct}%` : ''}) y subida a la biblioteca.`
        );
      } else {
        setUploadNote(`Subida a la biblioteca (${formatBytes(processed.finalBytes)}).`);
      }
    } catch (err: unknown) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Error subiendo imagen' });
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const openMediaPicker = async () => {
    setShowPicker(true);
    setMediaSearch('');
    setLoadingMedia(true);
    try {
      const res = await fetch('/api/admin/media', { cache: 'no-store' });
      const json = await res.json();
      setMediaAssets(Array.isArray(json.assets) ? json.assets : []);
    } catch {
      setMediaAssets([]);
    } finally {
      setLoadingMedia(false);
    }
  };

  const filteredAssets = useMemo(() => {
    const q = mediaSearch.trim().toLowerCase();
    return mediaAssets.filter((a) => {
      if (mediaSource !== 'all' && a.source !== mediaSource) return false;
      if (!q) return true;
      return a.name.toLowerCase().includes(q) || a.folder.toLowerCase().includes(q);
    });
  }, [mediaAssets, mediaSearch, mediaSource]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch('/api/admin/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          starts_at: form.starts_at ? new Date(form.starts_at).toISOString() : null,
          ends_at: form.ends_at ? new Date(form.ends_at).toISOString() : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error guardando anuncio');
      setShowForm(false);
      setMsg({ type: 'ok', text: 'Anuncio guardado y publicado en vivo.' });
      await loadItems();
    } catch (err: unknown) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Error guardando' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: Announcement) => {
    try {
      const res = await fetch('/api/admin/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...item, is_active: !item.is_active }),
      });
      if (res.ok) await loadItems();
    } catch {
      // ignore
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id || !confirm('¿Eliminar este pop-up/banner?')) return;
    const res = await fetch('/api/admin/announcements', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.ok) await loadItems();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-serif text-3xl font-bold text-[var(--color-waldorf-moss)]">
            Pop-ups, Barras &amp; Avisos por Página
          </h2>
          <p className="mt-1 text-sm text-[var(--color-waldorf-text-light)]">
            Crea uno o varios pop-ups o barras superiores globales o por página, con periodicidad, retardo y fechas de vigencia.
          </p>
        </div>
        <button
          type="button"
          onClick={showForm ? () => setShowForm(false) : openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-waldorf-moss)] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-90"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? 'Cancelar' : 'Nuevo Pop-up / Banner'}
        </button>
      </div>

      {msg && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            msg.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {msg.text}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSave} className="space-y-5 rounded-2xl border border-[var(--color-waldorf-sage)]/25 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
            <h3 className="font-serif text-xl font-bold text-[var(--color-waldorf-moss)]">
              {form.id ? 'Editar Pop-up / Banner' : 'Crear Nuevo Pop-up / Banner'}
            </h3>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setPreviewItem(form)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-waldorf-sage)]/40 px-3 py-1.5 text-xs font-semibold text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)]"
              >
                <Eye className="h-3.5 w-3.5" />
                Previsualizar
              </button>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--color-waldorf-moss)]">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="h-4 w-4 accent-[var(--color-waldorf-moss)]"
                />
                Activo en el sitio
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-gray-600">
                Título / Encabezado *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder={`Ej. Matrículas Abiertas ${ADMISION_CONFIG.title}`}
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[var(--color-waldorf-moss)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-gray-600">
                Etiqueta / Badge
              </label>
              <input
                type="text"
                value={form.badge}
                onChange={(e) => setForm({ ...form, badge: e.target.value })}
                placeholder={`Ej. ${ADMISION_CONFIG.badge} · Cupos Limitados`}
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[var(--color-waldorf-moss)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-gray-600">
              Mensaje / Descripción
            </label>
            <textarea
              rows={3}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              placeholder="Texto breve del aviso o invitación..."
              className="w-full rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-[var(--color-waldorf-moss)]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-gray-600">
                Formato de visualización
              </label>
              <select
                value={form.mode}
                onChange={(e) => setForm({ ...form, mode: e.target.value as Announcement['mode'] })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none"
              >
                <option value="modal">Pop-up emergente</option>
                <option value="bar">Barra superior fija</option>
                <option value="both">Ambos (Barra + Pop-up)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-gray-600">
                Periodicidad
              </label>
              <select
                value={form.frequency}
                onChange={(e) => setForm({ ...form, frequency: e.target.value as Announcement['frequency'] })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none"
              >
                <option value="always">Siempre (cada carga)</option>
                <option value="once_session">1 vez por sesión</option>
                <option value="once_day">1 vez al día (24 hrs)</option>
                <option value="every_n_days">Cada N días</option>
                <option value="once_ever">1 vez por visitante</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-gray-600">
                  {form.frequency === 'every_n_days' ? 'Cada días' : 'Retardo (seg)'}
                </label>
                {form.frequency === 'every_n_days' ? (
                  <input
                    type="number"
                    min={1}
                    value={form.frequency_days}
                    onChange={(e) => setForm({ ...form, frequency_days: Number(e.target.value) || 3 })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  />
                ) : (
                  <input
                    type="number"
                    min={0}
                    value={form.delay_seconds}
                    onChange={(e) => setForm({ ...form, delay_seconds: Number(e.target.value) || 0 })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  />
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-gray-600">
                  Prioridad
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: Number(e.target.value) || 10 })}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-gray-200 bg-[var(--color-waldorf-paper)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-waldorf-moss)]">
                Alcance por página
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, scope: 'global' })}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    form.scope === 'global'
                      ? 'bg-[var(--color-waldorf-moss)] text-white'
                      : 'border border-gray-200 bg-white text-gray-700'
                  }`}
                >
                  Todo el sitio (Global)
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, scope: 'routes' })}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    form.scope === 'routes'
                      ? 'bg-[var(--color-waldorf-moss)] text-white'
                      : 'border border-gray-200 bg-white text-gray-700'
                  }`}
                >
                  Solo páginas elegidas
                </button>
              </div>
            </div>

            {form.scope === 'routes' && (
              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap gap-2">
                  {PRESET_ROUTES.map((r) => {
                    const active = form.routes.includes(r.path);
                    return (
                      <button
                        key={r.path}
                        type="button"
                        onClick={() => toggleRoute(r.path)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'bg-[var(--color-waldorf-terracotta)] text-white'
                            : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {r.label}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customRoute}
                    onChange={(e) => setCustomRoute(e.target.value)}
                    placeholder="Agregar ruta custom (ej. /ciudades/frutillar o /noticias/*)"
                    className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={addCustomRoute}
                    className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Agregar ruta
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-gray-600">
                Texto Botón (CTA)
              </label>
              <input
                type="text"
                value={form.cta_label}
                onChange={(e) => setForm({ ...form, cta_label: e.target.value })}
                placeholder="Ej. Postular aquí"
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-gray-600">
                Enlace Botón (URL)
              </label>
              <input
                type="text"
                value={form.cta_href}
                onChange={(e) => setForm({ ...form, cta_href: e.target.value })}
                placeholder="/admision o https://..."
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Selector de Imagen: Subir del equipo (auto WebP) + Galería + URL */}
          <div className="space-y-3 rounded-xl border border-gray-200 bg-[var(--color-waldorf-paper)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[var(--color-waldorf-moss)]">
                Imagen del Pop-up (opcional · se convierte a WebP al subir)
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUploadImage(e.target.files)}
                />
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-waldorf-moss)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                >
                  {uploadingImage ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                  {uploadingImage ? 'Optimizando a WebP…' : 'Subir del equipo'}
                </button>
                <button
                  type="button"
                  onClick={openMediaPicker}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-waldorf-moss)] hover:bg-gray-50"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  Elegir de la galería
                </button>
                {form.image_url && (
                  <button
                    type="button"
                    onClick={() => {
                      setForm({ ...form, image_url: '' });
                      setUploadNote(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Quitar
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="h-20 w-32 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-[var(--color-waldorf-cream)]">
                {form.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.image_url} alt="Miniatura pop-up" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-gray-400">
                    <ImageIcon className="h-6 w-6" />
                  </div>
                )}
              </div>
              <div className="flex-1 space-y-1.5">
                <input
                  type="text"
                  value={form.image_url}
                  onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                  placeholder="O pega una URL: /imagenes-web/galeria3.webp o https://..."
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-waldorf-moss)]"
                />
                {uploadNote && (
                  <p className="text-xs font-medium text-emerald-700">{uploadNote}</p>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-gray-600">
                Vigencia desde (opcional)
              </label>
              <input
                type="datetime-local"
                value={form.starts_at}
                onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-gray-600">
                Vigencia hasta (opcional)
              </label>
              <input
                type="datetime-local"
                value={form.ends_at}
                onChange={(e) => setForm({ ...form, ends_at: e.target.value })}
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Vista previa en tiempo real dentro del editor */}
          <div className="space-y-4 rounded-2xl border border-[var(--color-waldorf-sage)]/25 bg-[var(--color-waldorf-cream)]/70 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-waldorf-moss)]">
                Vista previa en vivo
              </span>
              <button
                type="button"
                onClick={() => setPreviewItem(form)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-waldorf-moss)] shadow-sm ring-1 ring-gray-200 hover:bg-gray-50"
              >
                <Eye className="h-3.5 w-3.5" />
                Abrir pantalla completa
              </button>
            </div>

            {(form.mode === 'bar' || form.mode === 'both') && (
              <AnnouncementPreviewBar item={form} />
            )}

            {(form.mode === 'modal' || form.mode === 'both') && (
              <div className="flex justify-center pt-1">
                <AnnouncementPreviewCard item={form} />
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPreviewItem(form)}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-waldorf-sage)]/40 bg-white px-5 py-2.5 text-sm font-semibold text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)]"
            >
              <Eye className="h-4 w-4" />
              Previsualizar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-waldorf-moss)] px-6 py-2.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Guardar Anuncio
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[var(--color-waldorf-moss)]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-white p-5 shadow-sm md:flex-row md:items-center"
            >
              <div className="flex min-w-0 items-center gap-4">
                {item.image_url && (
                  <div className="hidden h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-gray-100 bg-[var(--color-waldorf-cream)] sm:block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.image_url} alt={item.title} className="h-full w-full object-cover" />
                  </div>
                )}
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        item.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {item.is_active ? 'Activo' : 'Pausado'}
                    </span>
                    <span className="rounded-full bg-[var(--color-waldorf-cream)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--color-waldorf-moss)]">
                      {item.mode === 'both' ? 'Barra + Pop-up' : item.mode === 'bar' ? 'Barra superior' : 'Pop-up'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500">
                      <Globe className="h-3.5 w-3.5" />
                      {item.scope === 'global' ? 'Global' : (item.routes || []).join(', ')}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500">
                      <Calendar className="h-3.5 w-3.5" />
                      {FREQUENCY_LABELS[item.frequency]}
                    </span>
                  </div>
                  <h4 className="font-serif text-lg font-bold text-[var(--color-waldorf-moss)]">{item.title}</h4>
                  {item.body && <p className="line-clamp-2 text-sm text-gray-600">{item.body}</p>}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewItem(item)}
                  className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)]"
                  title="Previsualizar"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Ver
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleActive(item)}
                  className="rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  {item.is_active ? 'Pausar' : 'Activar'}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="rounded-xl border border-blue-200 p-2 text-blue-600 hover:bg-blue-50"
                  title="Editar"
                >
                  <Edit className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="rounded-xl border border-red-200 p-2 text-red-600 hover:bg-red-50"
                  title="Eliminar"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}

          {items.length === 0 && (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
              <Bell className="mx-auto mb-2 h-6 w-6 text-gray-400" />
              Aún no hay pop-ups o barras configuradas. Haz clic en <strong>Nuevo Pop-up / Banner</strong> para crear el primero.
            </div>
          )}
        </div>
      )}

      {/* Modal Selector de Galería */}
      {showPicker && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowPicker(false);
          }}
        >
          <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <h3 className="font-serif text-lg font-bold text-[var(--color-waldorf-moss)]">
                Elegir imagen de la biblioteca
              </h3>
              <button
                type="button"
                onClick={() => setShowPicker(false)}
                className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 px-5 py-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={mediaSearch}
                  onChange={(e) => setMediaSearch(e.target.value)}
                  placeholder="Buscar por nombre o carpeta…"
                  className="w-full rounded-xl border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[var(--color-waldorf-moss)]"
                />
              </div>
              {(['all', 'supabase', 'public'] as const).map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setMediaSource(src)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                    mediaSource === src
                      ? 'bg-[var(--color-waldorf-moss)] text-white'
                      : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {src === 'all' ? 'Todas' : src === 'supabase' ? 'Subidas (Storage)' : 'Sitio (public/)'}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {loadingMedia ? (
                <div className="flex h-48 items-center justify-center gap-2 text-sm text-gray-500">
                  <Loader2 className="h-5 w-5 animate-spin" /> Cargando galería…
                </div>
              ) : filteredAssets.length === 0 ? (
                <p className="py-12 text-center text-sm text-gray-500">
                  No se encontraron imágenes con ese filtro.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {filteredAssets.map((asset) => (
                    <button
                      key={`${asset.source}-${asset.url}`}
                      type="button"
                      onClick={() => {
                        setForm((prev) => ({ ...prev, image_url: asset.url }));
                        setUploadNote(null);
                        setShowPicker(false);
                      }}
                      className="group overflow-hidden rounded-xl border border-gray-200 bg-[var(--color-waldorf-paper)] text-left transition hover:border-[var(--color-waldorf-moss)] hover:shadow-md"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--color-waldorf-cream)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={asset.url}
                          alt={asset.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition group-hover:scale-105"
                        />
                        <span className="absolute right-1.5 top-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                          {asset.ext}
                        </span>
                      </div>
                      <div className="p-2">
                        <p className="truncate text-xs font-semibold text-[var(--color-waldorf-moss)]">
                          {asset.name}
                        </p>
                        <p className="truncate text-[10px] text-gray-500">
                          {asset.source === 'supabase' ? 'Storage' : asset.folder}
                          {asset.sizeBytes ? ` · ${formatBytes(asset.sizeBytes)}` : ''}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Previsualización Pantalla Completa */}
      {previewItem && (
        <div
          className="fixed inset-0 z-[95] flex flex-col bg-[#0B1710]/80 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewItem(null);
          }}
        >
          {(previewItem.mode === 'bar' || previewItem.mode === 'both') && (
            <div className="w-full p-2">
              <AnnouncementPreviewBar item={previewItem} onClose={() => setPreviewItem(null)} />
            </div>
          )}

          <div
            className="flex flex-1 flex-col items-center justify-center gap-4 p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setPreviewItem(null);
            }}
          >
            {previewItem.mode === 'bar' ? (
              <div className="rounded-2xl bg-white/95 px-6 py-4 text-center text-sm text-[var(--color-waldorf-moss)] shadow-xl">
                Vista previa de la barra superior fija.
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="ml-3 rounded-lg bg-[var(--color-waldorf-moss)] px-3 py-1 text-xs font-bold text-white"
                >
                  Cerrar vista previa
                </button>
              </div>
            ) : (
              <>
                <AnnouncementPreviewCard item={previewItem} onClose={() => setPreviewItem(null)} />
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
                >
                  Cerrar vista previa
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
