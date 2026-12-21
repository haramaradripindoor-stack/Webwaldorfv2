'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { trackContactClick } from '@/lib/tracking';
import { captureAiReferrer, captureUtmParams, getAttributionParams } from '@/lib/aiReferrer';

function sendUxBeacon(payload: Record<string, unknown>) {
  if (typeof window === 'undefined') return;
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') return;
  if (window.location.pathname.startsWith('/admin') || window.location.pathname.startsWith('/login')) {
    return;
  }

  try {
    const body = JSON.stringify({
      ...payload,
      ...getAttributionParams(),
    });
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon('/api/analytics/ux', blob);
    } else {
      fetch('/api/analytics/ux', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => undefined);
    }
  } catch {
    // Silencioso para no afectar la experiencia del visitante
  }
}

/**
 * Listener global sin session-replay ni PII:
 * - Captura ai_referrer y UTM params en sesión
 * - Trackea clics en wa.me y elementos [data-track]
 * - Registra profundidad de scroll (25/50/75/100) y altura de viewport
 */
export default function TrackingListener() {
  const pathname = usePathname() || '/';

  useEffect(() => {
    captureAiReferrer();
    captureUtmParams();

    if (pathname.startsWith('/admin') || pathname.startsWith('/login')) return;

    const recordedMilestones = new Set<number>();
    sendUxBeacon({
      event_type: 'page_engagement',
      path: pathname,
      viewport_height: window.innerHeight,
    });

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const waLink = target?.closest?.('a[href*="wa.me"]') as HTMLAnchorElement | null;
      if (waLink) {
        trackContactClick('whatsapp', pathname);
        sendUxBeacon({
          event_type: 'cta_click',
          path: pathname,
          label: 'whatsapp_cta',
        });
        return;
      }

      const trackedEl = target?.closest?.('[data-track]') as HTMLElement | null;
      if (trackedEl) {
        const label = trackedEl.getAttribute('data-track') || trackedEl.textContent?.trim().slice(0, 60) || 'cta';
        sendUxBeacon({
          event_type: 'cta_click',
          path: pathname,
          label,
        });
      }
    };

    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      const pct = Math.round((window.scrollY / docHeight) * 100);
      for (const milestone of [25, 50, 75, 100]) {
        if (pct >= milestone && !recordedMilestones.has(milestone)) {
          recordedMilestones.add(milestone);
          sendUxBeacon({
            event_type: 'scroll_depth',
            path: pathname,
            scroll_depth: milestone,
            viewport_height: window.innerHeight,
          });
        }
      }
    };

    document.addEventListener('click', onClick, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('scroll', onScroll);
    };
  }, [pathname]);

  return null;
}
