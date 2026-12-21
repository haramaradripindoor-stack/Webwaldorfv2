'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  XCircle,
  Link2,
  Copy,
  Check,
  Loader2,
  Sparkles,
  ShieldCheck,
  BarChart3,
  FileText,
  Bot,
  MousePointerClick,
} from 'lucide-react';

type EnvCheck = {
  id: string;
  label: string;
  category: 'Medición & Ads' | 'Infraestructura' | 'Mensajería & CRM';
  configured: boolean;
  note: string;
};

type FileCheck = {
  label: string;
  exists: boolean;
  bytes: number;
};

type HealthResponse = {
  generatedAt: string;
  envChecks: EnvCheck[];
  readinessFiles: FileCheck[];
  metrics: {
    totalLeads: number;
    totalNoticias: number;
    staleNoticias: number;
    originCounts: Record<string, number>;
    statusCounts: Record<string, number>;
    aiReferrerCounts: Record<string, number>;
    hasAiReferrerColumn: boolean;
  };
  botInsights?: {
    available: boolean;
    totalCrawls30d: number;
    botCounts: Record<string, number>;
    botPageCounts: Record<string, number>;
  };
  uxAnalytics?: {
    available: boolean;
    topPages: Record<string, number>;
    scrollMilestones: Record<string, number>;
    ctaClicks: Record<string, number>;
    viewportBuckets: Record<string, number>;
  };
  paidMediaConnected: boolean;
};

const BASE_DOMAIN = 'https://www.colegiowaldorftrekan.cl';

