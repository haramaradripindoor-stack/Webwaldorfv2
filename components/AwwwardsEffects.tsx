'use client';

import { usePathname } from 'next/navigation';
import React, { Component, ReactNode, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

const MagneticCursor = dynamic(() => import('@/components/MagneticCursor'), {
  ssr: false,
  loading: () => null,
});
const SmoothScroll = dynamic(() => import('@/components/SmoothScroll'), {
  ssr: false,
  loading: () => null,
});

class EffectsErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.warn('[AwwwardsEffects] Efecto visual omitido:', error.message);
  }

  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

export default function AwwwardsEffects({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const isAdmin = pathname?.startsWith('/admin') || pathname?.startsWith('/login');

  // Nunca desmontar ni envolver {children} tras hidratar o cargar chunks dinámicos
  return (
    <>
      {children}
      {isClient && !isAdmin && (
        <EffectsErrorBoundary>
          <MagneticCursor />
          <div className="awwwards-noise" />
          <SmoothScroll />
        </EffectsErrorBoundary>
      )}
    </>
  );
}
