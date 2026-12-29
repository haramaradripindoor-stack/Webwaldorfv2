'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CheckCircle,
  RefreshCw,
  QrCode,
  Wifi,
  WifiOff,
  Download,
  BookOpen,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';

export default function WhatsAppConfigPage() {
  const [status, setStatus] = useState<'loading' | 'connected' | 'qr' | 'disconnected'>('loading');
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [legacyLocalService, setLegacyLocalService] = useState(false);

  const BAILEYS_URL = 'http://localhost:3001';

  const checkStatus = async () => {
    setError(null);
    setLegacyLocalService(false);
    try {
      const res = await fetch(`${BAILEYS_URL}/api/status-qr`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) {
        const data = await res.json();
        setStatus(data.status === 'connected' ? 'connected' : data.qrDataUrl ? 'qr' : 'disconnected');
        setQrUrl(data.qrDataUrl || null);
        return;
      }

      // Fallback local sin exponer el QR a servicios externos
      const fallbackRes = await fetch(`${BAILEYS_URL}/api/status`, { signal: AbortSignal.timeout(3000) });
      const fallbackData = await fallbackRes.json();
      setStatus(
        fallbackData.status === 'connected'
          ? 'connected'
          : fallbackData.qr
            ? 'qr'
            : 'disconnected'
      );
      setQrUrl(null);
      if (fallbackData.qr) {
        setLegacyLocalService(true);
      }
    } catch {
      setStatus('disconnected');
      setQrUrl(null);
      setError('No se detecta el motor local activo en este equipo (localhost:3001).');
    }
  };

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="p-8 max-w-4xl mx-auto min-h-[80vh] space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-black text-[var(--color-waldorf-moss)] mb-1 tracking-tight">
            Motor WhatsApp
          </h1>
          <p className="text-[var(--color-waldorf-text-light)] text-sm">
            Conexión local vía Baileys con vinculación QR 100% privada en tu equipo.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/api/admin/whatsapp-kit"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-waldorf-moss)] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-opacity hover:opacity-90"
          >
            <Download className="w-4 h-4" />
            Descargar Kit Instalador (.zip)
          </a>
          <Link
            href="/admin/manual#motor-whatsapp"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-white px-4 py-2.5 text-xs font-bold text-[var(--color-waldorf-moss)] transition-colors hover:bg-[var(--color-waldorf-cream)]"
          >
            <BookOpen className="w-4 h-4" />
            Ver Manual de Instalación
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-[var(--color-waldorf-sage)]/20 p-8">
        {/* Estado: Cargando */}
        {status === 'loading' && (
          <div className="flex flex-col items-center p-12">
            <RefreshCw className="w-10 h-10 text-gray-400 animate-spin mb-4" />
            <p className="text-gray-500">Consultando estado del servicio local...</p>
          </div>
        )}

        {/* Estado: Conectado */}
        {status === 'connected' && (
          <div className="flex flex-col items-center p-10 text-center">
            <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mb-5 border border-emerald-100">
              <CheckCircle className="w-10 h-10 text-emerald-700" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-[var(--color-waldorf-moss)] mb-2">
              WhatsApp Conectado
            </h2>
            <p className="text-gray-600 text-sm max-w-md mb-6">
              El celular de Admisión está vinculado en este equipo. Ya puedes enviar mensajes
              controlados desde el botón <strong>Comunicar</strong> en Admisiones CRM.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 px-5 py-2.5 rounded-xl text-xs font-bold border border-emerald-100">
                <Wifi className="w-4 h-4" />
                Servicio activo en localhost:3001
              </div>
              <Link
                href="/admin/admisiones"
                className="inline-flex items-center gap-2 bg-[var(--color-waldorf-moss)] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-opacity hover:opacity-90"
              >
                Ir a Admisiones CRM
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

        {/* Estado: Esperando QR */}
        {status === 'qr' && (
          <div className="flex flex-col items-center p-8 text-center">
            <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mb-5 border border-amber-100">
              <QrCode className="w-8 h-8 text-amber-700" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-[var(--color-waldorf-moss)] mb-2">
              Escanea el Código QR
            </h2>
            <p className="text-gray-600 text-sm max-w-md mb-6">
              Abre WhatsApp en el celular del colegio → <strong>Dispositivos vinculados</strong> →{' '}
              <strong>Vincular un dispositivo</strong> → Escanea este código.
            </p>

            {qrUrl ? (
              <div className="bg-white p-4 rounded-2xl border-2 border-dashed border-amber-200 mb-6">
                <img src={qrUrl} alt="Código QR local de WhatsApp" className="w-[280px] h-[280px]" />
              </div>
            ) : legacyLocalService ? (
              <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-5 mb-6 max-w-lg text-sm space-y-2">
                <div className="flex items-center justify-center gap-2 font-bold">
                  <AlertTriangle className="w-4 h-4" />
                  Actualiza tu kit local para mostrar el QR de forma privada
                </div>
                <p className="text-xs leading-relaxed">
                  Tu servicio local respondió en versión anterior sin el endpoint privado{' '}
                  <code>/api/status-qr</code>. Por seguridad Zero-Leak no enviamos el QR a servidores
                  externos. Descarga el kit actualizado y abre el iniciador.
                </p>
                <a
                  href="/api/admin/whatsapp-kit"
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-waldorf-moss)] px-4 py-2 text-xs font-bold text-white"
                >
                  <Download className="w-3.5 h-3.5" />
                  Descargar Kit Actualizado (.zip)
                </a>
              </div>
            ) : null}

            <div className="flex items-center gap-3 bg-amber-50 text-amber-800 px-6 py-3 rounded-xl text-xs font-bold border border-amber-100">
              <RefreshCw className="w-4 h-4 animate-spin" />
              Esperando escaneo... (generado 100% en tu equipo, se actualiza cada 5s)
            </div>
          </div>
        )}

        {/* Estado: Desconectado */}
        {status === 'disconnected' && (
          <div className="flex flex-col items-center p-10 text-center">
            <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mb-5 border border-red-100">
              <WifiOff className="w-10 h-10 text-red-500" />
            </div>
            <h2 className="text-2xl font-serif font-bold text-[var(--color-waldorf-moss)] mb-2">
              Servicio Desconectado
            </h2>
            <p className="text-gray-600 text-sm max-w-md mb-4">
              {error || 'El motor de WhatsApp (Baileys) no está corriendo en este momento.'}
            </p>

            <div className="bg-[var(--color-waldorf-paper)] border border-[var(--color-waldorf-sage)]/25 rounded-xl p-5 mb-6 max-w-lg text-left text-xs text-[var(--color-waldorf-text)] space-y-2">
              <p className="font-bold text-[var(--color-waldorf-moss)]">
                Instalación simple sin usar comandos:
              </p>
              <ol className="list-decimal list-inside space-y-1">
                <li>Descarga el kit instalador (.zip) con el botón de abajo y descomprímelo.</li>
                <li>
                  Abre <code>Iniciar-WhatsApp-Trekan.command</code> (Mac) o{' '}
                  <code>Iniciar-WhatsApp-Trekan.bat</code> (Windows).
                </li>
                <li>Escanea el QR que se abrirá en tu navegador y vuelve aquí.</li>
              </ol>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <a
                href="/api/admin/whatsapp-kit"
                className="inline-flex items-center gap-2 bg-[var(--color-waldorf-moss)] text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-opacity hover:opacity-90"
              >
                <Download className="w-4 h-4" />
                Descargar Kit Instalador (.zip)
              </a>
              <Link
                href="/admin/manual#motor-whatsapp"
                className="inline-flex items-center gap-2 border border-[var(--color-waldorf-sage)]/30 bg-white text-[var(--color-waldorf-moss)] px-5 py-2.5 rounded-xl text-xs font-bold transition-colors hover:bg-[var(--color-waldorf-cream)]"
              >
                <BookOpen className="w-4 h-4" />
                Ver Manual de Instalación
              </Link>
              <button
                onClick={checkStatus}
                className="inline-flex items-center gap-2 border border-gray-200 bg-white text-gray-700 px-5 py-2.5 rounded-xl text-xs font-bold transition-colors hover:bg-gray-50"
              >
                <RefreshCw className="w-4 h-4" />
                Reintentar Conexión
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Info card */}
      <div className="bg-[var(--color-waldorf-paper)] border border-[var(--color-waldorf-sage)]/25 rounded-xl p-6">
        <h3 className="text-sm font-bold text-[var(--color-waldorf-moss)] mb-2">
          Cómo funciona en tu equipo
        </h3>
        <ul className="text-sm text-[var(--color-waldorf-text)] space-y-1.5">
          <li>• No necesitas escribir comandos: descarga el kit (.zip) y abre el iniciador de Mac o Windows.</li>
          <li>• Usa <strong>Google Chrome</strong> o <strong>Microsoft Edge</strong> (Safari puede bloquear conexiones hacia <code>localhost:3001</code>).</li>
          <li>• El QR se genera 100% de forma local en tu computador (Zero-Leak) y la sesión no sale de tu equipo.</li>
          <li>• Cero bots de respuesta automática: los mensajes de <strong>grupos y estados</strong> siempre son ignorados.</li>
        </ul>
      </div>
    </div>
  );
}
