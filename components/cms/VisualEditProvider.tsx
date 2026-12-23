'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Eye, Image as ImageIcon, Loader2, Pencil, RotateCcw, Save, Search, Upload, X } from 'lucide-react';

export interface VisualEditTarget {
  key: string;
  label: string;
  kind: 'text' | 'textarea' | 'heading' | 'image';
  defaultValue: string;
  pagePath?: string;
}

interface MediaAsset {
  url: string;
  name: string;
  folder: string;
}

interface VisualEditContextValue {
  isAdmin: boolean;
  isEditMode: boolean;
  toggleEditMode: () => void;
  getValue: (key: string, defaultValue: string) => string;
  openEditor: (target: VisualEditTarget) => void;
}

const VisualEditContext = createContext<VisualEditContextValue>({
  isAdmin: false,
  isEditMode: false,
  toggleEditMode: () => undefined,
  getValue: (_k, def) => def,
  openEditor: () => undefined,
});

const VISUAL_EDIT_KEY = 'trekan_visual_edit_mode';

export function useVisualEdit() {
  return useContext(VisualEditContext);
}

export function VisualEditProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [items, setItems] = useState<Record<string, string>>({});
  const [isAdmin, setIsAdmin] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  const [activeTarget, setActiveTarget] = useState<VisualEditTarget | null>(null);
  const [draftValue, setDraftValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [mediaSearch, setMediaSearch] = useState('');
  const [loadingMedia, setLoadingMedia] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/site-content', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.items) setItems(data.items);
        const admin = Boolean(data.isAdmin);
        setIsAdmin(admin);
        if (admin) {
          const urlEdit = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('edit') === '1';
          const storedEdit = typeof window !== 'undefined' && window.sessionStorage.getItem(VISUAL_EDIT_KEY) === '1';
          if (urlEdit || storedEdit) {
            setIsEditMode(true);
            try {
              window.sessionStorage.setItem(VISUAL_EDIT_KEY, '1');
            } catch {
              // ignore
            }
          }
        }
      })
      .catch(() => {
        // silent fallback to built-in defaults
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleEditMode = useCallback(() => {
    setIsEditMode((prev) => {
      const next = !prev;
      try {
        window.sessionStorage.setItem(VISUAL_EDIT_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const getValue = useCallback(
    (key: string, defaultValue: string) => {
      const val = items[key];
      return typeof val === 'string' && val.length > 0 ? val : defaultValue;
    },
    [items]
  );

  const openEditor = useCallback(
    (target: VisualEditTarget) => {
      if (!isAdmin || !isEditMode) return;
      setActiveTarget(target);
      setDraftValue(getValue(target.key, target.defaultValue));
      setFeedback(null);
      setShowMediaPicker(false);
    },
    [isAdmin, isEditMode, getValue]
  );

  const handleLoadMedia = async () => {
    setShowMediaPicker((prev) => !prev);
    if (mediaAssets.length > 0) return;
    setLoadingMedia(true);
    try {
      const res = await fetch('/api/admin/media');
      if (res.ok) {
        const json = await res.json();
        setMediaAssets(json.assets || []);
      }
    } finally {
      setLoadingMedia(false);
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/media', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error subiendo imagen');
      setDraftValue(json.url);
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : 'Error subiendo archivo');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async () => {
    if (!activeTarget) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/site-content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: activeTarget.key,
          value: draftValue,
          kind: activeTarget.kind,
          page_path: activeTarget.pagePath || pathname || '/',
          label: activeTarget.label,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'No se pudo guardar');
      setItems((prev) => ({ ...prev, [activeTarget.key]: draftValue }));
      setActiveTarget(null);
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : 'Error guardando cambio');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!activeTarget) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/site-content', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: activeTarget.key,
          page_path: activeTarget.pagePath || pathname || '/',
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'No se pudo restaurar');
      setItems((prev) => {
        const next = { ...prev };
        delete next[activeTarget.key];
        return next;
      });
      setActiveTarget(null);
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : 'Error restaurando');
    } finally {
      setSaving(false);
    }
  };

  const hideToolbar = pathname?.startsWith('/admin') || pathname?.startsWith('/login');

  const filteredMedia = mediaAssets
    .filter((m) => {
      const q = mediaSearch.trim().toLowerCase();
      if (!q) return true;
      return m.name.toLowerCase().includes(q) || m.folder.toLowerCase().includes(q);
    })
    .slice(0, 24);

  return (
    <VisualEditContext.Provider value={{ isAdmin, isEditMode, toggleEditMode, getValue, openEditor }}>
      {children}

      {isAdmin && !hideToolbar && (
        <div className="fixed bottom-5 left-5 z-[70] flex items-center gap-2 rounded-full border border-[var(--color-waldorf-sage)]/30 bg-[#1B2B24]/95 px-3 py-2 text-xs text-white shadow-2xl backdrop-blur-md">
          <button
            type="button"
            onClick={toggleEditMode}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-bold transition ${
              isEditMode
                ? 'bg-[var(--color-waldorf-terracotta)] text-white'
                : 'bg-white/10 text-[var(--color-waldorf-cream)] hover:bg-white/20'
            }`}
          >
            {isEditMode ? <Eye className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}
            {isEditMode ? 'Editando en vivo (clic en textos/fotos)' : 'Editar web'}
          </button>
          <Link
            href="/admin/cms"
            className="rounded-full bg-white/10 px-3 py-1.5 font-semibold text-white/90 hover:bg-white/20"
          >
            Panel Admin
          </Link>
        </div>
      )}

      {activeTarget && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => !saving && setActiveTarget(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--color-waldorf-sage)]/25 bg-[var(--color-waldorf-paper)] p-6 text-[var(--color-waldorf-moss)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--color-waldorf-sage)]/20 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[var(--color-waldorf-sage)]">
                  Edición en Vivo · {activeTarget.key}
                </p>
                <h3 className="font-serif text-xl font-bold">{activeTarget.label}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTarget(null)}
                className="rounded-lg p-1.5 text-gray-500 hover:bg-black/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {activeTarget.kind === 'image' ? (
                <>
                  <div className="overflow-hidden rounded-xl border border-[var(--color-waldorf-sage)]/25 bg-[var(--color-waldorf-cream)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={draftValue} alt={activeTarget.label} className="h-48 w-full object-cover" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-gray-600">
                      URL de imagen o video
                    </label>
                    <input
                      type="text"
                      value={draftValue}
                      onChange={(e) => setDraftValue(e.target.value)}
                      className="w-full rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-waldorf-moss)]"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--color-waldorf-moss)] px-3.5 py-2 text-xs font-bold text-white hover:opacity-90">
                      {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                      Subir nueva imagen
                      <input type="file" accept="image/*" className="hidden" onChange={handleUploadImage} disabled={uploading} />
                    </label>
                    <button
                      type="button"
                      onClick={handleLoadMedia}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-white px-3.5 py-2 text-xs font-bold text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)]"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      Elegir de Media
                    </button>
                  </div>

                  {showMediaPicker && (
                    <div className="space-y-2 rounded-xl border border-[var(--color-waldorf-sage)]/20 bg-white p-3">
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          value={mediaSearch}
                          onChange={(e) => setMediaSearch(e.target.value)}
                          placeholder="Filtrar archivos..."
                          className="w-full rounded-lg border border-gray-200 py-1.5 pl-8 pr-2 text-xs outline-none"
                        />
                      </div>
                      {loadingMedia ? (
                        <div className="flex items-center justify-center py-6 text-xs text-gray-500">
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Cargando biblioteca...
                        </div>
                      ) : (
                        <div className="grid max-h-48 grid-cols-4 gap-2 overflow-y-auto">
                          {filteredMedia.map((m) => (
                            <button
                              key={m.url}
                              type="button"
                              onClick={() => {
                                setDraftValue(m.url);
                                setShowMediaPicker(false);
                              }}
                              className="group overflow-hidden rounded-lg border border-gray-200 hover:border-[var(--color-waldorf-moss)]"
                              title={m.name}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={m.url} alt={m.name} className="h-14 w-full object-cover" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-gray-600">
                    Contenido en vivo
                  </label>
                  {activeTarget.kind === 'textarea' ? (
                    <textarea
                      rows={5}
                      value={draftValue}
                      onChange={(e) => setDraftValue(e.target.value)}
                      className="w-full rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-white p-3 text-sm outline-none focus:border-[var(--color-waldorf-moss)]"
                    />
                  ) : (
                    <input
                      type="text"
                      value={draftValue}
                      onChange={(e) => setDraftValue(e.target.value)}
                      className="w-full rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-waldorf-moss)]"
                    />
                  )}
                </div>
              )}

              {feedback && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{feedback}</p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-waldorf-sage)]/20 pt-4">
              <button
                type="button"
                disabled={saving}
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restaurar original
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-waldorf-moss)] px-5 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Guardar en vivo
              </button>
            </div>
          </div>
        </div>
      )}
    </VisualEditContext.Provider>
  );
}
