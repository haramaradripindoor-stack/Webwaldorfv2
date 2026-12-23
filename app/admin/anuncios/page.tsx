'use client';

import { useEffect, useState } from 'react';
import { Bell, Calendar, CheckCircle2, Globe, Loader2, Plus, Trash2, Edit, X, Eye } from 'lucide-react';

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

const EMPTY_FORM: Announcement = {
  title: '',
  badge: 'Admisión 2027',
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

export default function AdminAnunciosPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Announcement>(EMPTY_FORM);
  const [customRoute, setCustomRoute] = useState('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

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
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-waldorf-sage)]">
            Estándar Agencia · Banner Dual &amp; Pop-ups Multi-Página
          </p>
          <h2 className="font-serif text-3xl font-bold text-[var(--color-waldorf-moss)]">
            Pop-ups, Barras &amp; Avisos por Página
          </h2>
          <p className="mt-1 text-sm text-[var(--color-waldorf-text-light)]">
            Crea uno o varios pop-ups o barras superiores distintos por página o globales, con periodicidad, retardo y fechas de vigencia.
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
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h3 className="font-serif text-xl font-bold text-[var(--color-waldorf-moss)]">
              {form.id ? 'Editar Pop-up / Banner' : 'Crear Nuevo Pop-up / Banner'}
            </h3>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[var(--color-waldorf-moss)] cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                className="h-4 w-4 accent-[var(--color-waldorf-moss)]"
              />
              Activo en el sitio
            </label>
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
                placeholder="Ej. Matrículas Abiertas Admisión 2027"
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
                placeholder="Ej. Admisión 2027 · Cupos Limitados"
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

          <div className="rounded-xl border border-gray-200 bg-[var(--color-waldorf-paper)] p-4 space-y-3">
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
                      : 'bg-white border border-gray-200 text-gray-700'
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
                      : 'bg-white border border-gray-200 text-gray-700'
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
                            : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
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
                    className="rounded-lg bg-white border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Agregar ruta
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-gray-600">
                Imagen Pop-up (URL opcional)
              </label>
              <input
                type="text"
                value={form.image_url}
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                placeholder="/imagenes-web/galeria3.webp"
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
              />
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

          <div className="flex justify-end gap-3 pt-2">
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
              <div className="space-y-1.5">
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
                {item.body && <p className="text-sm text-gray-600 line-clamp-2">{item.body}</p>}
              </div>

              <div className="flex shrink-0 items-center gap-2">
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
    </div>
  );
}
