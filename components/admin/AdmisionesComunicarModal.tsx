'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  X,
  MessageCircle,
  Mail,
  ExternalLink,
  Download,
  Send,
  Check,
  AlertCircle,
  RefreshCw,
  Square,
  QrCode,
  Wifi,
  WifiOff,
} from 'lucide-react';
import ADMISION_CONFIG from '@/config/admision';
import {
  AUTO_SEGMENT_TEMPLATES,
  SEGMENT_LABELS,
  WHATSAPP_TEMPLATES,
  WhatsAppTemplateId,
  CampaignSegment,
  normalizeWhatsAppPhone,
  formatPhoneDisplay,
  classifySegment,
  getAutoWhatsAppTemplate,
  renderPersonalMessage,
  buildWaUrl,
  buildEditorialEmailHtml,
} from '@/lib/whatsappTemplates';
import type { LeadAdmision } from './MatrizExcelAdmisiones';

interface AdmisionesComunicarModalProps {
  isOpen: boolean;
  onClose: () => void;
  leads: LeadAdmision[];
  initialTab?: 'whatsapp' | 'email';
  contextLabel: string;
}

const BAILEYS_URL = 'http://localhost:3001';
const yr = ADMISION_CONFIG.activeYear;

const EMAIL_PRESETS = [
  {
    id: 'seguimiento_etapa',
    label: 'Seguimiento Encuentro / Práctica Viva',
    subject: `🌿 Seguimiento Admisión ${yr} · Colegio Waldorf Trekan`,
    body: `Estimada familia,

Les escribimos con calma desde el equipo de acogida del Colegio Waldorf Trekan para saber cómo han sentido el proceso de admisión ${yr} y si tienen alguna duda que podamos conversar.

Si desean coordinar el siguiente paso o visitarnos nuevamente en nuestra casona de Las Azaleas 96, Parque Ivian 1, Puerto Varas, pueden responder directamente a este correo o escribirnos por WhatsApp.`,
  },
  {
    id: 'invitacion_visita',
    label: 'Invitación a visita pedagógica',
    subject: `🌱 Invitación a conocer nuestra casona · Admisión ${yr}`,
    body: `Estimada familia,

Nos encantaría abrirles las puertas de nuestra casona en Las Azaleas 96, Parque Ivian 1, Puerto Varas, para recorrer las salas con calma y conversar sobre nuestra propuesta pedagógica ${yr} en grupos pequeños (máximo 16 niños por curso).

Pueden responder este correo con los días y horarios que mejor les acomoden para agendar su visita.`,
  },
  {
    id: 'libre',
    label: 'Mensaje libre',
    subject: '',
    body: '',
  },
];

