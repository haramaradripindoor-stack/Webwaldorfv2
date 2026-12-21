import { getAiReferrerParams, getAttributionParams } from './aiReferrer';

export interface LeadTrackingPayload {
  content_name: string;
  content_category?: string;
  currency?: string;
  value?: number;
  cursos?: string;
  modo_hermanos?: boolean;
}

export interface TrackingMetadata {
  event_id: string;
  fbp?: string;
  fbc?: string;
  event_source_url?: string;
  ai_referrer?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
    dataLayer?: Record<string, unknown>[];
  }
}

export function generateEventId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ev_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function getCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=').slice(1).join('=')) : undefined;
}

export function getFbp(): string | undefined {
  return getCookie('_fbp');
}

export function getFbc(): string | undefined {
  const existing = getCookie('_fbc');
  if (existing) return existing;
  if (typeof window === 'undefined') return undefined;
  const fbclid = new URLSearchParams(window.location.search).get('fbclid');
  if (!fbclid) return undefined;
  return `fb.1.${Date.now()}.${fbclid}`;
}

/**
 * Fires synchronized Lead conversion across Meta Pixel (with eventID for CAPI dedup),
 * GTM dataLayer (GA4 standard `generate_lead` + legacy `generar_lead`), and gtag if loaded.
 */
export function trackLeadConversion(payload: LeadTrackingPayload): TrackingMetadata {
  const eventId = generateEventId();
  const fbp = getFbp();
  const fbc = getFbc();
  const eventSourceUrl = typeof window !== 'undefined' ? window.location.href : undefined;
  const aiParams = getAiReferrerParams();
  const attribution = getAttributionParams();

  try {
    if (typeof window !== 'undefined') {
      if (window.fbq) {
        window.fbq(
          'track',
          'Lead',
          {
            content_name: payload.content_name,
            content_category: payload.content_category || 'Admisión',
            currency: payload.currency || 'CLP',
            value: payload.value ?? 0,
          },
          { eventID: eventId }
        );
      }

      if (window.dataLayer) {
        window.dataLayer.push({
          event: 'generate_lead',
          event_id: eventId,
          content_name: payload.content_name,
          content_category: payload.content_category || 'Admisión',
          currency: payload.currency || 'CLP',
          value: payload.value ?? 0,
          ...aiParams,
        });
        window.dataLayer.push({
          event: 'generar_lead',
          event_id: eventId,
          cursos: payload.cursos || payload.content_name,
          modo_hermanos: Boolean(payload.modo_hermanos),
          ...aiParams,
        });
      }

      if (window.gtag) {
        window.gtag('event', 'generate_lead', {
          event_category: payload.content_category || 'admision',
          event_label: payload.content_name,
          currency: payload.currency || 'CLP',
          value: payload.value ?? 0,
          transport_type: 'beacon',
          ...aiParams,
        });
      }
    }
  } catch (err) {
    console.error('Error tracking lead conversion:', err);
  }

  return {
    event_id: eventId,
    fbp,
    fbc,
    event_source_url: eventSourceUrl,
    ...(attribution.ai_referrer ? { ai_referrer: attribution.ai_referrer } : {}),
    ...(attribution.utm_source ? { utm_source: attribution.utm_source } : {}),
    ...(attribution.utm_medium ? { utm_medium: attribution.utm_medium } : {}),
    ...(attribution.utm_campaign ? { utm_campaign: attribution.utm_campaign } : {}),
  };
}

/**
 * Fires Contact event on outbound WhatsApp / contact clicks.
 */
export function trackContactClick(channel: 'whatsapp' | 'email' | 'phone', context?: string): void {
  try {
    if (typeof window === 'undefined') return;
    if (window.fbq) {
      window.fbq('track', 'Contact', {
        content_category: channel,
        content_name: context || channel,
      });
    }
    const aiParams = getAiReferrerParams();
    if (window.dataLayer) {
      window.dataLayer.push({
        event: 'contact_click',
        contact_channel: channel,
        contact_context: context || '',
        ...aiParams,
      });
    }
    if (window.gtag) {
      window.gtag('event', 'contact', {
        method: channel,
        event_label: context || channel,
        ...aiParams,
      });
    }
  } catch (err) {
    console.error('Error tracking contact click:', err);
  }
}
