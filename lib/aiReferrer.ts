/**
 * Atribución de tráfico desde motores y agentes de IA (AEO Referrers).
 * Zero-dep, SSR-safe. Persiste el referrer en sessionStorage durante la visita
 * para enriquecer eventos clave (generate_lead, contact) en GA4/dataLayer sin enviar PII.
 */

const AI_REFERRER_HOSTS = [
  'chatgpt.com',
  'chat.openai.com',
  'perplexity.ai',
  'claude.ai',
  'gemini.google.com',
  'copilot.microsoft.com',
  'you.com',
  'phind.com',
  'meta.ai',
] as const;

const STORAGE_KEY = 'lidr_ai_referrer';
const SENT_KEY = 'lidr_ai_referrer_sent';
const UTM_STORAGE_KEY = 'lidr_utm_params';

export type UtmParams = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
};

export function captureUtmParams(): UtmParams {
  if (typeof window === 'undefined') return {};
  try {
    const params = new URLSearchParams(window.location.search);
    const fresh: UtmParams = {};
    const src = params.get('utm_source')?.trim();
    const med = params.get('utm_medium')?.trim();
    const camp = params.get('utm_campaign')?.trim();
    if (src) fresh.utm_source = src.slice(0, 120);
    if (med) fresh.utm_medium = med.slice(0, 120);
    if (camp) fresh.utm_campaign = camp.slice(0, 120);

    if (Object.keys(fresh).length > 0) {
      window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }

    const cached = window.sessionStorage.getItem(UTM_STORAGE_KEY);
    return cached ? (JSON.parse(cached) as UtmParams) : {};
  } catch {
    return {};
  }
}

export function getAttributionParams(): UtmParams & { ai_referrer?: string } {
  const ai = captureAiReferrer();
  const utms = captureUtmParams();
  return {
    ...(ai ? { ai_referrer: ai } : {}),
    ...utms,
  };
}

export function detectAiReferrer(referrer?: string): string | null {
  if (!referrer) return null;
  try {
    const host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, '');
    const matched = AI_REFERRER_HOSTS.find(
      (domain) => host === domain || host.endsWith(`.${domain}`)
    );
    return matched ?? null;
  } catch {
    return null;
  }
}

export function captureAiReferrer(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const detected = detectAiReferrer(document.referrer);
    if (detected) {
      window.sessionStorage.setItem(STORAGE_KEY, detected);
      return detected;
    }
    return window.sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getAiReferrerParams(): { ai_referrer?: string; is_ai_referrer?: boolean } {
  const host = captureAiReferrer();
  if (!host) return {};
  return {
    ai_referrer: host,
    is_ai_referrer: true,
  };
}

export function reportAiReferrerLanding(): string | null {
  if (typeof window === 'undefined') return null;
  const host = captureAiReferrer();
  if (!host) return null;

  try {
    if (window.sessionStorage.getItem(SENT_KEY) === host) {
      return host;
    }
    const payload = {
      ai_referrer: host,
      is_ai_referrer: true,
      landing_path: window.location.pathname,
    };
    const w = window as unknown as {
      gtag?: (...args: unknown[]) => void;
      dataLayer?: unknown[];
    };
    if (typeof w.gtag === 'function') {
      w.gtag('event', 'ai_referrer_landing', payload);
      window.sessionStorage.setItem(SENT_KEY, host);
    } else if (Array.isArray(w.dataLayer)) {
      w.dataLayer.push({
        event: 'ai_referrer_landing',
        ...payload,
      });
      window.sessionStorage.setItem(SENT_KEY, host);
    }
  } catch {
    // Silencioso si storage o analytics no están disponibles
  }

  return host;
}