function isValidEmail(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed === 'pendiente' || trimmed === 'pendiente@correo.cl') return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export default function AdmisionesComunicarModal({
  isOpen,
  onClose,
  leads,
  initialTab = 'whatsapp',
  contextLabel,
}: AdmisionesComunicarModalProps) {
  const [tab, setTab] = useState<'whatsapp' | 'email'>(initialTab);
  const [templateId, setTemplateId] = useState<WhatsAppTemplateId>('auto_curso');
  const [customWaText, setCustomWaText] = useState<string>(WHATSAPP_TEMPLATES.seguimiento_etapa.body);
  const [openedPhones, setOpenedPhones] = useState<Record<string, boolean>>({});

  // Estado motor Baileys local
  const [baileysStatus, setBaileysStatus] = useState<'checking' | 'connected' | 'qr' | 'disconnected'>('checking');
  const [autoSending, setAutoSending] = useState(false);
  const [autoProgress, setAutoProgress] = useState<{ sent: number; failed: number; total: number; current: string; waitSec: number }>({
    sent: 0,
    failed: 0,
    total: 0,
    current: '',
    waitSec: 0,
  });
  const [sentPhones, setSentPhones] = useState<Record<string, boolean>>({});
  const stopRef = useRef(false);

  // Estado pestaña Correo
  const [emailPreset, setEmailPreset] = useState('seguimiento_etapa');
  const [emailSubject, setEmailSubject] = useState(EMAIL_PRESETS[0].subject);
  const [emailBody, setEmailBody] = useState(EMAIL_PRESETS[0].body);
  const [emailSending, setEmailSending] = useState(false);
  const [emailResult, setEmailResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setEmailResult(null);
      checkBaileys();
    } else {
      stopRef.current = true;
    }
  }, [isOpen, initialTab]);

  const checkBaileys = async () => {
    setBaileysStatus('checking');
    try {
      const res = await fetch(`${BAILEYS_URL}/api/status`, {
        signal: AbortSignal.timeout(2500),
      });
      if (!res.ok) {
        setBaileysStatus('disconnected');
        return;
      }
      const data = await res.json();
      if (data.status === 'connected') setBaileysStatus('connected');
      else if (data.status === 'qr' || data.qr) setBaileysStatus('qr');
      else setBaileysStatus('disconnected');
    } catch {
      setBaileysStatus('disconnected');
    }
  };

  // Deduplicación WhatsApp por teléfono normalizado
  const { waRecipients, waMissingCount, segmentCounts } = useMemo(() => {
    const seen = new Set<string>();
    const valid: Array<{
      id: string;
      phone: string;
      displayPhone: string;
      lead: LeadAdmision;
      segment: CampaignSegment;
    }> = [];
    let missing = 0;
    const segCounts: Record<CampaignSegment, number> = {
      BIGRADO_2_3: 0,
      BIGRADO_4_5: 0,
      BIGRADO_6_7: 0,
      KINDER_JARDIN: 0,
      OTROS: 0,
    };

    for (const lead of leads) {
      const norm = normalizeWhatsAppPhone(lead.telefono_apoderado);
      if (!norm) {
        missing++;
        continue;
      }
      if (seen.has(norm)) continue;
      seen.add(norm);
      const segment = classifySegment(lead.curso_postula, lead.edad_nino);
      segCounts[segment]++;
      valid.push({
        id: lead.id,
        phone: norm,
        displayPhone: formatPhoneDisplay(norm),
        lead,
        segment,
      });
    }
    return { waRecipients: valid, waMissingCount: missing, segmentCounts: segCounts };
  }, [leads]);

  // Deduplicación Email
  const { validEmails, emailMissingCount } = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    let missing = 0;
    for (const lead of leads) {
      const em = (lead.email_apoderado || '').trim().toLowerCase();
      if (!isValidEmail(em)) {
        missing++;
        continue;
      }
      if (seen.has(em)) continue;
      seen.add(em);
      list.push(em);
    }
    return { validEmails: list, emailMissingCount: missing };
  }, [leads]);

  const getMessageForLead = (lead: LeadAdmision): string => {
    const tpl =
      templateId === 'auto_curso'
        ? getAutoWhatsAppTemplate(lead.curso_postula, lead.edad_nino)
        : customWaText;
    return renderPersonalMessage(tpl, lead);
  };

  const handleSelectTemplate = (nextId: WhatsAppTemplateId) => {
    setTemplateId(nextId);
    if (nextId !== 'auto_curso') {
      setCustomWaText(WHATSAPP_TEMPLATES[nextId].body);
    }
  };

  const handleExportExcel = () => {
    if (waRecipients.length === 0) return;

    const header = [
      'N°',
      'Segmento',
      'Curso',
      'Apoderado',
      'Niño/a',
      'Teléfono',
      'Enviar WhatsApp',
      'Estado Envío',
      'Mensaje Personalizado',
    ];
    const aoa: (string | number)[][] = [header];
    waRecipients.forEach((item, idx) => {
      const msg = getMessageForLead(item.lead);
      aoa.push([
        idx + 1,
        SEGMENT_LABELS[item.segment],
        item.lead.curso_postula?.split(' | ')[0] || '',
        item.lead.nombre_apoderado || '',
        item.lead.nombre_nino || '',
        item.displayPhone,
        'Abrir WhatsApp ->',
        sentPhones[item.phone] || openedPhones[item.phone] ? 'Enviado / Abierto' : '',
        msg,
      ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    // Hipervínculo nativo por celda (evita el límite de 255 caracteres de =HYPERLINK())
    waRecipients.forEach((item, idx) => {
      const msg = getMessageForLead(item.lead);
      const cellRef = XLSX.utils.encode_cell({ r: idx + 1, c: 6 });
      ws[cellRef].l = { Target: buildWaUrl(item.phone, msg), Tooltip: 'Abrir chat en WhatsApp' };
    });

    ws['!cols'] = [
      { wch: 6 },
      { wch: 24 },
      { wch: 20 },
      { wch: 26 },
      { wch: 20 },
      { wch: 18 },
      { wch: 20 },
      { wch: 16 },
      { wch: 62 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'WhatsApp_Admisiones');
    XLSX.writeFile(wb, `Trekan_WhatsApp_Filtro_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const sleepWithCountdown = async (seconds: number, currentLabel: string) => {
    for (let left = seconds; left > 0; left--) {
      if (stopRef.current) break;
      setAutoProgress((prev) => ({ ...prev, current: currentLabel, waitSec: left }));
      await new Promise((r) => setTimeout(r, 1000));
    }
  };

  const handleAutoSend = async () => {
    const pending = waRecipients.filter((r) => !sentPhones[r.phone]);
    if (pending.length === 0) return;
    if (baileysStatus !== 'connected') return;

    const estMin = Math.ceil((pending.length * 35) / 60);
    const ok = confirm(
      `Se enviarán ${pending.length} mensajes vía WhatsApp de Ivonne (localhost:3001) con pausa aleatoria anti-ban de 25–45 segundos (~${estMin} min total).\n\n¿Confirmas iniciar el envío?`
    );
    if (!ok) return;

    stopRef.current = false;
    setAutoSending(true);
    setAutoProgress({ sent: 0, failed: 0, total: pending.length, current: '', waitSec: 0 });

    let sent = 0;
    let failed = 0;

    for (let i = 0; i < pending.length; i++) {
      if (stopRef.current) break;
      const item = pending[i];
      const masked = `***${item.phone.slice(-4)}`;
      setAutoProgress((prev) => ({
        ...prev,
        current: `Enviando ${i + 1}/${pending.length} (${masked})`,
        waitSec: 0,
      }));

      try {
        const res = await fetch(`${BAILEYS_URL}/api/send-message`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: item.phone,
            message: getMessageForLead(item.lead),
          }),
        });
        if (res.ok) {
          sent++;
          setSentPhones((prev) => ({ ...prev, [item.phone]: true }));
        } else {
          failed++;
        }
      } catch {
        failed++;
      }

      setAutoProgress((prev) => ({ ...prev, sent, failed }));

      if (i < pending.length - 1 && !stopRef.current) {
        const isRest = (i + 1) % 15 === 0;
        const delay = isRest
          ? 90 + Math.floor(Math.random() * 31)
          : 25 + Math.floor(Math.random() * 21);
        await sleepWithCountdown(delay, isRest ? 'Descanso anti-ban' : 'Pausa anti-ban');
      }
    }

    setAutoSending(false);
    setAutoProgress((prev) => ({ ...prev, waitSec: 0, current: stopRef.current ? 'Detenido' : 'Finalizado' }));
  };

  const handleSendEmails = async () => {
    if (validEmails.length === 0) return;
    if (!emailSubject.trim() || !emailBody.trim()) {
      setEmailResult({ ok: false, text: 'Completa asunto y mensaje antes de enviar.' });
      return;
    }

    const ok = confirm(
      `Se enviará el correo "${emailSubject.trim()}" (en copia oculta BCC) a ${validEmails.length} familia(s) vía /api/campaigns.\n\n¿Confirmas enviar?`
    );
    if (!ok) return;

    setEmailSending(true);
    setEmailResult(null);
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: emailSubject.trim(),
          body_html: buildEditorialEmailHtml(emailSubject, emailBody),
          recipients: validEmails,
          template: `admisiones-${emailPreset}`,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setEmailResult({
          ok: true,
          text: `Envío completado: ${data.sentCount} enviado(s), ${data.failedCount} fallido(s).`,
        });
      } else {
        setEmailResult({ ok: false, text: data.error || 'No se pudo completar el envío.' });
      }
    } catch {
      setEmailResult({ ok: false, text: 'Error de red al conectar con /api/campaigns.' });
    } finally {
      setEmailSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => {
        if (!autoSending && !emailSending) onClose();
      }}
    >
      <div
        className="bg-[#FDFBF7] border border-[var(--color-waldorf-sage)]/30 rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[var(--color-waldorf-moss)] text-white px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-serif font-bold">Comunicar a Familias</h2>
            <p className="text-xs text-white/80 mt-0.5">
              {contextLabel} · {leads.length} registro(s) en esta selección
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!autoSending && !emailSending) onClose();
            }}
            className="p-2 rounded-xl hover:bg-white/15 transition-colors"
            title="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="bg-[#F5EFE4] border-b border-[var(--color-waldorf-sage)]/20 px-6 pt-3 flex gap-2">
          <button
            type="button"
            onClick={() => setTab('whatsapp')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold transition-colors border border-b-0 ${
              tab === 'whatsapp'
                ? 'bg-[#FDFBF7] text-[var(--color-waldorf-moss)] border-[var(--color-waldorf-sage)]/25'
                : 'bg-transparent text-gray-600 border-transparent hover:text-[var(--color-waldorf-moss)]'
            }`}
          >
            <MessageCircle size={15} className="text-emerald-600" />
            WhatsApp ({waRecipients.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('email')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold transition-colors border border-b-0 ${
              tab === 'email'
                ? 'bg-[#FDFBF7] text-[var(--color-waldorf-moss)] border-[var(--color-waldorf-sage)]/25'
                : 'bg-transparent text-gray-600 border-transparent hover:text-[var(--color-waldorf-moss)]'
            }`}
          >
            <Mail size={15} className="text-amber-700" />
            Correo ({validEmails.length})
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {tab === 'whatsapp' && (
            <>
              {/* Resumen + Estado Baileys */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white border border-[var(--color-waldorf-sage)]/20 rounded-2xl p-4">
                <div className="text-xs text-gray-700 space-y-1">
                  <p className="font-bold text-[var(--color-waldorf-moss)]">
                    {waRecipients.length} teléfono(s) válido(s) único(s)
                    {waMissingCount > 0 && (
                      <span className="font-normal text-amber-700 ml-2">
                        · {waMissingCount} sin teléfono válido
                      </span>
                    )}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(segmentCounts) as CampaignSegment[])
                      .filter((k) => segmentCounts[k] > 0)
                      .map((k) => (
                        <span
                          key={k}
                          className="px-2 py-0.5 rounded-full bg-[#F5EFE4] text-[10px] font-semibold text-[var(--color-waldorf-moss)]"
                        >
                          {SEGMENT_LABELS[k]}: {segmentCounts[k]}
                        </span>
                      ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {baileysStatus === 'checking' && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-gray-500 bg-gray-100 px-3 py-1.5 rounded-xl">
                      <RefreshCw size={12} className="animate-spin" /> Revisando motor...
                    </span>
                  )}
                  {baileysStatus === 'connected' && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
                      <Wifi size={13} /> Motor WhatsApp conectado
                    </span>
                  )}
                  {baileysStatus === 'qr' && (
                    <a
                      href={`${BAILEYS_URL}/qr`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl hover:bg-amber-100"
                    >
                      <QrCode size={13} /> Escanea QR de Ivonne
                    </a>
                  )}
                  {baileysStatus === 'disconnected' && (
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-gray-600 bg-gray-100 border border-gray-200 px-3 py-1.5 rounded-xl">
                        <WifiOff size={13} /> Motor local apagado
                      </span>
                      <a
                        href="/api/admin/whatsapp-kit"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--color-waldorf-moss)] bg-[var(--color-waldorf-cream)] border border-[var(--color-waldorf-sage)]/30 px-2.5 py-1.5 rounded-xl hover:bg-[var(--color-waldorf-sage)]/15 transition-colors"
                      >
                        <Download size={12} /> Descargar instalador .zip
                      </a>
                      <a
                        href="/admin/manual#motor-whatsapp"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--color-waldorf-terracotta)] hover:underline px-1.5 py-1"
                      >
                        Ver guía paso a paso
                      </a>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={checkBaileys}
                    className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50"
                    title="Volver a comprobar motor local (localhost:3001)"
                  >
                    <RefreshCw size={13} />
                  </button>
                </div>
              </div>

              {/* Plantilla */}
              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-[var(--color-waldorf-moss)]">
                  Plantilla de mensaje
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(WHATSAPP_TEMPLATES) as WhatsAppTemplateId[]).map((id) => {
                    const tpl = WHATSAPP_TEMPLATES[id];
                    const active = templateId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleSelectTemplate(id)}
                        className={`text-left p-3 rounded-xl border transition-colors ${
                          active
                            ? 'bg-emerald-50/70 border-emerald-500 text-[var(--color-waldorf-moss)]'
                            : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'
                        }`}
                      >
                        <p className="text-xs font-bold">{tpl.label}</p>
                        <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">{tpl.description}</p>
                      </button>
                    );
                  })}
                </div>

                {templateId === 'auto_curso' ? (
                  <div className="bg-white border border-[var(--color-waldorf-sage)]/20 rounded-xl p-3 space-y-2 max-h-40 overflow-y-auto">
                    {(Object.keys(segmentCounts) as CampaignSegment[])
                      .filter((k) => segmentCounts[k] > 0)
                      .map((k) => (
                        <div key={k} className="border-b border-gray-100 last:border-0 pb-2 last:pb-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
                            {SEGMENT_LABELS[k]} ({segmentCounts[k]})
                          </p>
                          <p className="text-[11px] text-gray-700 whitespace-pre-line leading-relaxed">
                            {AUTO_SEGMENT_TEMPLATES[k].replace(/\{nombre\}/g, '[Nombre]')}
                          </p>
                        </div>
                      ))}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <textarea
                      value={customWaText}
                      onChange={(e) => setCustomWaText(e.target.value)}
                      rows={5}
                      className="w-full bg-white border border-[var(--color-waldorf-sage)]/30 rounded-xl p-3 text-xs text-gray-800 outline-none focus:border-emerald-600"
                    />
                    <p className="text-[11px] text-gray-500">
                      Variables disponibles: <code className="bg-gray-100 px-1 rounded">{'{nombre}'}</code>,{' '}
                      <code className="bg-gray-100 px-1 rounded">{'{nino}'}</code>,{' '}
                      <code className="bg-gray-100 px-1 rounded">{'{curso}'}</code>
                    </p>
                  </div>
                )}
              </div>

              {/* Acciones masivas */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleExportExcel}
                  disabled={waRecipients.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[var(--color-waldorf-mustard)] hover:bg-[#c68f43] text-[#1a2e25] disabled:opacity-50"
                >
                  <Download size={14} /> Descargar Excel WhatsApp (.xlsx)
                </button>

                {!autoSending ? (
                  <button
                    type="button"
                    onClick={handleAutoSend}
                    disabled={baileysStatus !== 'connected' || waRecipients.filter((r) => !sentPhones[r.phone]).length === 0}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white disabled:opacity-45 disabled:cursor-not-allowed"
                    title={
                      baileysStatus !== 'connected'
                        ? 'Requiere el servicio local whatsapp-service conectado en localhost:3001'
                        : 'Envío controlado con pausa anti-ban 25–45s'
                    }
                  >
                    <Send size={14} /> Enviar automático (
                    {waRecipients.filter((r) => !sentPhones[r.phone]).length})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      stopRef.current = true;
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white"
                  >
                    <Square size={12} /> Detener envío
                  </button>
                )}

                {autoProgress.total > 0 && (
                  <span className="text-xs font-semibold text-gray-700 bg-white border border-gray-200 px-3 py-1.5 rounded-xl">
                    {autoProgress.sent} enviados · {autoProgress.failed} fallidos ·{' '}
                    {autoProgress.current}
                    {autoProgress.waitSec > 0 ? ` (${autoProgress.waitSec}s)` : ''}
                  </span>
                )}
              </div>

              {/* Lista 1-a-1 para WhatsApp Web */}
              <div className="bg-white border border-[var(--color-waldorf-sage)]/20 rounded-2xl overflow-hidden">
                <div className="px-4 py-2.5 bg-[#FAF8F5] border-b border-gray-100 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--color-waldorf-moss)]">
                    Envío directo 1-a-1 en WhatsApp Web (funciona siempre, sin riesgo de bloqueo)
                  </span>
                  <span className="text-[11px] text-gray-500">
                    {Object.keys(openedPhones).length + Object.keys(sentPhones).length} gestionado(s)
                  </span>
                </div>
                <div className="max-h-60 overflow-y-auto divide-y divide-gray-100">
                  {waRecipients.length === 0 ? (
                    <p className="p-6 text-center text-xs text-gray-500">
                      Ninguna fila seleccionada tiene teléfono válido.
                    </p>
                  ) : (
                    waRecipients.map((item) => {
                      const msg = getMessageForLead(item.lead);
                      const isSent = Boolean(sentPhones[item.phone]);
                      const isOpened = Boolean(openedPhones[item.phone]);
                      return (
                        <div
                          key={item.phone}
                          className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-[#FAF8F5]"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-gray-800 truncate">
                              {item.lead.nombre_apoderado || 'Sin nombre'}{' '}
                              <span className="font-normal text-gray-400">
                                · {SEGMENT_LABELS[item.segment]}
                              </span>
                            </p>
                            <p className="text-[11px] text-gray-500 font-mono">{item.displayPhone}</p>
                          </div>
                          <a
                            href={buildWaUrl(item.phone, msg)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() =>
                              setOpenedPhones((prev) => ({ ...prev, [item.phone]: true }))
                            }
                            className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                              isSent
                                ? 'bg-emerald-100 text-emerald-800'
                                : isOpened
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            }`}
                          >
                            {isSent ? (
                              <>
                                <Check size={12} /> Enviado
                              </>
                            ) : isOpened ? (
                              <>
                                <Check size={12} /> Abierto
                              </>
                            ) : (
                              <>
                                <ExternalLink size={12} /> Abrir WA
                              </>
                            )}
                          </a>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'email' && (
            <div className="space-y-4">
              <div className="bg-white border border-[var(--color-waldorf-sage)]/20 rounded-2xl p-4 text-xs text-gray-700">
                <p className="font-bold text-[var(--color-waldorf-moss)]">
                  {validEmails.length} correo(s) válido(s) único(s)
                  {emailMissingCount > 0 && (
                    <span className="font-normal text-amber-700 ml-2">
                      · {emailMissingCount} sin correo válido
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-gray-500 mt-1">
                  Se envía en copia oculta (BCC) usando el mismo SMTP y diseño editorial de Trekan que Directorio / Campañas.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {EMAIL_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setEmailPreset(preset.id);
                      if (preset.subject) setEmailSubject(preset.subject);
                      if (preset.body) setEmailBody(preset.body);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                      emailPreset === preset.id
                        ? 'bg-[var(--color-waldorf-moss)] text-white border-transparent'
                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--color-waldorf-moss)] mb-1">
                  Asunto
                </label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder={`Ej: Seguimiento Admisión ${yr} · Colegio Waldorf Trekan`}
                  className="w-full bg-white border border-[var(--color-waldorf-sage)]/30 rounded-xl px-3 py-2 text-xs text-gray-800 outline-none focus:border-[var(--color-waldorf-mustard)]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--color-waldorf-moss)] mb-1">
                  Mensaje
                </label>
                <textarea
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  rows={8}
                  placeholder="Escribe el mensaje. Se envolverá automáticamente con la cabecera y firma editorial de Trekan."
                  className="w-full bg-white border border-[var(--color-waldorf-sage)]/30 rounded-xl p-3 text-xs text-gray-800 outline-none focus:border-[var(--color-waldorf-mustard)] leading-relaxed"
                />
              </div>

              {emailResult && (
                <div
                  className={`flex items-center gap-2 p-3 rounded-xl text-xs font-semibold border ${
                    emailResult.ok
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}
                >
                  {emailResult.ok ? <Check size={14} /> : <AlertCircle size={14} />}
                  {emailResult.text}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSendEmails}
                  disabled={emailSending || validEmails.length === 0}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[var(--color-waldorf-moss)] hover:bg-[#1f372e] text-white disabled:opacity-50"
                >
                  {emailSending ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" /> Enviando...
                    </>
                  ) : (
                    <>
                      <Send size={14} /> Enviar correo a {validEmails.length} familia(s)
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
