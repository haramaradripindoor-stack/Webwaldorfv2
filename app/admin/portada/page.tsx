'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import {
  saveHomepageContent,
  getHomepageHistory,
  rollbackHomepageVersion,
  type HomepageSnapshot,
} from './actions';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Save,
  LayoutTemplate,
  History,
  RotateCcw,
  ExternalLink,
  FileEdit,
  Send,
  ShieldCheck,
} from 'lucide-react';

export default function PortadaEditor() {
  const supabase = createClient();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [history, setHistory] = useState<HomepageSnapshot[]>([]);
  const [historyAvailable, setHistoryAvailable] = useState(false);

  const [content, setContent] = useState<any>({
    hero_section: {
      title: 'Donde el niño camina con voluntad',
      subtitle:
        'Colegio Waldorf Trekan • Puerto Varas. Un espacio de naturaleza, arte y ciencia donde la infancia camina con reverencia y propósito.',
      media_url: '/assets/hero_casona_cinematic.mp4',
      media_type: 'video',
    },
    text_reveal:
      'Educar no es llenar un cubo, es encender un fuego. En Trekan, respetamos el ritmo natural de cada niño, cultivando la cabeza, el corazón y las manos en perfecta armonía.',
    masonry_gallery: [
      { url: '/imagenes-web/paseocerro20264.jpg', alt: 'Exploración en la naturaleza', span: 'col-span-2 row-span-2' },
      { url: '/imagenes-web/actividapedagogicahumedales5.jpg', alt: 'Conexión vivencial', span: 'col-span-1 row-span-1' },
      { url: '/imagenes-web/fiesta de la luz202610.jpg', alt: 'Ritmos y tradiciones', span: 'col-span-1 row-span-2' },
      { url: '/imagenes-web/paseocerro20268.jpg', alt: 'Comunidad en movimiento', span: 'col-span-1 row-span-1' },
      { url: '/imagenes-web/actividapedagogicahumedales6.jpg', alt: 'Aprendizaje en el entorno', span: 'col-span-2 row-span-1' },
      { url: '/imagenes-web/paseocerro20269.jpg', alt: 'Libertad y asombro', span: 'col-span-1 row-span-1' },
      { url: '/imagenes-web/fiesta de la luz20268.jpg', alt: 'Luz y calidez', span: 'col-span-1 row-span-1' },
    ],
  });

  const [activeTab, setActiveTab] = useState<'hero' | 'text' | 'gallery' | 'history'>('hero');

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const loadHistory = async () => {
    const res = await getHomepageHistory();
    setHistoryAvailable(res.available);
    setHistory(res.items);
  };

  useEffect(() => {
    const fetchContent = async () => {
      try {
        const { data, error } = await supabase
          .from('homepage_content')
          .select('*')
          .eq('id', 1)
          .maybeSingle();

        if (error) throw error;
        if (data) setContent(data);
      } catch (err) {
        console.error('Error fetching homepage content:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchContent();
    loadHistory();
  }, [supabase]);

  const handleSave = async (mode: 'draft' | 'publish') => {
    setIsSaving(true);
    try {
      const result = await saveHomepageContent(content, mode);
      if (!result.success) throw new Error(result.error);
      showMessage(
        'success',
        mode === 'publish'
          ? 'Portada publicada y revalidada en vivo (<1s sin redeploy).'
          : 'Borrador guardado en el historial sin afectar el sitio público.'
      );
      await loadHistory();
    } catch (err: any) {
      showMessage('error', err?.message || 'Error al guardar cambios.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRollback = async (id: string) => {
    if (!confirm('¿Restaurar esta versión en vivo? Se revalidará la portada inmediatamente.')) return;
    setIsSaving(true);
    try {
      const res = await rollbackHomepageVersion(id);
      if (!res.success) throw new Error(res.error);
      if (res.snapshot) {
        setContent((prev: any) => ({ ...prev, ...res.snapshot }));
      }
      showMessage('success', 'Versión restaurada y publicada en vivo.');
      await loadHistory();
    } catch (err: any) {
      showMessage('error', err?.message || 'No se pudo restaurar la versión.');
    } finally {
      setIsSaving(false);
    }
  };

  const uploadMedia = async (file: File) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;
    const filePath = `portada/${fileName}`;

    const { error: uploadError } = await supabase.storage.from('trekan_media').upload(filePath, file);
    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from('trekan_media').getPublicUrl(filePath);
    return data.publicUrl;
  };

  const handleHeroMediaChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsSaving(true);
      const url = await uploadMedia(file);
      setContent({
        ...content,
        hero_section: {
          ...content.hero_section,
          media_url: url,
          media_type: file.type.includes('video') ? 'video' : 'image',
        },
      });
      showMessage('success', 'Medio subido. Guarda borrador o publica en vivo para reflejarlo.');
    } catch {
      showMessage('error', 'Error al subir el archivo.');
    } finally {
      setIsSaving(false);
    }
  };

  const updateHero = (field: string, value: string) => {
    setContent({ ...content, hero_section: { ...content.hero_section, [field]: value } });
  };

  const updateGalleryImage = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsSaving(true);
      const url = await uploadMedia(file);
      const newGallery = [...content.masonry_gallery];
      newGallery[index].url = url;
      setContent({ ...content, masonry_gallery: newGallery });
      showMessage('success', 'Imagen actualizada. Recuerda guardar o publicar.');
    } catch {
      showMessage('error', 'Error al subir imagen.');
    } finally {
      setIsSaving(false);
    }
  };

  const updateGalleryText = (index: number, field: string, value: string) => {
    const newGallery = [...content.masonry_gallery];
    newGallery[index][field] = value;
    setContent({ ...content, masonry_gallery: newGallery });
  };

  if (isLoading) {
    return <div className="p-8 text-sm text-[var(--color-waldorf-text-light)]">Cargando editor de portada…</div>;
  }

  return (
    <div className="rounded-3xl border border-[var(--color-waldorf-sage)]/20 bg-white p-6 md:p-8 shadow-sm">
      <div className="mb-6 flex flex-col gap-4 border-b border-[var(--color-waldorf-sage)]/15 pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-waldorf-sage)]">
            LIDR Core 1 · CMS con Guardrails (Draft → Preview → Publish)
          </p>
          <h2 className="mt-1 flex items-center gap-2 font-serif text-2xl font-bold text-[var(--color-waldorf-moss)]">
            <LayoutTemplate className="h-6 w-6 text-[var(--color-waldorf-terracotta)]" />
            Editor de Portada
          </h2>
          <p className="mt-1 text-sm text-[var(--color-waldorf-text-light)]">
            Edita textos, medios y `alt` aprobados sin alterar la arquitectura ni los tokens visuales.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-[var(--color-waldorf-paper)] px-4 py-2.5 text-xs font-bold text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)]"
          >
            <ExternalLink className="h-4 w-4" /> Ver Portada
          </a>
          <button
            type="button"
            onClick={() => handleSave('draft')}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-waldorf-sage)]/40 bg-white px-4 py-2.5 text-xs font-bold text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)] disabled:opacity-50"
          >
            <FileEdit className="h-4 w-4" /> Guardar Borrador
          </button>
          <button
            type="button"
            onClick={() => handleSave('publish')}
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-waldorf-moss)] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-90 disabled:opacity-50"
          >
            {isSaving ? <Save className="h-4 w-4 animate-pulse" /> : <Send className="h-4 w-4" />}
            Publicar en Vivo
          </button>
        </div>
      </div>

      <div className="mb-6 flex items-center gap-2 rounded-xl border border-[var(--color-waldorf-sage)]/20 bg-[var(--color-waldorf-paper)] px-4 py-2.5 text-xs text-[var(--color-waldorf-text-light)]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--color-waldorf-sage)]" />
        <span>
          Guardrail activo: la publicación valida permisos de administrador en servidor y ejecuta revalidación ISR instantánea (`/`). El metraje Hero oficial debe conservar la toma aérea serena de la Casona.
        </span>
      </div>

      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`mb-6 rounded-xl border p-4 text-sm font-medium ${
              message.type === 'success'
                ? 'border-[var(--color-waldorf-sage)]/30 bg-emerald-50 text-[var(--color-waldorf-moss)]'
                : 'border-[#A84126]/30 bg-red-50 text-[#A84126]'
            }`}
          >
            {message.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabs */}
      <div className="mb-8 flex flex-wrap gap-2 rounded-xl border border-[var(--color-waldorf-sage)]/20 bg-[var(--color-waldorf-paper)] p-1.5 w-fit">
        {[
          { id: 'hero', label: 'Hero Principal' },
          { id: 'text', label: 'Text Reveal' },
          { id: 'gallery', label: 'Galería Masonry' },
          { id: 'history', label: `Historial (${history.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
              activeTab === tab.id
                ? 'bg-[var(--color-waldorf-moss)] text-white'
                : 'text-[var(--color-waldorf-text-light)] hover:bg-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'hero' && (
        <div className="max-w-2xl space-y-6">
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-widest text-[var(--color-waldorf-sage)]">
              Título Principal
            </label>
            <input
              type="text"
              value={content.hero_section?.title || ''}
              onChange={(e) => updateHero('title', e.target.value)}
              className="w-full rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-[var(--color-waldorf-cream)] p-4 text-[var(--color-waldorf-text)] outline-none focus:border-[var(--color-waldorf-moss)]"
            />
          </div>
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-widest text-[var(--color-waldorf-sage)]">
              Subtítulo
            </label>
            <input
              type="text"
              value={content.hero_section?.subtitle || ''}
              onChange={(e) => updateHero('subtitle', e.target.value)}
              className="w-full rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-[var(--color-waldorf-cream)] p-4 text-[var(--color-waldorf-text)] outline-none focus:border-[var(--color-waldorf-moss)]"
            />
          </div>
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-widest text-[var(--color-waldorf-sage)]">
              Video o Imagen de Fondo (Archivo o YouTube)
            </label>
            <div className="flex flex-col gap-4 rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-[var(--color-waldorf-paper)] p-4 sm:flex-row sm:items-start">
              <div className="shrink-0">
                {content.hero_section?.media_url?.includes('youtube.com') ||
                content.hero_section?.media_url?.includes('youtu.be') ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${
                      content.hero_section.media_url.split('v=')[1]?.split('&')[0] ||
                      content.hero_section.media_url.split('youtu.be/')[1]
                    }`}
                    className="h-32 w-48 rounded-xl border border-[var(--color-waldorf-sage)]/20 object-cover"
                    allowFullScreen
                  />
                ) : content.hero_section?.media_type === 'video' ? (
                  <video
                    src={content.hero_section.media_url}
                    className="h-32 w-48 rounded-xl border border-[var(--color-waldorf-sage)]/20 object-cover"
                    autoPlay
                    muted
                    loop
                  />
                ) : (
                  <img
                    src={content.hero_section?.media_url}
                    alt="Vista previa Hero"
                    className="h-32 w-48 rounded-xl border border-[var(--color-waldorf-sage)]/20 object-cover"
                  />
                )}
              </div>
              <div className="flex-1 space-y-3">
                <input
                  type="text"
                  placeholder="URL de YouTube (opcional)"
                  value={
                    content.hero_section?.media_url?.includes('youtube.com') ||
                    content.hero_section?.media_url?.includes('youtu.be')
                      ? content.hero_section.media_url
                      : ''
                  }
                  onChange={(e) => updateHero('media_url', e.target.value)}
                  className="w-full rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-white p-2.5 text-sm text-[var(--color-waldorf-text)] outline-none focus:border-[var(--color-waldorf-moss)]"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[var(--color-waldorf-text-light)]">o sube archivo:</span>
                  <input
                    type="file"
                    accept="video/*,image/*"
                    onChange={handleHeroMediaChange}
                    className="cursor-pointer text-xs text-[var(--color-waldorf-text-light)] file:mr-3 file:rounded-full file:border-0 file:bg-[var(--color-waldorf-moss)] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:opacity-90"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'text' && (
        <div className="max-w-2xl space-y-4">
          <label className="block text-xs font-bold uppercase tracking-widest text-[var(--color-waldorf-sage)]">
            Frase Destacada (Text Reveal)
          </label>
          <textarea
            value={content.text_reveal || ''}
            onChange={(e) => setContent({ ...content, text_reveal: e.target.value })}
            className="h-40 w-full resize-none rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-[var(--color-waldorf-cream)] p-4 text-[var(--color-waldorf-text)] outline-none focus:border-[var(--color-waldorf-moss)]"
          />
        </div>
      )}

      {activeTab === 'gallery' && (
        <div className="space-y-6">
          <p className="text-sm text-[var(--color-waldorf-text-light)]">
            Las 7 imágenes que conforman la grilla asimétrica (Masonry). Completa siempre el texto `alt` descriptivo para accesibilidad y SEO.
          </p>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {(content.masonry_gallery || []).map((img: any, i: number) => (
              <div
                key={i}
                className="rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-[var(--color-waldorf-paper)] p-4"
              >
                <div className="group relative mb-4 aspect-video overflow-hidden rounded-xl">
                  <img src={img.url} alt={img.alt || `Galería ${i + 1}`} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => updateGalleryImage(i, e)}
                      className="hidden"
                      id={`gal-${i}`}
                    />
                    <label
                      htmlFor={`gal-${i}`}
                      className="cursor-pointer rounded-lg bg-white px-4 py-2 text-xs font-bold text-[var(--color-waldorf-moss)] shadow"
                    >
                      Cambiar Foto
                    </label>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[var(--color-waldorf-sage)]">
                    Texto Alternativo (Alt)
                  </label>
                  <input
                    type="text"
                    value={img.alt || ''}
                    onChange={(e) => updateGalleryText(i, 'alt', e.target.value)}
                    className="w-full rounded-lg border border-[var(--color-waldorf-sage)]/25 bg-white px-3 py-2 text-sm text-[var(--color-waldorf-text)] outline-none focus:border-[var(--color-waldorf-moss)]"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-waldorf-moss)]">
            <History className="h-4 w-4" />
            Historial de Borradores y Publicaciones (Rollback en 1 clic)
          </div>
          {!historyAvailable ? (
            <div className="rounded-xl border border-[#946820]/30 bg-[var(--color-waldorf-paper)] p-4 text-xs text-[var(--color-waldorf-text)]">
              Aplica `supabase/migrations/20261221_lidr_admin_standard_v2.sql` para activar borradores y rollback en Supabase.
            </div>
          ) : history.length === 0 ? (
            <p className="text-sm text-[var(--color-waldorf-text-light)]">
              Aún no hay versiones registradas en el historial.
            </p>
          ) : (
            <div className="space-y-3">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-xl border border-[var(--color-waldorf-sage)]/20 bg-[var(--color-waldorf-paper)] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          item.mode === 'draft'
                            ? 'bg-amber-100 text-[#946820]'
                            : item.mode === 'rollback'
                            ? 'bg-slate-200 text-slate-700'
                            : 'bg-emerald-100 text-[var(--color-waldorf-moss)]'
                        }`}
                      >
                        {item.mode}
                      </span>
                      <span className="text-xs font-medium text-[var(--color-waldorf-text-light)]">
                        {new Date(item.created_at).toLocaleString('es-CL')}
                      </span>
                      {item.saved_by && (
                        <span className="text-xs text-gray-500">· {item.saved_by}</span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[var(--color-waldorf-moss)]">
                      {String(item.snapshot?.hero_section?.title || 'Sin título')}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setContent((prev: any) => ({ ...prev, ...item.snapshot }))}
                      className="rounded-lg border border-[var(--color-waldorf-sage)]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)]"
                    >
                      Cargar en editor
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRollback(item.id)}
                      disabled={isSaving}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-waldorf-moss)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Restaurar en vivo
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
