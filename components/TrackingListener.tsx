'use client';

import { useEffect } from 'react';
import { trackContactClick } from '@/lib/tracking';

/**
 * Global delegated click listener for outbound WhatsApp links (wa.me),
 * avoiding repetitive per-component tracking wiring.
 */
export default function TrackingListener() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const link = target?.closest?.('a[href*="wa.me"]') as HTMLAnchorElement | null;
      if (!link) return;
      trackContactClick('whatsapp', window.location.pathname);
    };

    document.addEventListener('click', onClick, { passive: true });
    return () => document.removeEventListener('click', onClick);
  }, []);

  return null;
}