export default function AdminAnaliticaPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sessionAiRef, setSessionAiRef] = useState<string | null>(null);

  // UTM Builder (Mkt 3)
  const [utmPath, setUtmPath] = useState('/admision');
  const [utmSource, setUtmSource] = useState('meta_ads');
  const [utmMedium, setUtmMedium] = useState('paid_social');
  const [utmCampaign, setUtmCampaign] = useState('admision_2027_puerto_varas');
  const [utmContent, setUtmContent] = useState('');
  const [copiedUtm, setCopiedUtm] = useState(false);

  useEffect(() => {
    try {
      setSessionAiRef(window.sessionStorage.getItem('lidr_ai_referrer'));
    } catch {
      setSessionAiRef(null);
    }

    let active = true;
    fetch('/api/admin/health')
      .then(async (res) => {
        if (!res.ok) throw new Error(`Error ${res.status} leyendo estado Zero-Leak`);
        return (await res.json()) as HealthResponse;
      })
      .then((json) => {
        if (active) setHealth(json);
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const generatedUtmUrl = useMemo(() => {
    const cleanPath = utmPath.startsWith('/') ? utmPath : `/${utmPath}`;
    const url = new URL(`${BASE_DOMAIN}${cleanPath}`);
    if (utmSource.trim()) url.searchParams.set('utm_source', utmSource.trim());
    if (utmMedium.trim()) url.searchParams.set('utm_medium', utmMedium.trim());
    if (utmCampaign.trim()) url.searchParams.set('utm_campaign', utmCampaign.trim());
    if (utmContent.trim()) url.searchParams.set('utm_content', utmContent.trim());
    return url.toString();
  }, [utmPath, utmSource, utmMedium, utmCampaign, utmContent]);

  const copyUtm = async () => {
    try {
      await navigator.clipboard.writeText(generatedUtmUrl);
      setCopiedUtm(true);
      setTimeout(() => setCopiedUtm(false), 1800);
    } catch {
      // Sin portapapeles
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center gap-3 text-[var(--color-waldorf-moss)]">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="text-sm font-medium">Verificando semáforo Zero-Leak y embudo…</span>
      </div>
    );
  }

  if (error || !health) {
    return (
      <div className="rounded-2xl border border-[#A84126]/30 bg-[#FDFBF7] p-6 text-[#A84126]">
        <p className="font-semibold">Error cargando analítica</p>
        <p className="mt-1 text-sm">{error || 'Sin datos del servidor'}</p>
      </div>
    );
  }

  const configuredCount = health.envChecks.filter((e) => e.configured).length;
  const originEntries = Object.entries(health.metrics.originCounts).sort((a, b) => b[1] - a[1]);
  const statusEntries = Object.entries(health.metrics.statusCounts).sort((a, b) => b[1] - a[1]);
  const aiEntries = Object.entries(health.metrics.aiReferrerCounts).sort((a, b) => b[1] - a[1]);
  const botEntries = Object.entries(health.botInsights?.botCounts || {}).sort((a, b) => b[1] - a[1]);
  const botPageEntries = Object.entries(health.botInsights?.botPageCounts || {}).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const topPageEntries = Object.entries(health.uxAnalytics?.topPages || {}).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const ctaEntries = Object.entries(health.uxAnalytics?.ctaClicks || {}).sort((a, b) => b[1] - a[1]).slice(0, 6);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-waldorf-sage)]">
          LIDR Core 5 + Mkt 3 / Mkt 4 · Growth 360°
        </p>
        <h2 className="font-serif text-3xl font-bold text-[var(--color-waldorf-moss)]">
          Analítica, Atribución IA &amp; Semáforo Zero-Leak
        </h2>
        <p className="mt-1 text-sm text-[var(--color-waldorf-text-light)]">
          Actualizado: {new Date(health.generatedAt).toLocaleString('es-CL')} · Solo indicadores booleanos en servidor (ningún secreto expuesto).
        </p>
      </div>

      {/* KPIs de Resumen */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-[var(--color-waldorf-paper)] p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-waldorf-text-light)]">
            Leads Admisión
          </p>
          <p className="mt-2 font-serif text-3xl font-bold text-[var(--color-waldorf-moss)]">
            {health.metrics.totalLeads}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-[var(--color-waldorf-paper)] p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-waldorf-text-light)]">
            Noticias Publicadas
          </p>
          <p className="mt-2 font-serif text-3xl font-bold text-[var(--color-waldorf-moss)]">
            {health.metrics.totalNoticias}
          </p>
          <p className="mt-1 text-xs text-[#A84126]">
            {health.metrics.staleNoticias} sin revisar &gt;90 días
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-[var(--color-waldorf-paper)] p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-waldorf-text-light)]">
            Semáforo Env
          </p>
          <p className="mt-2 font-serif text-3xl font-bold text-[var(--color-waldorf-moss)]">
            {configuredCount}/{health.envChecks.length}
          </p>
          <p className="mt-1 text-xs text-[var(--color-waldorf-sage)]">Variables configuradas</p>
        </div>
        <div className="rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-[var(--color-waldorf-paper)] p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-waldorf-text-light)]">
            AI Referrer Sesión
          </p>
          <p className="mt-2 truncate font-serif text-xl font-bold text-[var(--color-waldorf-moss)]">
            {sessionAiRef || 'Directo / No IA'}
          </p>
          <p className="mt-1 text-xs text-[var(--color-waldorf-text-light)]">
            Clave `lidr_ai_referrer`
          </p>
        </div>
      </div>

      {/* Semáforo Zero-Leak */}
      <section className="rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[var(--color-waldorf-moss)]" />
          <h3 className="font-serif text-xl font-bold text-[var(--color-waldorf-moss)]">
            Semáforo Zero-Leak de Medición, Infraestructura &amp; Mensajería
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {health.envChecks.map((check) => (
            <div
              key={check.id}
              className="flex items-start gap-3 rounded-xl border border-[var(--color-waldorf-sage)]/20 bg-[var(--color-waldorf-cream)] p-3.5"
            >
              {check.configured ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-waldorf-sage)]" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#A84126]" />
              )}
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--color-waldorf-moss)]">{check.label}</p>
                <p className="text-[11px] font-medium text-[var(--color-waldorf-text-light)]">
                  {check.category} · {check.configured ? 'Configurado' : 'Pendiente'}
                </p>
                <p className="mt-0.5 text-[11px] text-gray-500">{check.note}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Atribución AI Referrer + Orígenes + Estados */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#946820]" />
            <h3 className="font-serif text-lg font-bold text-[var(--color-waldorf-moss)]">
              Tráfico IA (`ai_referrer`)
            </h3>
          </div>
          {!health.metrics.hasAiReferrerColumn ? (
            <div className="rounded-xl border border-[#946820]/30 bg-[var(--color-waldorf-cream)] p-4 text-xs text-[var(--color-waldorf-text)]">
              <p className="font-bold text-[#946820]">Columna pendiente en Supabase</p>
              <p className="mt-1">
                Aplica `supabase/migrations/20261219_lidr_admin_standard_v1.sql` para persistir `ai_referrer` y `utm_*` en `leads_admision`.
              </p>
            </div>
          ) : aiEntries.length === 0 ? (
            <p className="text-sm text-[var(--color-waldorf-text-light)]">
              Aún no hay leads atribuidos a motores de IA (ChatGPT, Perplexity, Claude, Gemini).
            </p>
          ) : (
            <ul className="space-y-2">
              {aiEntries.map(([host, count]) => (
                <li key={host} className="flex items-center justify-between text-sm">
                  <span className="font-medium text-[var(--color-waldorf-moss)]">{host}</span>
                  <span className="rounded-full bg-[var(--color-waldorf-cream)] px-2.5 py-0.5 text-xs font-bold text-[var(--color-waldorf-moss)]">
                    {count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5 text-[var(--color-waldorf-sage)]" />
            <h3 className="font-serif text-lg font-bold text-[var(--color-waldorf-moss)]">
              Orígenes de Leads
            </h3>
          </div>
          {originEntries.length === 0 ? (
            <p className="text-sm text-[var(--color-waldorf-text-light)]">Sin leads registrados aún.</p>
          ) : (
            <ul className="space-y-2">
              {originEntries.map(([origin, count]) => (
                <li key={origin} className="flex items-center justify-between text-sm">
                  <span className="truncate pr-2 text-[var(--color-waldorf-text)]">{origin}</span>
                  <span className="rounded-full bg-[var(--color-waldorf-cream)] px-2.5 py-0.5 text-xs font-bold text-[var(--color-waldorf-moss)]">
                    {count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[#A84126]" />
            <h3 className="font-serif text-lg font-bold text-[var(--color-waldorf-moss)]">
              Embudo de Admisión
            </h3>
          </div>
          {statusEntries.length === 0 ? (
            <p className="text-sm text-[var(--color-waldorf-text-light)]">Sin datos de embudo aún.</p>
          ) : (
            <ul className="space-y-2">
              {statusEntries.map(([status, count]) => (
                <li key={status} className="flex items-center justify-between text-sm">
                  <span className="capitalize text-[var(--color-waldorf-text)]">
                    {status.replace(/_/g, ' ')}
                  </span>
                  <span className="rounded-full bg-[var(--color-waldorf-cream)] px-2.5 py-0.5 text-xs font-bold text-[var(--color-waldorf-moss)]">
                    {count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Constructor UTM (Mkt 3) */}
      <section className="rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Link2 className="h-5 w-5 text-[var(--color-waldorf-moss)]" />
          <h3 className="font-serif text-xl font-bold text-[var(--color-waldorf-moss)]">
            Constructor de URLs UTM (Mkt 3)
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
          <label className="text-xs font-semibold text-[var(--color-waldorf-text-light)]">
            Ruta destino
            <input
              type="text"
              value={utmPath}
              onChange={(e) => setUtmPath(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-[var(--color-waldorf-cream)] px-3 py-2 text-sm text-[var(--color-waldorf-text)] outline-none focus:border-[var(--color-waldorf-moss)]"
            />
          </label>
          <label className="text-xs font-semibold text-[var(--color-waldorf-text-light)]">
            utm_source
            <input
              type="text"
              value={utmSource}
              onChange={(e) => setUtmSource(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-[var(--color-waldorf-cream)] px-3 py-2 text-sm text-[var(--color-waldorf-text)] outline-none focus:border-[var(--color-waldorf-moss)]"
            />
          </label>
          <label className="text-xs font-semibold text-[var(--color-waldorf-text-light)]">
            utm_medium
            <input
              type="text"
              value={utmMedium}
              onChange={(e) => setUtmMedium(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-[var(--color-waldorf-cream)] px-3 py-2 text-sm text-[var(--color-waldorf-text)] outline-none focus:border-[var(--color-waldorf-moss)]"
            />
          </label>
          <label className="text-xs font-semibold text-[var(--color-waldorf-text-light)]">
            utm_campaign
            <input
              type="text"
              value={utmCampaign}
              onChange={(e) => setUtmCampaign(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-[var(--color-waldorf-cream)] px-3 py-2 text-sm text-[var(--color-waldorf-text)] outline-none focus:border-[var(--color-waldorf-moss)]"
            />
          </label>
          <label className="text-xs font-semibold text-[var(--color-waldorf-text-light)]">
            utm_content (opcional)
            <input
              type="text"
              value={utmContent}
              onChange={(e) => setUtmContent(e.target.value)}
              placeholder="reel_invierno"
              className="mt-1 w-full rounded-xl border border-[var(--color-waldorf-sage)]/30 bg-[var(--color-waldorf-cream)] px-3 py-2 text-sm text-[var(--color-waldorf-text)] outline-none focus:border-[var(--color-waldorf-moss)]"
            />
          </label>
        </div>
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-[var(--color-waldorf-sage)]/25 bg-[var(--color-waldorf-paper)] p-3 sm:flex-row sm:items-center sm:justify-between">
          <code className="break-all text-xs text-[var(--color-waldorf-moss)]">
            {generatedUtmUrl}
          </code>
          <button
            type="button"
            onClick={copyUtm}
            className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--color-waldorf-moss)] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
          >
            {copiedUtm ? (
              <>
                <Check className="h-3.5 w-3.5" /> Copiado
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Copiar URL
              </>
            )}
          </button>
        </div>
      </section>

      {/* LLM Bot Insights + UX Analytics sin Session Replay */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-[var(--color-waldorf-moss)]" />
              <h3 className="font-serif text-lg font-bold text-[var(--color-waldorf-moss)]">
                LLM Bot Insights (últimos 30 días)
              </h3>
            </div>
            {health.botInsights?.available && (
              <span className="rounded-full bg-[var(--color-waldorf-cream)] px-2.5 py-0.5 text-xs font-bold text-[var(--color-waldorf-moss)]">
                {health.botInsights.totalCrawls30d} crawls
              </span>
            )}
          </div>
          {!health.botInsights?.available ? (
            <div className="rounded-xl border border-[#946820]/30 bg-[var(--color-waldorf-cream)] p-4 text-xs text-[var(--color-waldorf-text)]">
              <p className="font-bold text-[#946820]">Tabla `ai_bot_crawls` pendiente</p>
              <p className="mt-1">
                Aplica `supabase/migrations/20261221_lidr_admin_standard_v2.sql` para registrar crawls de GPTBot, PerplexityBot, ClaudeBot y Google-Extended desde middleware.
              </p>
            </div>
          ) : botEntries.length === 0 ? (
            <p className="text-sm text-[var(--color-waldorf-text-light)]">
              Middleware activo. Aún no se han registrado rastreos de bots IA en los últimos 30 días.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--color-waldorf-sage)]">
                  Bots detectados
                </p>
                <ul className="space-y-1.5 text-sm">
                  {botEntries.map(([bot, count]) => (
                    <li key={bot} className="flex items-center justify-between">
                      <span className="font-medium text-[var(--color-waldorf-moss)]">{bot}</span>
                      <span className="rounded-full bg-[var(--color-waldorf-cream)] px-2 py-0.5 text-xs font-bold">
                        {count}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--color-waldorf-sage)]">
                  Páginas más rastreadas
                </p>
                <ul className="space-y-1.5 text-xs">
                  {botPageEntries.map(([p, count]) => (
                    <li key={p} className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-[var(--color-waldorf-text)]">{p}</span>
                      <span className="rounded-full bg-[var(--color-waldorf-cream)] px-2 py-0.5 font-bold">
                        {count}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <MousePointerClick className="h-5 w-5 text-[var(--color-waldorf-terracotta)]" />
            <h3 className="font-serif text-lg font-bold text-[var(--color-waldorf-moss)]">
              UX Analytics Ligero (sin Session Replay)
            </h3>
          </div>
          {!health.uxAnalytics?.available ? (
            <div className="rounded-xl border border-[#946820]/30 bg-[var(--color-waldorf-cream)] p-4 text-xs text-[var(--color-waldorf-text)]">
              <p className="font-bold text-[#946820]">Tabla `analytics_events` pendiente</p>
              <p className="mt-1">
                Aplica `supabase/migrations/20261221_lidr_admin_standard_v2.sql` para recibir beacons de Scroll Depth (25/50/75/100), Viewport Height y metas `[data-track]`.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-2 text-center">
                {(['25', '50', '75', '100'] as const).map((pct) => (
                  <div key={pct} className="rounded-xl bg-[var(--color-waldorf-cream)] p-2.5">
                    <p className="text-[11px] font-bold text-[var(--color-waldorf-sage)]">Scroll {pct}%</p>
                    <p className="mt-1 font-serif text-lg font-bold text-[var(--color-waldorf-moss)]">
                      {health.uxAnalytics?.scrollMilestones?.[pct] ?? 0}
                    </p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[var(--color-waldorf-sage)]">
                    Top Páginas &amp; Metas
                  </p>
                  {topPageEntries.length === 0 && ctaEntries.length === 0 ? (
                    <p className="text-xs text-[var(--color-waldorf-text-light)]">Sin eventos UX registrados aún.</p>
                  ) : (
                    <ul className="space-y-1 text-xs">
                      {topPageEntries.map(([p, c]) => (
                        <li key={p} className="flex justify-between gap-2">
                          <span className="truncate font-mono">{p}</span>
                          <span className="font-bold">{c}</span>
                        </li>
                      ))}
                      {ctaEntries.map(([lbl, c]) => (
                        <li key={lbl} className="flex justify-between gap-2 text-[var(--color-waldorf-terracotta)]">
                          <span className="truncate font-semibold">CTA: {lbl}</span>
                          <span className="font-bold">{c}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[var(--color-waldorf-sage)]">
                    Altura de Viewport (Above-the-Fold)
                  </p>
                  <ul className="space-y-1 text-xs">
                    {Object.entries(health.uxAnalytics?.viewportBuckets || {}).map(([bucket, count]) => (
                      <li key={bucket} className="flex justify-between">
                        <span>{bucket}</span>
                        <span className="font-bold">{count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Archivos AEO + Mkt 4 Paid Media Read-Only */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[var(--color-waldorf-sage)]/20 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <FileText className="h-5 w-5 text-[var(--color-waldorf-moss)]" />
            <h3 className="font-serif text-lg font-bold text-[var(--color-waldorf-moss)]">
              Preparación AEO / Agent Readiness
            </h3>
          </div>
          <ul className="space-y-2">
            {health.readinessFiles.map((f) => (
              <li
                key={f.label}
                className="flex items-center justify-between rounded-xl bg-[var(--color-waldorf-cream)] px-3.5 py-2.5 text-sm"
              >
                <span className="font-mono text-xs text-[var(--color-waldorf-moss)]">{f.label}</span>
                {f.exists ? (
                  <span className="rounded-full bg-[var(--color-waldorf-sage)]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--color-waldorf-moss)]">
                    OK · {(f.bytes / 1024).toFixed(1)} KB
                  </span>
                ) : (
                  <span className="rounded-full bg-[#A84126]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#A84126]">
                    Pendiente
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-[#946820]/30 bg-[var(--color-waldorf-paper)] p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-widest text-[#946820]">
            Mkt 4 · Paid Media Read-Only (Fase 2)
          </p>
          <h3 className="mt-1 font-serif text-lg font-bold text-[var(--color-waldorf-moss)]">
            {health.paidMediaConnected
              ? 'Credenciales de lectura detectadas'
              : 'Vista ejecutiva de pauta (Fase 2 opcional)'}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--color-waldorf-text-light)]">
            {health.paidMediaConnected
              ? 'El proyecto ya posee variables de GA4 / Ads configuradas en servidor. Por seguridad, la gestión de pujas se mantiene fuera de /admin; usa el reporte de solo lectura CLI o MCP trekan-paid-media.'
              : 'Conecta GA4_PROPERTY_ID junto a GOOGLE_ADS_CUSTOMER_ID o META_ACCESS_TOKEN en servidor para habilitar métricas read-only de CPL, CTR y gasto.'}
          </p>
          <code className="mt-4 block rounded-xl bg-[#1A3526] px-3.5 py-2.5 text-xs text-[#F4EEDF]">
            npm run report:paid-media
          </code>
        </section>
      </div>
    </div>
  );
}
