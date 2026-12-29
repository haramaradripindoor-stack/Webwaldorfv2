'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { 
  Plus, 
  Download, 
  Upload, 
  RefreshCw, 
  FileSpreadsheet, 
  Search, 
  Trash2, 
  Check, 
  AlertCircle, 
  Sparkles,
  Users,
  DollarSign,
  HeartHandshake,
  ShieldCheck,
  TrendingUp,
  X,
  ChevronDown,
  MessageCircle,
  Mail,
  Send
} from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import ADMISION_CONFIG from '@/config/admision';
import AdmisionesComunicarModal from './AdmisionesComunicarModal';
import {
  normalizeWhatsAppPhone,
  buildWaUrl,
  renderPersonalMessage,
  getAutoWhatsAppTemplate
} from '@/lib/whatsappTemplates';

export type LeadAdmision = {
  id: string;
  nombre_apoderado: string;
  email_apoderado: string;
  telefono_apoderado: string;
  nombre_nino: string;
  edad_nino: string;
  curso_postula: string;
  estado: 'nuevo' | 'entrevista' | 'evaluacion' | 'matriculado' | 'no_corresponde' | 'no_continua';
  origen: string;
  ai_referrer?: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  notas?: string;
  arquetipo?: string;
  requiere_evaluacion_arancel?: boolean;
  created_at: string;
  horario_preferido?: string;
  dudas_comentarios?: string;
};

// Utilidades para extraer y actualizar campos serializados en curso_postula y notas
export function extractHorarioPreferido(lead: LeadAdmision): string {
  if (lead.horario_preferido) return lead.horario_preferido;
  if (lead.curso_postula && lead.curso_postula.includes('|')) {
    const parts = lead.curso_postula.split('|');
    for (const p of parts) {
      const trimmed = p.trim();
      if (trimmed.toLowerCase().startsWith('horario:')) {
        return trimmed.replace(/^horario:\s*/i, '').trim();
      }
    }
  }
  return '';
}

export function extractDudasComentarios(lead: LeadAdmision): string {
  if (lead.dudas_comentarios) return lead.dudas_comentarios;
  if (lead.curso_postula && lead.curso_postula.includes('|')) {
    const parts = lead.curso_postula.split('|');
    for (const p of parts) {
      const trimmed = p.trim();
      if (trimmed.toLowerCase().startsWith('dudas:')) {
        const val = trimmed.replace(/^dudas:\s*/i, '').trim();
        if (val) return val;
      }
    }
  }
  return lead.notas || '';
}

export function updateSerializedCursoField(currentCursoPostula: string | undefined, key: string, newValue: string): string {
  const raw = currentCursoPostula || '';
  if (!raw.includes('|')) {
    const course = raw.trim() || `Kinder (${ADMISION_CONFIG.activeYear})`;
    return `${course} | ${key}: ${newValue.trim()}`;
  }
  const parts = raw.split('|').map(p => p.trim());
  let replaced = false;
  const updatedParts = parts.map(part => {
    if (part.toLowerCase().startsWith(key.toLowerCase() + ':')) {
      replaced = true;
      return `${key}: ${newValue.trim()}`;
    }
    return part;
  });
  if (!replaced) {
    updatedParts.push(`${key}: ${newValue.trim()}`);
  }
  return updatedParts.join(' | ');
}

interface MatrizExcelAdmisionesProps {
  leads: LeadAdmision[];
  onLeadsChange: () => void;
  columnsConfig: { id: string; title: string; color: string; bg: string }[];
}

const ACTIVE_YEAR = ADMISION_CONFIG.activeYear;

const officialCoursesActive = [
  `Kinder (${ACTIVE_YEAR})`,
  `1ro Básico (${ACTIVE_YEAR})`,
  `2do Básico (${ACTIVE_YEAR})`,
  `3ro Básico (${ACTIVE_YEAR})`,
  `4to Básico (${ACTIVE_YEAR})`,
  `5to Básico (${ACTIVE_YEAR})`,
  `6to Básico (${ACTIVE_YEAR})`,
  `7mo Básico (${ACTIVE_YEAR})`,
  `8vo Básico (${ACTIVE_YEAR})`,
  'Medio Menor-Medio Mayor-Transición',
  'Ed. Media / Fuera de Rango',
  'Consultas / Por coordinar',
];

