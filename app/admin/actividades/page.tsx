'use client';

import { useState, useEffect, useMemo } from 'react';
import { createClient } from '@/utils/supabase/client';
import { Plus, Trash2, Edit, Image as ImageIcon, Loader2, Upload, Download } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import * as XLSX from 'xlsx';

export default function ActividadesAdmin() {
  const [actividades, setActividades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [yearFilter, setYearFilter] = useState<string>('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form State
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [anio, setAnio] = useState('');
  const [mes, setMes] = useState('');
  const [dia, setDia] = useState('');
  const [tipo, setTipo] = useState('');
  const [lugar, setLugar] = useState('');
  const [hora, setHora] = useState('');
  
  const supabase = createClient();

  useEffect(() => {
    fetchActividades();
  }, []);

  const fetchActividades = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('actividades')
      .select('*')
      .order('published_at', { ascending: false });
      
    if (data) setActividades(data);
    setLoading(false);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    setUploading(true);
    
    const fileExt = file.name.split('.').pop();
    const fileName = `${uuidv4()}.${fileExt}`;
    
    const { error: uploadError } = await supabase.storage
      .from('trekan_media')
      .upload(fileName, file);

    if (uploadError) {
      alert('Error al subir imagen: ' + uploadError.message);
      setUploading(false);
      return;
    }

    const { data } = supabase.storage
      .from('trekan_media')
      .getPublicUrl(fileName);
      
    setImageUrl(data.publicUrl);
    setUploading(false);
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setExcerpt('');
    setContent('');
    setImageUrl('');
    setAnio(yearFilter !== 'ALL' ? yearFilter : '2027');
    setMes('');
    setDia('');
    setTipo('');
    setLugar('');
    setHora('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      title,
      excerpt,
      content,
      image_url: imageUrl || '/imagenes-web/galeria3.webp',
      anio: anio.trim() || '2026',
      mes: mes.trim().toUpperCase(),
      dia: dia.trim(),
      tipo: tipo.trim().toUpperCase(),
      lugar: lugar.trim(),
      hora: hora.trim(),
    };

    let error;
    if (editingId) {
      ({ error } = await supabase.from('actividades').update(payload).eq('id', editingId));
    } else {
      const slug = title.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '') + '-' + Date.now();
      ({ error } = await supabase.from('actividades').insert([
        {
          ...payload,
          slug,
          published_at: new Date().toISOString(),
        },
      ]));
    }

    if (error) {
      alert('Error al guardar: ' + error.message);
    } else {
      setShowForm(false);
      resetForm();
      fetchActividades();
    }
    setLoading(false);
  };

  const availableYears = useMemo(() => {
    const years = new Set<string>(['2026', '2027']);
    for (const a of actividades) {
      if (a.anio) years.add(String(a.anio).trim());
    }
    return Array.from(years).sort();
  }, [actividades]);

  const filteredActividades = useMemo(() => {
    if (yearFilter === 'ALL') return actividades;
    return actividades.filter((a) => String(a.anio || '2026').trim() === yearFilter);
  }, [actividades, yearFilter]);

  const handleDownloadTemplateXlsx = () => {
    const rows = [
      {
        Año: '2027',
        Mes: 'MARZO',
        Día: '5',
        Título: 'Inicio Año Escolar 2027',
        Tipo: 'CELEBRACIÓN',
        Lugar: 'Parque Ivian, Puerto Varas',
        Hora: '08:30 hrs',
        Resumen: 'Bienvenida a las familias y estudiantes al nuevo ciclo escolar.',
        Contenido: 'Celebración de apertura del año escolar 2027 en la Casona de Parque Ivian.',
        ImagenURL: '/imagenes-web/galeria3.webp',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Actividades');
    XLSX.writeFile(wb, 'plantilla_actividades_trekan.xlsx');
  };

  const handleImportXlsx = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);
      const records = rawRows
        .map((r, idx) => {
          const rowTitle = String(r['Título'] ?? r['Titulo'] ?? r['title'] ?? '').trim();
          if (!rowTitle) return null;
          const rowAnio = String(r['Año'] ?? r['Anio'] ?? r['anio'] ?? (yearFilter !== 'ALL' ? yearFilter : '2027')).trim();
          const rowMes = String(r['Mes'] ?? r['mes'] ?? '').trim().toUpperCase();
          const rowDia = String(r['Día'] ?? r['Dia'] ?? r['dia'] ?? '').trim();
          const rowTipo = String(r['Tipo'] ?? r['tipo'] ?? 'ACTIVIDAD').trim().toUpperCase();
          const rowLugar = String(r['Lugar'] ?? r['lugar'] ?? 'Parque Ivian, Puerto Varas').trim();
          const rowHora = String(r['Hora'] ?? r['hora'] ?? '').trim();
          const rowExcerpt = String(r['Resumen'] ?? r['excerpt'] ?? rowTitle).trim();
          const rowContent = String(r['Contenido'] ?? r['content'] ?? rowExcerpt).trim();
          const rowImage = String(r['ImagenURL'] ?? r['image_url'] ?? '/imagenes-web/galeria3.webp').trim();
          const slugBase = rowTitle.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');
          return {
            slug: `${slugBase}-${Date.now()}-${idx}`,
            title: rowTitle,
            excerpt: rowExcerpt,
            content: rowContent,
            image_url: rowImage || '/imagenes-web/galeria3.webp',
            anio: rowAnio,
            mes: rowMes,
            dia: rowDia,
            tipo: rowTipo,
            lugar: rowLugar,
            hora: rowHora,
            published_at: new Date().toISOString(),
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);

      if (records.length === 0) {
        alert('No se encontraron filas válidas con columna "Título" en el archivo .xlsx.');
        return;
      }

      const { error } = await supabase.from('actividades').insert(records);
      if (error) {
        alert('Error al importar actividades: ' + error.message);
      } else {
        alert(`Se importaron ${records.length} actividades correctamente.`);
        fetchActividades();
      }
    } catch (err: unknown) {
      alert('Error leyendo .xlsx: ' + (err instanceof Error ? err.message : 'Archivo inválido'));
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar esta actividad?')) return;
    
    const { error } = await supabase.from('actividades').delete().eq('id', id);
    if (!error) {
      fetchActividades();
    }
  };

  if (loading && actividades.length === 0) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-[var(--color-waldorf-terracotta)]" /></div>;
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold font-serif text-gray-800">Gestión de Actividades</h2>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setYearFilter('ALL')}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                yearFilter === 'ALL'
                  ? 'bg-[var(--color-waldorf-moss)] text-white'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              Todos ({actividades.length})
            </button>
            {availableYears.map((y) => {
              const count = actividades.filter((a) => String(a.anio || '2026').trim() === y).length;
              return (
                <button
                  key={y}
                  type="button"
                  onClick={() => setYearFilter(y)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    yearFilter === y
                      ? 'bg-[var(--color-waldorf-moss)] text-white'
                      : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {y} ({count})
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadTemplateXlsx}
            className="bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-lg flex items-center gap-1.5 text-sm hover:bg-gray-50 transition"
          >
            <Download className="w-4 h-4" /> Plantilla .xlsx
          </button>
          <label className="cursor-pointer bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-lg flex items-center gap-1.5 text-sm hover:bg-gray-50 transition">
            {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            Importar .xlsx
            <input type="file" className="hidden" accept=".xlsx,.xls" onChange={handleImportXlsx} disabled={importing} />
          </label>
          <button
            onClick={() => {
              if (showForm) {
                setShowForm(false);
                resetForm();
              } else {
                resetForm();
                setShowForm(true);
              }
            }}
            className="bg-[var(--color-waldorf-terracotta)] text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-orange-700 transition"
          >
            {showForm ? 'Cancelar' : <><Plus className="w-4 h-4" /> Nueva Actividad</>}
          </button>
        </div>
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8">
          <h3 className="text-lg font-bold mb-4">
            {editingId ? 'Editar Actividad' : 'Crear Nueva Actividad'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Título</label>
                <input type="text" required value={title} onChange={e => setTitle(e.target.value)} className="w-full border rounded-lg p-2" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Año (ej. 2026)</label>
                <input type="text" value={anio} onChange={e => setAnio(e.target.value)} placeholder="2026" className="w-full border rounded-lg p-2" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mes (ej. MAYO)</label>
                <input type="text" value={mes} onChange={e => setMes(e.target.value)} className="w-full border rounded-lg p-2 uppercase" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Día (ej. 24)</label>
                <input type="text" value={dia} onChange={e => setDia(e.target.value)} className="w-full border rounded-lg p-2" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo (ej. CELEBRACIÓN)</label>
                <input type="text" value={tipo} onChange={e => setTipo(e.target.value)} className="w-full border rounded-lg p-2 uppercase" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Lugar</label>
                <input type="text" value={lugar} onChange={e => setLugar(e.target.value)} className="w-full border rounded-lg p-2" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Hora</label>
                <input type="text" value={hora} onChange={e => setHora(e.target.value)} className="w-full border rounded-lg p-2" />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Imagen o Video Principal (Archivo o YouTube)</label>
              <div className="flex flex-col md:flex-row items-start md:items-center gap-4">
                <input 
                  type="text" 
                  placeholder="URL de YouTube (opcional)" 
                  value={imageUrl.includes('youtube.com') || imageUrl.includes('youtu.be') ? imageUrl : ''}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full md:w-1/2 border rounded-lg p-2 text-sm"
                />
                <span className="text-gray-400 text-sm">o</span>
                <label className="cursor-pointer bg-gray-100 px-4 py-2 rounded-lg flex items-center gap-2 border hover:bg-gray-200 shrink-0">
                  <ImageIcon className="w-4 h-4" /> Subir Archivo
                  <input type="file" className="hidden" accept="image/*,video/*" onChange={handleImageUpload} disabled={uploading} />
                </label>
                {uploading && <span className="text-sm text-gray-500">Subiendo...</span>}
              </div>
              <div className="mt-4">
                {imageUrl && (
                  <div className="relative h-32 w-48 rounded-xl overflow-hidden border border-gray-200">
                    {(imageUrl.includes('youtube.com') || imageUrl.includes('youtu.be')) ? (
                      <iframe 
                        src={`https://www.youtube.com/embed/${imageUrl.split('v=')[1]?.split('&')[0] || imageUrl.split('youtu.be/')[1]}`} 
                        className="w-full h-full object-cover" 
                        allowFullScreen 
                      />
                    ) : imageUrl.match(/\.(mp4|webm|ogg|mov)$/i) ? (
                      <video src={imageUrl} className="w-full h-full object-cover" autoPlay muted loop />
                    ) : (
                      <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                    )}
                  </div>
                )}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Resumen Corto</label>
              <textarea required value={excerpt} onChange={e => setExcerpt(e.target.value)} className="w-full border rounded-lg p-2" rows={2}></textarea>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contenido</label>
              <textarea required value={content} onChange={e => setContent(e.target.value)} className="w-full border rounded-lg p-2 font-mono text-sm" rows={4}></textarea>
            </div>
            <button type="submit" disabled={loading} className="bg-[var(--color-waldorf-terracotta)] text-white px-6 py-2 rounded-lg font-medium">
              Guardar Actividad
            </button>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="p-4 font-medium text-gray-600">Fecha</th>
              <th className="p-4 font-medium text-gray-600">Título</th>
              <th className="p-4 font-medium text-gray-600">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filteredActividades.map((a) => (
              <tr key={a.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="p-4 text-sm text-gray-500">
                  {a.dia} {a.mes}{' '}
                  <span className="ml-1 inline-block rounded bg-[var(--color-waldorf-cream)] px-1.5 py-0.5 text-xs font-semibold text-[var(--color-waldorf-moss)]">
                    {a.anio || '2026'}
                  </span>
                </td>
                <td className="p-4 font-medium text-gray-800">{a.title}</td>
                <td className="p-4 flex gap-2">
                  <button
                    onClick={() => {
                      setEditingId(a.id);
                      setTitle(a.title);
                      setExcerpt(a.excerpt || '');
                      setContent(a.content || '');
                      setImageUrl(a.image_url || '');
                      setAnio(a.anio || '2026');
                      setMes(a.mes || '');
                      setDia(a.dia || '');
                      setTipo(a.tipo || '');
                      setLugar(a.lugar || '');
                      setHora(a.hora || '');
                      setShowForm(true);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-blue-500 hover:bg-blue-50 p-2 rounded-lg"
                    title="Editar (Se abrirá en el formulario arriba)"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(a.id)} className="text-red-500 hover:bg-red-50 p-2 rounded-lg" title="Eliminar">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {filteredActividades.length === 0 && !loading && (
              <tr>
                <td colSpan={3} className="p-8 text-center text-gray-500">
                  No hay actividades para este filtro.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