const archetypes = [
  { id: 'no_evaluado', label: '⚪ No Evaluado', color: 'bg-gray-100 text-gray-700' },
  { id: 'refugiado_sistema', label: '🌲 Refugiado del Sistema (Alivio)', color: 'bg-blue-50 text-blue-700 border border-blue-200' },
  { id: 'purista_antroposofico', label: '🕯️ Afinidad Antroposófica (Comunidad)', color: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  { id: 'interes_estetico', label: '🎨 Afinidad Visual / Estética (Expectativa)', color: 'bg-amber-50 text-amber-700 border border-amber-200' },
];

// Metas de quórum por curso
const quorumTargets: Record<string, number> = {
  [`Kinder (${ACTIVE_YEAR})`]: 5,
  [`1ro Básico (${ACTIVE_YEAR})`]: 5,
  [`2do Básico (${ACTIVE_YEAR})`]: 6,
  [`3ro Básico (${ACTIVE_YEAR})`]: 5,
  [`4to Básico (${ACTIVE_YEAR})`]: 5,
  [`5to Básico (${ACTIVE_YEAR})`]: 5,
  [`6to Básico (${ACTIVE_YEAR})`]: 5,
  [`7mo Básico (${ACTIVE_YEAR})`]: 5,
  [`8vo Básico (${ACTIVE_YEAR})`]: 5,
};

const ARANCEL_REFERENCIAL = 310000; // Arancel mensual estimado

export default function MatrizExcelAdmisiones({
  leads,
  onLeadsChange,
  columnsConfig
}: MatrizExcelAdmisionesProps) {
  const supabase = createClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);

  // Estados de edición y selección
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
  const statusDropdownRef = useRef<HTMLDivElement>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingCell, setEditingCell] = useState<{ id: string; field: keyof LeadAdmision | 'horario_preferido' | 'dudas_comentarios' } | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [commModalOpen, setCommModalOpen] = useState(false);
  const [commModalTab, setCommModalTab] = useState<'whatsapp' | 'email'>('whatsapp');
  const [commModalLeads, setCommModalLeads] = useState<LeadAdmision[]>([]);
  const [commModalLabel, setCommModalLabel] = useState('');

  const openCommunicate = (targetLeads: LeadAdmision[], tab: 'whatsapp' | 'email', label: string) => {
    setCommModalLeads(targetLeads);
    setCommModalTab(tab);
    setCommModalLabel(label);
    setCommModalOpen(true);
  };

  // Normalizador de curso para la matriz
  const normalizeCourse = (raw: string): string => {
    if (!raw) return 'Consultas / Por coordinar';
    const c = raw.toLowerCase();
    if (c.includes('kinde')) return `Kinder (${ACTIVE_YEAR})`;
    if (c.includes('1ro') || c.includes('1ero') || c.includes('primero') || c.includes('1 b')) return `1ro Básico (${ACTIVE_YEAR})`;
    if (c.includes('2do') || c.includes('segundo') || c.includes('2 b') || c.match(/2[^a-z]*b/)) return `2do Básico (${ACTIVE_YEAR})`;
    if (c.includes('3ro') || c.includes('tercero') || c.includes('3 b') || c.match(/3[^a-z]*b/)) return `3ro Básico (${ACTIVE_YEAR})`;
    if (c.includes('4to') || c.includes('cuarto') || c.includes('4 b') || c.match(/4[^a-z]*b/)) return `4to Básico (${ACTIVE_YEAR})`;
    if (c.includes('5to') || c.includes('quinto') || c.includes('5 b') || c.match(/5[^a-z]*b/)) return `5to Básico (${ACTIVE_YEAR})`;
    if (c.includes('6to') || c.includes('sexto') || c.includes('6 b') || c.match(/6[^a-z]*b/)) return `6to Básico (${ACTIVE_YEAR})`;
    if (c.includes('7mo') || c.includes('septimo') || c.includes('séptimo') || c.match(/7[^a-z]*b/)) return `7mo Básico (${ACTIVE_YEAR})`;
    if (c.includes('8vo') || c.includes('octavo') || c.match(/8[^a-z]*b/)) return `8vo Básico (${ACTIVE_YEAR})`;
    if (c.includes('medio menor') || c.includes('transición') || c.includes('transicion')) return 'Medio Menor-Medio Mayor-Transición';
    if (c.includes('medio') || c.includes('14 años') || c.includes('13 años')) return 'Ed. Media / Fuera de Rango';
    if (raw.includes(' | ')) return raw.split(' | ')[0].trim();
    return raw.trim();
  };

  // Cerrar dropdown de etapas al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(event.target as Node)) {
        setIsStatusDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleCourseFilter = (curso: string) => {
    setSelectedCourses(prev =>
      prev.includes(curso) ? prev.filter(c => c !== curso) : [...prev, curso]
    );
  };

  const toggleStatusFilter = (statusId: string) => {
    setSelectedStatuses(prev =>
      prev.includes(statusId) ? prev.filter(s => s !== statusId) : [...prev, statusId]
    );
  };

  // Leads filtrados
  const filteredLeads = useMemo(() => {
    return leads.filter(lead => {
      // Filtro por Etapa(s) CRM (OR entre seleccionadas)
      if (selectedStatuses.length > 0 && !selectedStatuses.includes(lead.estado)) return false;

      // Filtro por Curso(s) (OR entre seleccionados; soporta cursos múltiples / hermanos)
      if (selectedCourses.length > 0) {
        const norm = normalizeCourse(lead.curso_postula);
        const matchesAnyCourse = selectedCourses.some(course => {
          const courseKeyword = course.replace(` (${ACTIVE_YEAR})`, '').toLowerCase();
          const matchesMulti = lead.curso_postula && lead.curso_postula.toLowerCase().includes(courseKeyword);
          return norm === course || Boolean(matchesMulti);
        });
        if (!matchesAnyCourse) return false;
      }

      // Filtro por Búsqueda libre
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const apoderado = (lead.nombre_apoderado || '').toLowerCase();
        const nino = (lead.nombre_nino || '').toLowerCase();
        const email = (lead.email_apoderado || '').toLowerCase();
        const phone = (lead.telefono_apoderado || '').toLowerCase();
        const curso = (lead.curso_postula || '').toLowerCase();
        const notas = (lead.notas || '').toLowerCase();
        const horario = extractHorarioPreferido(lead).toLowerCase();
        const dudas = extractDudasComentarios(lead).toLowerCase();
        return apoderado.includes(q) || nino.includes(q) || email.includes(q) || phone.includes(q) || curso.includes(q) || notas.includes(q) || horario.includes(q) || dudas.includes(q);
      }

      return true;
    });
  }, [leads, selectedStatuses, selectedCourses, searchQuery]);

  // Cálculos para Dashboard de Toma de Decisiones
  const activeLeads = useMemo(() => {
    return leads.filter(l => l.estado !== 'no_corresponde' && l.estado !== 'no_continua');
  }, [leads]);

  // Demanda por curso (contabiliza hermanos postulados a múltiples cursos)
  const courseCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    activeLeads.forEach(lead => {
      if (lead.curso_postula && lead.curso_postula.includes(',')) {
        // Apoderado con múltiples cursos (Hermanos)
        lead.curso_postula.split(',').forEach(part => {
          const c = normalizeCourse(part.trim());
          counts[c] = (counts[c] || 0) + 1;
        });
      } else {
        const c = normalizeCourse(lead.curso_postula);
        counts[c] = (counts[c] || 0) + 1;
      }
    });
    return counts;
  }, [activeLeads]);

  // Alumnos en etapas de alta conversión
  const matriculadosCount = useMemo(() => leads.filter(l => l.estado === 'matriculado').length, [leads]);
  const enEvaluacionCount = useMemo(() => leads.filter(l => l.estado === 'evaluacion').length, [leads]);
  const enEntrevistaCount = useMemo(() => leads.filter(l => l.estado === 'entrevista').length, [leads]);
  const refugiadosCount = useMemo(() => activeLeads.filter(l => l.arquetipo === 'refugiado_sistema').length, [activeLeads]);
  const requiereArancelCount = useMemo(() => activeLeads.filter(l => !!l.requiere_evaluacion_arancel).length, [activeLeads]);

  // Proyección financiera mensual estimada
  // Ponderación: Matriculados 100%, Práctica Viva 70%, Encuentro Bienvenida 40%
  const ingresoMensualProyectado = useMemo(() => {
    const ponderado = (matriculadosCount * 1.0) + (enEvaluacionCount * 0.7) + (enEntrevistaCount * 0.4);
    return Math.round(ponderado * ARANCEL_REFERENCIAL);
  }, [matriculadosCount, enEvaluacionCount, enEntrevistaCount]);

  // Guardar celda editada en Supabase
  const saveCellEdit = async (leadId: string, field: keyof LeadAdmision | 'horario_preferido' | 'dudas_comentarios', value: any) => {
    setIsSaving(true);
    try {
      let updatePayload: Record<string, any> = {};

      if (field === 'horario_preferido') {
        const currentLead = leads.find(l => l.id === leadId);
        const newCursoPostula = updateSerializedCursoField(currentLead?.curso_postula, 'Horario', value || '');
        updatePayload = { curso_postula: newCursoPostula };
      } else if (field === 'dudas_comentarios') {
        const currentLead = leads.find(l => l.id === leadId);
        const hasSerializedDudas = currentLead?.curso_postula && currentLead.curso_postula.includes('| Dudas:');
        const newCursoPostula = hasSerializedDudas
          ? updateSerializedCursoField(currentLead?.curso_postula, 'Dudas', value || '')
          : currentLead?.curso_postula;
        updatePayload = {
          notas: value || '',
          ...(newCursoPostula && newCursoPostula !== currentLead?.curso_postula ? { curso_postula: newCursoPostula } : {})
        };
      } else {
        updatePayload = { [field]: value };
      }

      const { error } = await supabase
        .from('leads_admision')
        .update(updatePayload)
        .eq('id', leadId);

      if (error) throw error;
      setSaveFeedback('Guardado');
      setTimeout(() => setSaveFeedback(null), 1800);
      onLeadsChange();
    } catch (err) {
      console.error('Error guardando celda:', err);
      alert('No se pudo guardar el cambio en Supabase.');
    } finally {
      setIsSaving(false);
      setEditingCell(null);
    }
  };

  // Crear nueva fila vacía
  const handleCreateNewRow = async () => {
    setIsSaving(true);
    try {
      const { data, error } = await supabase
        .from('leads_admision')
        .insert([{
          nombre_apoderado: 'Nuevo Apoderado',
          email_apoderado: 'pendiente@correo.cl',
          telefono_apoderado: '+569',
          nombre_nino: 'Por ingresar',
          edad_nino: '4',
          curso_postula: 'Kinder (2027)',
          estado: 'nuevo',
          origen: 'Matriz Excel Admin',
          requiere_evaluacion_arancel: false,
          arquetipo: 'no_evaluado'
        }])
        .select()
        .single();

      if (error) throw error;
      onLeadsChange();
      setSaveFeedback('Fila creada');
      setTimeout(() => setSaveFeedback(null), 2000);
      // Iniciar edición en la nueva fila
      if (data) {
        setEditingCell({ id: data.id, field: 'nombre_apoderado' });
        setEditValue('Nuevo Apoderado');
      }
    } catch (err) {
      console.error('Error creando fila:', err);
      alert('Error al insertar fila en Supabase.');
    } finally {
      setIsSaving(false);
    }
  };

  // Eliminar filas seleccionadas
  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`¿Eliminar definitivamente ${selectedIds.length} registro(s) de admisiones?`)) return;

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('leads_admision')
        .delete()
        .in('id', selectedIds);

      if (error) throw error;
      setSelectedIds([]);
      onLeadsChange();
      setSaveFeedback(`${selectedIds.length} eliminados`);
      setTimeout(() => setSaveFeedback(null), 2000);
    } catch (err) {
      console.error('Error eliminando registros:', err);
      alert('Error al eliminar registros.');
    } finally {
      setIsSaving(false);
    }
  };

  // Cambio de estado masivo
  const handleBulkStatusChange = async (newStatus: string) => {
    if (selectedIds.length === 0 || !newStatus) return;
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('leads_admision')
        .update({ estado: newStatus })
        .in('id', selectedIds);

      if (error) throw error;
      setSelectedIds([]);
      onLeadsChange();
      setSaveFeedback('Estado actualizado');
      setTimeout(() => setSaveFeedback(null), 2000);
    } catch (err) {
      console.error('Error actualizando estados:', err);
      alert('Error al actualizar estados en lote.');
    } finally {
      setIsSaving(false);
    }
  };

  // Soporte de pegado nativo masivo (Ctrl+V / Cmd+V)
  const handlePaste = async (e: React.ClipboardEvent<HTMLDivElement>) => {
    const clipboardData = e.clipboardData.getData('text');
    if (!clipboardData || !clipboardData.includes('\t')) {
      // Si no es un texto tabulado de hoja de cálculo, dejamos que el navegador actúe normal
      return;
    }

    e.preventDefault();
    const rows = clipboardData.split(/\r?\n/).filter(r => r.trim().length > 0);
    if (rows.length === 0) return;

    setIsSaving(true);
    let insertedCount = 0;
    let updatedCount = 0;

    try {
      for (const row of rows) {
        const cols = row.split('\t').map(c => c.trim());
        if (cols.length < 2) continue;

        // Intentar mapear columnas según formato estándar solicitado:
        // [0: Fecha], [1: Apoderado], [2: Nombre niño/a], [3: Edad], [4: Curso postulado], [5: Teléfono], [6: Correo], [7: Horario preferido], [8: Dudas / comentarios]
        let apoderado = '';
        let nino = '';
        let edad = '';
        let curso = 'Kinder (2027)';
        let telefono = '';
        let correo = '';
        let horario = '';
        let dudas = '';

        if (cols.length >= 7) {
          apoderado = cols[1] || '';
          nino = cols[2] || '';
          edad = cols[3] || '';
          curso = cols[4] || 'Kinder (2027)';
          telefono = cols[5] || '';
          correo = cols[6] || '';
          horario = cols[7] || '';
          dudas = cols[8] || '';
        } else {
          // Heurística si pegan menos columnas
          cols.forEach(c => {
            if (c.includes('@')) correo = c;
            else if (c.match(/(\+56|9\d{8}|\d{7,8})/)) telefono = c;
            else if (c.match(/^\d{1,2}$/)) edad = c;
            else if (!apoderado) apoderado = c;
            else if (!nino) nino = c;
          });
        }

        if (!apoderado && !correo && !telefono) continue;

        // Serializar curso con horario y dudas si vienen presentes
        let cursoFinal = curso;
        if (horario) {
          cursoFinal = `${cursoFinal} | Horario: ${horario}`;
        }
        if (dudas) {
          cursoFinal = `${cursoFinal} | Dudas: ${dudas}`;
        }

        // Revisar si ya existe por teléfono o correo para no duplicar
        const cleanPhone = telefono.replace(/\D/g, '').slice(-8);
        const cleanEmail = correo.toLowerCase();

        const existing = leads.find(l => {
          const lPhone = (l.telefono_apoderado || '').replace(/\D/g, '').slice(-8);
          const lEmail = (l.email_apoderado || '').toLowerCase();
          return (cleanPhone && lPhone && cleanPhone === lPhone) || (cleanEmail && lEmail && cleanEmail === lEmail && cleanEmail !== 'pendiente');
        });

        if (existing) {
          await supabase
            .from('leads_admision')
            .update({
              nombre_apoderado: apoderado || existing.nombre_apoderado,
              nombre_nino: nino || existing.nombre_nino,
              edad_nino: edad || existing.edad_nino,
              curso_postula: cursoFinal || existing.curso_postula,
              telefono_apoderado: telefono || existing.telefono_apoderado,
              email_apoderado: correo || existing.email_apoderado,
              ...(dudas ? { notas: dudas } : {})
            })
            .eq('id', existing.id);
          updatedCount++;
        } else {
          await supabase
            .from('leads_admision')
            .insert([{
              nombre_apoderado: apoderado || 'Sin nombre',
              nombre_nino: nino || 'No especificado',
              edad_nino: edad || 'Pendiente',
              curso_postula: cursoFinal || 'Kinder (2027)',
              telefono_apoderado: telefono || '+569',
              email_apoderado: correo || 'Pendiente',
              estado: 'nuevo',
              origen: 'Pegado Masivo Ctrl+V',
              requiere_evaluacion_arancel: false,
              arquetipo: 'no_evaluado',
              notas: dudas || null
            }]);
          insertedCount++;
        }
      }

      setSaveFeedback(`Pegado exitoso: ${insertedCount} nuevos, ${updatedCount} actualizados`);
      setTimeout(() => setSaveFeedback(null), 3000);
      onLeadsChange();
    } catch (err) {
      console.error('Error al procesar pegado:', err);
      alert('Ocurrió un error al procesar las celdas pegadas.');
    } finally {
      setIsSaving(false);
    }
  };

  // Importar archivo .xlsx
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsSaving(true);
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const jsonRows = XLSX.utils.sheet_to_json<any>(worksheet, { header: 1 });

      if (jsonRows.length <= 1) {
        alert('El archivo no contiene filas de datos.');
        setIsSaving(false);
        return;
      }

      // La primera fila son encabezados
      const headers = (jsonRows[0] as string[]).map(h => (h || '').toString().toLowerCase().trim());
      const dataRows = jsonRows.slice(1);

      let inserted = 0;
      let updated = 0;

      for (const row of dataRows) {
        if (!row || row.length === 0) continue;
        
        let apoderado = '';
        let nino = '';
        let edad = '';
        let curso = 'Kinder (2027)';
        let telefono = '';
        let correo = '';
        let horario = '';
        let dudas = '';

        headers.forEach((h, idx) => {
          const val = row[idx] ? row[idx].toString().trim() : '';
          if (h.includes('apoderado') || h.includes('padre') || h.includes('madre')) apoderado = val;
          else if (h.includes('niño') || h.includes('postulante') || h.includes('hijo')) nino = val;
          else if (h.includes('edad')) edad = val;
          else if (h.includes('curso')) curso = val;
          else if (h.includes('teléfono') || h.includes('telefono') || h.includes('celular') || h.includes('whatsapp')) telefono = val;
          else if (h.includes('correo') || h.includes('email') || h.includes('mail')) correo = val;
          else if (h.includes('horario')) horario = val;
          else if (h.includes('duda') || h.includes('comentario') || h.includes('consulta') || h.includes('observaci')) dudas = val;
        });

        // Fallback posicional estricto al nuevo orden:
        // [0: Fecha], [1: Apoderado], [2: Nombre niño/a], [3: Edad], [4: Curso postulado], [5: Teléfono], [6: Correo], [7: Horario], [8: Dudas]
        if (!apoderado && row[1]) apoderado = row[1]?.toString().trim();
        if (!nino && row[2]) nino = row[2]?.toString().trim();
        if (!edad && row[3]) edad = row[3]?.toString().trim();
        if (!curso && row[4]) curso = row[4]?.toString().trim();
        if (!telefono && row[5]) telefono = row[5]?.toString().trim();
        if (!correo && row[6]) correo = row[6]?.toString().trim();
        if (!horario && row[7]) horario = row[7]?.toString().trim();
        if (!dudas && row[8]) dudas = row[8]?.toString().trim();

        if (!apoderado && !correo && !telefono) continue;

        // Serializar curso con horario y dudas si vienen presentes
        let cursoFinal = curso || 'Kinder (2027)';
        if (horario) {
          cursoFinal = `${cursoFinal} | Horario: ${horario}`;
        }
        if (dudas) {
          cursoFinal = `${cursoFinal} | Dudas: ${dudas}`;
        }

        const cleanPhone = telefono ? telefono.replace(/\D/g, '').slice(-8) : '';
        const cleanEmail = correo ? correo.toLowerCase() : '';

        const existing = leads.find(l => {
          const lPhone = (l.telefono_apoderado || '').replace(/\D/g, '').slice(-8);
          const lEmail = (l.email_apoderado || '').toLowerCase();
          return (cleanPhone && lPhone && cleanPhone === lPhone) || (cleanEmail && lEmail && cleanEmail === lEmail && cleanEmail !== 'pendiente');
        });

        if (existing) {
          await supabase
            .from('leads_admision')
            .update({
              nombre_apoderado: apoderado || existing.nombre_apoderado,
              nombre_nino: nino || existing.nombre_nino,
              edad_nino: edad || existing.edad_nino,
              curso_postula: cursoFinal || existing.curso_postula,
              telefono_apoderado: telefono || existing.telefono_apoderado,
              email_apoderado: correo || existing.email_apoderado,
              ...(dudas ? { notas: dudas } : {})
            })
            .eq('id', existing.id);
          updated++;
        } else {
          await supabase
            .from('leads_admision')
            .insert([{
              nombre_apoderado: apoderado || 'Sin nombre',
              nombre_nino: nino || 'No especificado',
              edad_nino: edad || 'Pendiente',
              curso_postula: cursoFinal || 'Kinder (2027)',
              telefono_apoderado: telefono || '+569',
              email_apoderado: correo || 'Pendiente',
              estado: 'nuevo',
              origen: `Importado .xlsx (${file.name})`,
              requiere_evaluacion_arancel: false,
              arquetipo: 'no_evaluado',
              notas: dudas || null
            }]);
          inserted++;
        }
      }

      setSaveFeedback(`Importación lista: ${inserted} agregados, ${updated} actualizados`);
      setTimeout(() => setSaveFeedback(null), 3000);
      onLeadsChange();
    } catch (err) {
      console.error('Error leyendo Excel:', err);
      alert('Error al procesar el archivo Excel. Asegúrate de que sea un archivo .xlsx válido.');
    } finally {
      setIsSaving(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Descargar .xlsx en formato oficial ordenado según requerimiento:
  // Fecha formulario | Apoderado | Nombre niño/a | Edad | Curso postulado | Teléfono | Correo | Horario preferido | Dudas / comentarios
  const handleDownloadOfficialExcel = () => {
    if (filteredLeads.length === 0) {
      alert('No hay filas para descargar.');
      return;
    }

    const dataRows = filteredLeads.map(lead => {
      const d = new Date(lead.created_at);
      const fecha = !isNaN(d.getTime()) 
        ? d.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' })
        : '';
      
      const apoderado = lead.nombre_apoderado ? lead.nombre_apoderado.trim() : '';
      const nino = lead.nombre_nino && lead.nombre_nino !== 'No especificado' ? lead.nombre_nino.trim() : (lead.nombre_nino || '');
      const edad = lead.edad_nino ? lead.edad_nino.trim() : '';
      const curso = normalizeCourse(lead.curso_postula);
      const telefono = (lead.telefono_apoderado && lead.telefono_apoderado !== 'Vía WhatsApp (Pendiente)') ? lead.telefono_apoderado.trim() : '';
      const correo = (lead.email_apoderado && lead.email_apoderado !== 'Pendiente') ? lead.email_apoderado.trim() : '';
      const horario = extractHorarioPreferido(lead);
      const dudas = extractDudasComentarios(lead);
      const statusTitle = columnsConfig.find(c => c.id === lead.estado)?.title || lead.estado;

      return {
        'Fecha formulario': fecha,
        'Apoderado': apoderado,
        'Nombre niño/a': nino,
        'Edad': edad,
        'Curso postulado': curso,
        'Teléfono': telefono,
        'Correo': correo,
        'Horario preferido': horario,
        'Dudas / comentarios': dudas,
        'Etapa CRM': statusTitle,
        'Arancel Fraterno': lead.requiere_evaluacion_arancel ? 'Sí' : 'No'
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(dataRows);
    worksheet['!cols'] = [
      { wch: 18 }, // Fecha formulario
      { wch: 32 }, // Apoderado
      { wch: 28 }, // Nombre niño/a
      { wch: 12 }, // Edad
      { wch: 26 }, // Curso postulado
      { wch: 18 }, // Teléfono
      { wch: 32 }, // Correo
      { wch: 24 }, // Horario preferido
      { wch: 40 }, // Dudas / comentarios
      { wch: 22 }, // Etapa CRM
      { wch: 16 }, // Arancel Fraterno
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Admisiones 2027');
    XLSX.writeFile(workbook, `Trekan_Matriz_Admisiones_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // Descargar plantilla .xlsx de ejemplo con el nuevo orden oficial
  const handleDownloadTemplate = () => {
    const templateRows = [
      {
        'Fecha formulario': '26-10-2026',
        'Apoderado': 'María Ignacia Silva',
        'Nombre niño/a': 'Lucas Silva',
        'Edad': '5',
        'Curso postulado': 'Kinder (2027)',
        'Teléfono': '+56912345678',
        'Correo': 'maria.silva@ejemplo.cl',
        'Horario preferido': 'Mañana (08:30 – 13:00)',
        'Dudas / comentarios': 'Consulta sobre talleres y metodología.'
      },
      {
        'Fecha formulario': '26-10-2026',
        'Apoderado': 'Felipe González',
        'Nombre niño/a': 'Julieta González',
        'Edad': '7',
        'Curso postulado': '2do Básico (2027)',
        'Teléfono': '+56987654321',
        'Correo': 'felipe.gonzalez@ejemplo.cl',
        'Horario preferido': 'Tarde',
        'Dudas / comentarios': 'Traslado desde otra región.'
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateRows);
    worksheet['!cols'] = [
      { wch: 18 }, { wch: 32 }, { wch: 28 }, { wch: 12 }, { wch: 26 }, { wch: 18 }, { wch: 32 }, { wch: 24 }, { wch: 40 }
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Plantilla');
    XLSX.writeFile(workbook, 'Plantilla_Admisiones_Trekan.xlsx');
  };

  return (
    <div 
      ref={tableContainerRef}
      onPaste={handlePaste}
      tabIndex={0}
      className="w-full flex flex-col gap-6 outline-none focus:ring-1 focus:ring-[var(--color-waldorf-mustard)]/30 rounded-3xl"
    >
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
        accept=".xlsx, .xls" 
        className="hidden" 
      />

      {/* DASHBOARD DE TOMA DE DECISIONES EN VIVO */}
      <div className="bg-gradient-to-br from-[#FAF8F5] to-[#F3EFEA] border border-[var(--color-waldorf-sage)]/30 rounded-3xl p-6 shadow-sm">
        
        {/* Cabecera del Dashboard */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-6 border-b border-[var(--color-waldorf-sage)]/20">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-waldorf-moss)]/10 text-[var(--color-waldorf-moss)] text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles size={14} className="text-[var(--color-waldorf-mustard)]" />
              Inteligencia de Matrícula · Admisión 2027
            </div>
            <h2 className="text-2xl font-serif font-bold text-[var(--color-waldorf-moss)]">
              Estado de Quórum y Proyección de Sostenibilidad
            </h2>
            <p className="text-xs text-[var(--color-waldorf-text-light)] mt-0.5">
              Datos consolidados en tiempo real. La viabilidad de las salas multigrado depende de alcanzar quórum por curso.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* KPI 1: Ingreso Proyectado */}
            <div className="bg-white/80 backdrop-blur-sm border border-[var(--color-waldorf-sage)]/20 rounded-2xl p-3.5 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                <DollarSign size={20} />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-gray-500">Proyección Mensual 2027</p>
                <p className="text-lg font-extrabold text-[var(--color-waldorf-moss)] font-mono">
                  ${ingresoMensualProyectado.toLocaleString('es-CL')}
                </p>
              </div>
            </div>

            {/* KPI 2: Total Activos */}
            <div className="bg-white/80 backdrop-blur-sm border border-[var(--color-waldorf-sage)]/20 rounded-2xl p-3.5 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--color-waldorf-moss)]/10 text-[var(--color-waldorf-moss)] flex items-center justify-center font-bold">
                <Users size={20} />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-gray-500">Familias en Proceso</p>
                <p className="text-lg font-extrabold text-[var(--color-waldorf-moss)] font-mono">
                  {activeLeads.length} <span className="text-xs font-medium text-gray-400">/ 75 total</span>
                </p>
              </div>
            </div>

            {/* KPI 3: Refugiados del Sistema */}
            <div className="bg-white/80 backdrop-blur-sm border border-[var(--color-waldorf-sage)]/20 rounded-2xl p-3.5 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                <ShieldCheck size={20} />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-gray-500">Refugiados Sistema</p>
                <p className="text-lg font-extrabold text-blue-900 font-mono">
                  {refugiadosCount} <span className="text-xs font-medium text-gray-400">familias</span>
                </p>
              </div>
            </div>

            {/* KPI 4: Requiere Arancel Fraterno */}
            <div className="bg-white/80 backdrop-blur-sm border border-[var(--color-waldorf-sage)]/20 rounded-2xl p-3.5 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
                <HeartHandshake size={20} />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-gray-500">Eval. Arancel / Beca</p>
                <p className="text-lg font-extrabold text-amber-900 font-mono">
                  {requiereArancelCount} <span className="text-xs font-medium text-gray-400">solicitudes</span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Monitoreo Visual de Quórum por Curso (Decision Grid) */}
        <div className="mt-5">
          <p className="text-xs font-bold text-[var(--color-waldorf-moss)] uppercase tracking-wider mb-3">
            Avance de Quórum por Nivel (Clic en uno o más cursos para filtrar la matriz):
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {Object.entries(quorumTargets).map(([curso, target]) => {
              const current = courseCounts[curso] || 0;
              const percentage = Math.min(100, Math.round((current / target) * 100));
              const isFull = current >= target;
              const isSelected = selectedCourses.includes(curso);

              return (
                <button
                  key={curso}
                  type="button"
                  onClick={() => toggleCourseFilter(curso)}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    isSelected 
                      ? 'bg-[var(--color-waldorf-moss)] text-white border-transparent shadow-md scale-102' 
                      : 'bg-white hover:bg-[#FAF8F5] border-[var(--color-waldorf-sage)]/20 shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className={`font-serif font-bold truncate max-w-[110px] ${isSelected ? 'text-white' : 'text-[var(--color-waldorf-moss)]'}`}>
                      {curso.replace(` (${ACTIVE_YEAR})`, '')}
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      isFull 
                        ? (isSelected ? 'bg-emerald-400 text-emerald-950' : 'bg-emerald-100 text-emerald-800')
                        : (isSelected ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800')
                    }`}>
                      {current} / {target}
                    </span>
                  </div>

                  {/* Barra de progreso */}
                  <div className={`w-full h-1.5 rounded-full overflow-hidden ${isSelected ? 'bg-white/20' : 'bg-gray-100'}`}>
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${
                        isFull 
                          ? 'bg-emerald-500' 
                          : percentage >= 50 ? 'bg-[var(--color-waldorf-mustard)]' : 'bg-orange-400'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <p className={`text-[10px] mt-1.5 ${isSelected ? 'text-white/80' : 'text-gray-500'}`}>
                    {isFull ? '✅ Quórum alcanzado' : `Faltan ${target - current} para quórum`}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

      </div>

      {/* BARRA DE HERRAMIENTAS Y ACCIONES DE LA MATRIZ */}
      <div className="bg-white border border-[var(--color-waldorf-sage)]/20 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
        
        {/* Lado izquierdo: Búsqueda y Filtros de Estado */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text"
              placeholder="Buscar en celdas (apoderado, correo, notas...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#FAF8F5] border border-[var(--color-waldorf-sage)]/20 rounded-xl pl-9 pr-8 py-2 text-xs text-gray-800 outline-none focus:border-[var(--color-waldorf-mustard)] transition-colors"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filtro Multi-Selección por Etapa CRM */}
          <div className="relative" ref={statusDropdownRef}>
            <button
              type="button"
              onClick={() => setIsStatusDropdownOpen(prev => !prev)}
              className="inline-flex items-center gap-2 bg-[#FAF8F5] border border-[var(--color-waldorf-sage)]/20 rounded-xl px-3 py-2 text-xs font-semibold text-[var(--color-waldorf-moss)] outline-none cursor-pointer hover:border-[var(--color-waldorf-sage)]/40 transition-colors"
            >
              <span>
                {selectedStatuses.length === 0
                  ? `Todas las etapas (${leads.length})`
                  : selectedStatuses.length === 1
                    ? `${columnsConfig.find(c => c.id === selectedStatuses[0])?.title || selectedStatuses[0]} (${leads.filter(l => l.estado === selectedStatuses[0]).length})`
                    : `${selectedStatuses.length} etapas seleccionadas`}
              </span>
              <ChevronDown size={14} className={`transition-transform ${isStatusDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isStatusDropdownOpen && (
              <div className="absolute left-0 mt-1.5 w-64 bg-white border border-[var(--color-waldorf-sage)]/25 rounded-2xl shadow-lg p-1.5 z-30">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStatuses([]);
                    setIsStatusDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs transition-colors ${
                    selectedStatuses.length === 0
                      ? 'bg-[var(--color-waldorf-moss)]/10 font-bold text-[var(--color-waldorf-moss)]'
                      : 'text-gray-700 hover:bg-[#FAF8F5]'
                  }`}
                >
                  <span>Todas las etapas</span>
                  <span className="text-[11px] font-mono text-gray-400">{leads.length}</span>
                </button>
                <div className="my-1 border-t border-[var(--color-waldorf-sage)]/10" />
                {columnsConfig.map(col => {
                  const isChecked = selectedStatuses.includes(col.id);
                  const count = leads.filter(l => l.estado === col.id).length;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => toggleStatusFilter(col.id)}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs text-gray-800 hover:bg-[#FAF8F5] transition-colors"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          isChecked
                            ? 'bg-[var(--color-waldorf-moss)] border-[var(--color-waldorf-moss)] text-white'
                            : 'border-gray-300 bg-white'
                        }`}>
                          {isChecked && <Check size={11} />}
                        </span>
                        <span className="truncate font-medium">{col.title}</span>
                      </span>
                      <span className="text-[11px] font-mono text-gray-400 shrink-0">{count}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {selectedStatuses.map(statusId => {
            const colTitle = columnsConfig.find(c => c.id === statusId)?.title || statusId;
            return (
              <button
                key={statusId}
                type="button"
                onClick={() => toggleStatusFilter(statusId)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--color-waldorf-moss)]/10 text-[var(--color-waldorf-moss)] text-xs font-bold hover:bg-[var(--color-waldorf-moss)]/20 transition-colors"
              >
                Etapa: {colTitle} <X size={12} />
              </button>
            );
          })}

          {selectedCourses.map(curso => (
            <button
              key={curso}
              type="button"
              onClick={() => toggleCourseFilter(curso)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--color-waldorf-mustard)]/20 text-[#1a2e25] text-xs font-bold hover:bg-[var(--color-waldorf-mustard)]/30 transition-colors"
            >
              Curso: {curso.replace(` (${ACTIVE_YEAR})`, '')} <X size={12} />
            </button>
          ))}

          {(selectedCourses.length + selectedStatuses.length) >= 2 && (
            <button
              type="button"
              onClick={() => {
                setSelectedCourses([]);
                setSelectedStatuses([]);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition-colors"
            >
              Limpiar filtros
            </button>
          )}

          {selectedIds.length > 0 && (
            <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-xl text-xs font-bold text-blue-900">
              <span>{selectedIds.length} seleccionadas</span>
              
              <select
                onChange={(e) => {
                  if (e.target.value) handleBulkStatusChange(e.target.value);
                  e.target.value = '';
                }}
                className="bg-white border border-blue-300 rounded-lg px-2 py-1 text-xs text-blue-900 outline-none cursor-pointer font-medium"
              >
                <option value="">Mover a...</option>
                {columnsConfig.map(col => (
                  <option key={col.id} value={col.id}>{col.title}</option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => openCommunicate(leads.filter(l => selectedIds.includes(l.id)), 'whatsapp', `${selectedIds.length} familias seleccionadas`)}
                className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors"
                title="Enviar WhatsApp a las filas seleccionadas"
              >
                <MessageCircle size={12} /> WhatsApp
              </button>

              <button
                type="button"
                onClick={() => openCommunicate(leads.filter(l => selectedIds.includes(l.id)), 'email', `${selectedIds.length} familias seleccionadas`)}
                className="inline-flex items-center gap-1 bg-[var(--color-waldorf-moss)] hover:bg-[#1f372e] text-white px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors"
                title="Enviar correo a las filas seleccionadas"
              >
                <Mail size={12} /> Correo
              </button>

              <button
                onClick={handleDeleteSelected}
                className="text-red-600 hover:text-red-800 p-1 transition-colors"
                title="Eliminar seleccionadas"
              >
                <Trash2 size={15} />
              </button>
            </div>
          )}
        </div>

        {/* Lado derecho: Botones de Operación de Excel */}
        <div className="flex flex-wrap items-center gap-2 justify-end">
          
          {saveFeedback && (
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl animate-fade-in flex items-center gap-1.5">
              <Check size={14} /> {saveFeedback}
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              const target = selectedIds.length > 0 ? leads.filter(l => selectedIds.includes(l.id)) : filteredLeads;
              const label = selectedIds.length > 0 ? `${selectedIds.length} seleccionadas` : 'Vista filtrada actual';
              openCommunicate(target, 'whatsapp', label);
            }}
            disabled={(selectedIds.length > 0 ? selectedIds.length : filteredLeads.length) === 0}
            className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-xs disabled:opacity-50"
            title="Enviar WhatsApp o Correo a las familias filtradas o seleccionadas"
          >
            <Send size={14} /> Comunicar ({selectedIds.length > 0 ? selectedIds.length : filteredLeads.length})
          </button>

          <button
            onClick={handleCreateNewRow}
            disabled={isSaving}
            className="flex items-center gap-1.5 bg-[var(--color-waldorf-moss)] hover:bg-[#1f372e] text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-xs"
          >
            <Plus size={15} /> Nueva Fila
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isSaving}
            className="flex items-center gap-1.5 bg-[#FAF8F5] hover:bg-[#F3EFEA] border border-[var(--color-waldorf-sage)]/30 text-[var(--color-waldorf-moss)] px-3.5 py-2 rounded-xl text-xs font-bold transition-colors shadow-xs"
            title="Importar archivo Excel (.xlsx)"
          >
            <Upload size={15} /> Cargar .xlsx
          </button>

          <button
            onClick={handleDownloadOfficialExcel}
            className="flex items-center gap-1.5 bg-[var(--color-waldorf-mustard)] hover:bg-[#c68f43] text-[#1a2e25] px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-xs"
            title="Descargar datos en Excel con formato oficial"
          >
            <Download size={15} /> Bajar .xlsx
          </button>

          <button
            onClick={handleDownloadTemplate}
            className="flex items-center gap-1 bg-[#FAF8F5] hover:bg-[#F3EFEA] border border-[var(--color-waldorf-sage)]/20 text-gray-600 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors"
            title="Descargar Plantilla Vacía (.xlsx)"
          >
            <FileSpreadsheet size={14} /> Plantilla
          </button>

          <button
            onClick={onLeadsChange}
            className="p-2 rounded-xl border border-[var(--color-waldorf-sage)]/20 text-gray-500 hover:text-[var(--color-waldorf-moss)] hover:bg-gray-50 transition-colors"
            title="Recargar datos de Supabase"
          >
            <RefreshCw size={15} className={isSaving ? 'animate-spin' : ''} />
          </button>

        </div>

      </div>

      {/* GRILLA INTERACTIVA SHEETJS (MATRIZ EXCEL) */}
      <div className="bg-white border border-[var(--color-waldorf-sage)]/25 rounded-3xl shadow-sm overflow-hidden flex flex-col">
        
        <div className="overflow-x-auto max-h-[70vh] custom-scrollbar">
          <table className="w-full border-collapse text-left text-xs">
            
            {/* Header Tipo Excel con nomenclatura de columnas [A], [B], [C] en orden oficial */}
            <thead className="sticky top-0 z-20 bg-[var(--color-waldorf-moss)] text-white font-serif select-none shadow-sm">
              <tr>
                <th className="w-10 p-3 text-center border-r border-white/10">
                  <input 
                    type="checkbox"
                    checked={selectedIds.length > 0 && selectedIds.length === filteredLeads.length}
                    onChange={(e) => {
                      if (e.target.checked) setSelectedIds(filteredLeads.map(l => l.id));
                      else setSelectedIds([]);
                    }}
                    className="w-3.5 h-3.5 accent-[var(--color-waldorf-mustard)] cursor-pointer rounded"
                  />
                </th>
                <th className="p-3 font-mono font-medium text-[11px] text-[var(--color-waldorf-mustard)] border-r border-white/10 min-w-[120px]">
                  [A] FECHA FORMULARIO
                </th>
                <th className="p-3 font-serif font-bold text-xs tracking-wide border-r border-white/10 min-w-[190px]">
                  [B] APODERADO *
                </th>
                <th className="p-3 font-serif font-bold text-xs tracking-wide border-r border-white/10 min-w-[170px]">
                  [C] NOMBRE NIÑO/A
                </th>
                <th className="p-3 font-serif font-bold text-xs tracking-wide border-r border-white/10 min-w-[70px] text-center">
                  [D] EDAD
                </th>
                <th className="p-3 font-serif font-bold text-xs tracking-wide border-r border-white/10 min-w-[180px]">
                  [E] CURSO POSTULADO
                </th>
                <th className="p-3 font-serif font-bold text-xs tracking-wide border-r border-white/10 min-w-[130px]">
                  [F] TELÉFONO *
                </th>
                <th className="p-3 font-serif font-bold text-xs tracking-wide border-r border-white/10 min-w-[190px]">
                  [G] CORREO *
                </th>
                <th className="p-3 font-serif font-bold text-xs tracking-wide border-r border-white/10 min-w-[160px]">
                  [H] HORARIO PREFERIDO
                </th>
                <th className="p-3 font-serif font-bold text-xs tracking-wide border-r border-white/10 min-w-[220px]">
                  [I] DUDAS / COMENTARIOS
                </th>
                <th className="p-3 font-serif font-bold text-xs tracking-wide border-r border-white/10 min-w-[180px]">
                  [J] ETAPA CRM
                </th>
                <th className="p-3 font-serif font-bold text-xs tracking-wide border-r border-white/10 min-w-[90px] text-center">
                  [K] ARANCEL
                </th>
                <th className="p-3 font-serif font-bold text-xs tracking-wide min-w-[190px]">
                  [L] ARQUETIPO FAMILIA
                </th>
              </tr>
            </thead>

            {/* Filas de Datos */}
            <tbody className="divide-y divide-[var(--color-waldorf-sage)]/10 font-sans">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-16 text-center text-gray-400 bg-[#FAF8F5]">
                    <FileSpreadsheet className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                    <p className="font-serif text-sm font-bold text-gray-600">No hay filas que coincidan con los filtros</p>
                    <p className="text-xs text-gray-400 mt-1">Puedes pegar celdas copiadas con Ctrl+V o presionar &quot;+ Nueva Fila&quot;.</p>
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead, idx) => {
                  const isSelected = selectedIds.includes(lead.id);
                  const d = new Date(lead.created_at);
                  const fechaStr = !isNaN(d.getTime()) ? d.toLocaleDateString('es-CL') : '';
                  const statusConfig = columnsConfig.find(c => c.id === lead.estado);
                  const currentArchetype = archetypes.find(a => a.id === lead.arquetipo) || archetypes[0];
                  const horarioStr = extractHorarioPreferido(lead);
                  const dudasStr = extractDudasComentarios(lead);

                  return (
                    <tr 
                      key={lead.id}
                      className={`transition-colors hover:bg-[#FAF8F5] ${isSelected ? 'bg-blue-50/70' : (idx % 2 === 0 ? 'bg-white' : 'bg-[#FDFBF7]')}`}
                    >
                      {/* Checkbox de Fila */}
                      <td className="p-2.5 text-center border-r border-gray-100">
                        <input 
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedIds(prev => [...prev, lead.id]);
                            else setSelectedIds(prev => prev.filter(i => i !== lead.id));
                          }}
                          className="w-3.5 h-3.5 accent-[var(--color-waldorf-moss)] cursor-pointer rounded"
                        />
                      </td>

                      {/* [A] FECHA FORMULARIO */}
                      <td className="p-2.5 font-mono text-gray-500 text-[11px] border-r border-gray-100 whitespace-nowrap">
                        {fechaStr}
                      </td>

                      {/* [B] APODERADO * (Editable Inline) */}
                      <td 
                        onDoubleClick={() => {
                          setEditingCell({ id: lead.id, field: 'nombre_apoderado' });
                          setEditValue(lead.nombre_apoderado || '');
                        }}
                        className="p-2.5 font-medium text-gray-900 border-r border-gray-100 cursor-text"
                        title="Doble clic para editar apoderado"
                      >
                        {editingCell?.id === lead.id && editingCell?.field === 'nombre_apoderado' ? (
                          <input 
                            type="text"
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => saveCellEdit(lead.id, 'nombre_apoderado', editValue)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveCellEdit(lead.id, 'nombre_apoderado', editValue);
                              if (e.key === 'Escape') setEditingCell(null);
                            }}
                            className="w-full bg-white border border-[var(--color-waldorf-mustard)] rounded px-2 py-1 text-xs outline-none shadow-xs font-semibold"
                          />
                        ) : (
                          <span className="truncate block font-semibold text-[var(--color-waldorf-moss)]">
                            {lead.nombre_apoderado || <em className="text-gray-400">Sin apoderado</em>}
                          </span>
                        )}
                      </td>

                      {/* [C] NOMBRE NIÑO/A (Editable Inline) */}
                      <td 
                        onDoubleClick={() => {
                          setEditingCell({ id: lead.id, field: 'nombre_nino' });
                          setEditValue(lead.nombre_nino || '');
                        }}
                        className="p-2.5 text-gray-800 border-r border-gray-100 cursor-text"
                        title="Doble clic para editar nombre del niño/a"
                      >
                        {editingCell?.id === lead.id && editingCell?.field === 'nombre_nino' ? (
                          <input 
                            type="text"
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => saveCellEdit(lead.id, 'nombre_nino', editValue)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveCellEdit(lead.id, 'nombre_nino', editValue);
                              if (e.key === 'Escape') setEditingCell(null);
                            }}
                            className="w-full bg-white border border-[var(--color-waldorf-mustard)] rounded px-2 py-1 text-xs outline-none shadow-xs"
                          />
                        ) : (
                          <span className="truncate block font-medium">
                            {lead.nombre_nino || <em className="text-gray-400">No indicado</em>}
                          </span>
                        )}
                      </td>

                      {/* [D] EDAD (Editable Inline) */}
                      <td 
                        onDoubleClick={() => {
                          setEditingCell({ id: lead.id, field: 'edad_nino' });
                          setEditValue(lead.edad_nino || '');
                        }}
                        className="p-2.5 text-center font-bold text-gray-700 border-r border-gray-100 cursor-text"
                        title="Doble clic para editar edad"
                      >
                        {editingCell?.id === lead.id && editingCell?.field === 'edad_nino' ? (
                          <input 
                            type="text"
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => saveCellEdit(lead.id, 'edad_nino', editValue)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveCellEdit(lead.id, 'edad_nino', editValue);
                              if (e.key === 'Escape') setEditingCell(null);
                            }}
                            className="w-12 mx-auto bg-white border border-[var(--color-waldorf-mustard)] rounded px-1 py-1 text-xs text-center outline-none shadow-xs font-bold"
                          />
                        ) : (
                          <span>{lead.edad_nino || '-'}</span>
                        )}
                      </td>

                      {/* [E] CURSO POSTULADO (Dropdown con cursos oficiales y soporte hermanos) */}
                      <td className="p-2.5 border-r border-gray-100">
                        <select
                          value={officialCoursesActive.includes(lead.curso_postula) ? lead.curso_postula : (lead.curso_postula && lead.curso_postula.includes(',') ? lead.curso_postula : normalizeCourse(lead.curso_postula))}
                          onChange={(e) => {
                            const newCourse = e.target.value;
                            let fullValue = newCourse;
                            if (lead.curso_postula && lead.curso_postula.includes('|')) {
                              const parts = lead.curso_postula.split('|');
                              parts[0] = newCourse;
                              fullValue = parts.join(' | ');
                            }
                            saveCellEdit(lead.id, 'curso_postula', fullValue);
                          }}
                          className="w-full bg-transparent border-0 font-medium text-gray-800 text-xs py-1 px-1.5 rounded hover:bg-gray-100/80 outline-none cursor-pointer focus:bg-white focus:ring-1 focus:ring-[var(--color-waldorf-mustard)]"
                        >
                          {!officialCoursesActive.includes(lead.curso_postula) && lead.curso_postula && (
                            <option value={lead.curso_postula}>
                              {lead.curso_postula.includes(',') ? `👫 ${lead.curso_postula}` : lead.curso_postula}
                            </option>
                          )}
                          {officialCoursesActive.map(curso => (
                            <option key={curso} value={curso}>{curso}</option>
                          ))}
                        </select>
                      </td>

                      {/* [F] TELÉFONO * (Editable Inline) */}
                      <td 
                        onDoubleClick={() => {
                          setEditingCell({ id: lead.id, field: 'telefono_apoderado' });
                          setEditValue(lead.telefono_apoderado || '');
                        }}
                        className="p-2.5 font-mono text-gray-700 border-r border-gray-100 cursor-text whitespace-nowrap"
                        title="Doble clic para editar teléfono"
                      >
                        {editingCell?.id === lead.id && editingCell?.field === 'telefono_apoderado' ? (
                          <input 
                            type="text"
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => saveCellEdit(lead.id, 'telefono_apoderado', editValue)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveCellEdit(lead.id, 'telefono_apoderado', editValue);
                              if (e.key === 'Escape') setEditingCell(null);
                            }}
                            className="w-full bg-white border border-[var(--color-waldorf-mustard)] rounded px-2 py-1 text-xs outline-none shadow-xs font-mono"
                          />
                        ) : (
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="truncate block">
                              {lead.telefono_apoderado || <em className="text-gray-400">Sin teléfono</em>}
                            </span>
                            {(() => {
                              const normPhone = normalizeWhatsAppPhone(lead.telefono_apoderado);
                              if (!normPhone) return null;
                              const msg = renderPersonalMessage(getAutoWhatsAppTemplate(lead.curso_postula, lead.edad_nino), lead);
                              return (
                                <a
                                  href={buildWaUrl(normPhone, msg)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  onDoubleClick={(e) => e.stopPropagation()}
                                  className="shrink-0 p-1 rounded-md text-emerald-700 hover:bg-emerald-100 transition-colors"
                                  title="Abrir WhatsApp con mensaje sugerido"
                                >
                                  <MessageCircle size={13} />
                                </a>
                              );
                            })()}
                          </div>
                        )}
                      </td>

                      {/* [G] CORREO * (Editable Inline) */}
                      <td 
                        onDoubleClick={() => {
                          setEditingCell({ id: lead.id, field: 'email_apoderado' });
                          setEditValue(lead.email_apoderado === 'Pendiente' ? '' : (lead.email_apoderado || ''));
                        }}
                        className="p-2.5 text-gray-700 border-r border-gray-100 cursor-text font-mono text-[11px]"
                        title="Doble clic para editar correo"
                      >
                        {editingCell?.id === lead.id && editingCell?.field === 'email_apoderado' ? (
                          <input 
                            type="email"
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => saveCellEdit(lead.id, 'email_apoderado', editValue || 'Pendiente')}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveCellEdit(lead.id, 'email_apoderado', editValue || 'Pendiente');
                              if (e.key === 'Escape') setEditingCell(null);
                            }}
                            className="w-full bg-white border border-[var(--color-waldorf-mustard)] rounded px-2 py-1 text-xs outline-none shadow-xs"
                          />
                        ) : (
                          <div className="flex items-center justify-between gap-1.5">
                            <span className={`truncate block ${lead.email_apoderado === 'Pendiente' ? 'text-orange-500 italic' : 'text-gray-700'}`}>
                              {lead.email_apoderado || <em className="text-gray-400">Pendiente</em>}
                            </span>
                            {lead.email_apoderado && lead.email_apoderado.includes('@') && lead.email_apoderado !== 'Pendiente' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openCommunicate([lead], 'email', lead.nombre_apoderado || lead.email_apoderado);
                                }}
                                onDoubleClick={(e) => e.stopPropagation()}
                                className="shrink-0 p-1 rounded-md text-amber-700 hover:bg-amber-100 transition-colors"
                                title="Enviar correo a esta familia"
                              >
                                <Mail size={13} />
                              </button>
                            )}
                          </div>
                        )}
                      </td>

                      {/* [H] HORARIO PREFERIDO (Editable Inline) */}
                      <td 
                        onDoubleClick={() => {
                          setEditingCell({ id: lead.id, field: 'horario_preferido' });
                          setEditValue(horarioStr);
                        }}
                        className="p-2.5 text-gray-700 border-r border-gray-100 cursor-text text-xs"
                        title="Doble clic para editar horario preferido"
                      >
                        {editingCell?.id === lead.id && editingCell?.field === 'horario_preferido' ? (
                          <input 
                            type="text"
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => saveCellEdit(lead.id, 'horario_preferido', editValue)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveCellEdit(lead.id, 'horario_preferido', editValue);
                              if (e.key === 'Escape') setEditingCell(null);
                            }}
                            placeholder="Ej: Mañana (08:30 – 13:00)"
                            className="w-full bg-white border border-[var(--color-waldorf-mustard)] rounded px-2 py-1 text-xs outline-none shadow-xs"
                          />
                        ) : (
                          <span className="truncate block max-w-[160px]">
                            {horarioStr || <em className="text-gray-300">Por coordinar</em>}
                          </span>
                        )}
                      </td>

                      {/* [I] DUDAS / COMENTARIOS (Editable Inline) */}
                      <td 
                        onDoubleClick={() => {
                          setEditingCell({ id: lead.id, field: 'dudas_comentarios' });
                          setEditValue(dudasStr);
                        }}
                        className="p-2.5 text-gray-700 border-r border-gray-100 cursor-text text-xs"
                        title="Doble clic para editar dudas/comentarios"
                      >
                        {editingCell?.id === lead.id && editingCell?.field === 'dudas_comentarios' ? (
                          <input 
                            type="text"
                            autoFocus
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => saveCellEdit(lead.id, 'dudas_comentarios', editValue)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveCellEdit(lead.id, 'dudas_comentarios', editValue);
                              if (e.key === 'Escape') setEditingCell(null);
                            }}
                            placeholder="Dudas, consultas o comentarios"
                            className="w-full bg-white border border-[var(--color-waldorf-mustard)] rounded px-2 py-1 text-xs outline-none shadow-xs"
                          />
                        ) : (
                          <span className="truncate block max-w-[220px]" title={dudasStr}>
                            {dudasStr || <em className="text-gray-300">Sin dudas registradas</em>}
                          </span>
                        )}
                      </td>

                      {/* [J] ETAPA CRM (Selector con badges) */}
                      <td className="p-2.5 border-r border-gray-100">
                        <select
                          value={lead.estado}
                          onChange={(e) => saveCellEdit(lead.id, 'estado', e.target.value)}
                          className={`w-full py-1 px-2 rounded-lg text-xs font-bold border-0 cursor-pointer outline-none transition-colors ${
                            lead.estado === 'matriculado' ? 'bg-emerald-100 text-emerald-800' :
                            lead.estado === 'evaluacion' ? 'bg-purple-100 text-purple-800' :
                            lead.estado === 'entrevista' ? 'bg-blue-100 text-blue-800' :
                            lead.estado === 'nuevo' ? 'bg-amber-100 text-amber-800' :
                            lead.estado === 'no_corresponde' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {columnsConfig.map(c => (
                            <option key={c.id} value={c.id}>{c.title}</option>
                          ))}
                        </select>
                      </td>

                      {/* [K] ARANCEL FRATERNO (Checkbox) */}
                      <td className="p-2.5 text-center border-r border-gray-100">
                        <input 
                          type="checkbox"
                          checked={!!lead.requiere_evaluacion_arancel}
                          onChange={(e) => saveCellEdit(lead.id, 'requiere_evaluacion_arancel', e.target.checked)}
                          className="w-4 h-4 accent-amber-600 cursor-pointer rounded"
                          title="¿Solicita evaluación de arancel diferenciado?"
                        />
                      </td>

                      {/* [L] ARQUETIPO (Dropdown) */}
                      <td className="p-2.5">
                        <select
                          value={lead.arquetipo || 'no_evaluado'}
                          onChange={(e) => saveCellEdit(lead.id, 'arquetipo', e.target.value)}
                          className={`w-full py-1 px-2 rounded-lg text-[11px] font-bold border-0 cursor-pointer outline-none ${currentArchetype.color}`}
                        >
                          {archetypes.map(arc => (
                            <option key={arc.id} value={arc.id}>{arc.label}</option>
                          ))}
                        </select>
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>

          </table>
        </div>

        {/* Footer con Tips y Estado */}
        <div className="bg-[#FAF8F5] border-t border-[var(--color-waldorf-sage)]/20 px-6 py-3.5 flex flex-col sm:flex-row justify-between items-center text-xs text-gray-500 gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[var(--color-waldorf-moss)] font-bold font-mono">
              {filteredLeads.length} filas visibles
            </span>
            <span>·</span>
            <span>💡 Doble clic: Editar celda · Enter: Guardar · Ctrl+V: Pegar celdas directo de Excel o Google Sheets</span>
          </div>

          <div className="flex items-center gap-2 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-emerald-800 font-semibold">Sincronizado en tiempo real con Supabase CRM</span>
          </div>
        </div>

      </div>

      <AdmisionesComunicarModal
        isOpen={commModalOpen}
        onClose={() => setCommModalOpen(false)}
        leads={commModalLeads}
        initialTab={commModalTab}
        contextLabel={commModalLabel}
      />

    </div>
  );
}
