'use client';

import { useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { Check, Loader2, ArrowUpRight } from 'lucide-react';

export interface HapticActionButtonProps {
  label: string;
  doneLabel?: string;
  variant?: 'state-morph' | 'halo-sweep' | 'magnetic-pill';
  onAction?: () => Promise<void> | void;
  className?: string;
  style?: CSSProperties;
}

/**
 * Interactive CTA button distilled from Jitter's Buttons (29 templates)
 * and Shining Halo Sweep shader patterns. GPU-only hover/press/morph transitions.
 */
export function HapticActionButton({
  label,
  doneLabel = 'Done',
  variant = 'state-morph',
  onAction,
  className,
  style,
}: HapticActionButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState<'idle' | 'loading' | 'done'>('idle');
  const [offset, setOffset] = useState({ x: 0, y: 0, angle: 0 });

  const handleMove = (e: MouseEvent<HTMLButtonElement>) => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const maxPull = variant === 'magnetic-pill' ? 10 : 4;
    setOffset({
      x: Math.max(-maxPull, Math.min(maxPull, dx * 0.18)),
      y: Math.max(-maxPull, Math.min(maxPull, dy * 0.18)),
      angle: Math.atan2(dy, dx) * (180 / Math.PI),
    });
  };

  const handleLeave = () => setOffset({ x: 0, y: 0, angle: 0 });

  const handleClick = async () => {
    if (phase === 'loading') return;
    if (variant === 'state-morph') {
      setPhase('loading');
      try {
        await onAction?.();
        await new Promise((r) => setTimeout(r, 650));
        setPhase('done');
        setTimeout(() => setPhase('idle'), 1600);
      } catch {
        setPhase('idle');
      }
      return;
    }
    await onAction?.();
  };

  const isDone = variant === 'state-morph' && phase === 'done';
  const isLoading = variant === 'state-morph' && phase === 'loading';

  return (
    <button
      ref={btnRef}
      type="button"
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onClick={handleClick}
      className={className}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        padding: '12px 22px',
        borderRadius: 999,
        border: '1px solid rgba(255,255,255,0.16)',
        background: isDone ? '#C8FF3D' : '#141720',
        color: isDone ? '#0B0C0E' : '#F4F1EA',
        fontWeight: 600,
        fontSize: 14,
        letterSpacing: '-0.01em',
        cursor: 'pointer',
        overflow: 'hidden',
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${isLoading ? 0.97 : 1})`,
        transition: 'transform 220ms cubic-bezier(0.34, 1.4, 0.64, 1), background-color 260ms ease, color 220ms ease',
        ...style,
      }}
    >
      {variant === 'halo-sweep' && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: -2,
            background: `conic-gradient(from ${offset.angle + 90}deg at 50% 50%, transparent 0deg, rgba(200,255,61,0.55) 45deg, transparent 110deg)`,
            opacity: offset.x !== 0 || offset.y !== 0 ? 1 : 0.25,
            transition: 'opacity 250ms ease',
            pointerEvents: 'none',
          }}
        />
      )}
      {variant === 'halo-sweep' && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 1.5,
            borderRadius: 999,
            background: '#141720',
            pointerEvents: 'none',
          }}
        />
      )}

      <span style={{ position: 'relative', zIndex: 1, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        {isLoading && (
          <>
            <style>{`@keyframes hxSpin{to{transform:rotate(360deg)}}`}</style>
            <Loader2 size={15} style={{ animation: 'hxSpin 0.9s linear infinite' }} />
          </>
        )}
        {isDone && <Check size={15} />}
        <span>{isDone ? doneLabel : isLoading ? 'Processing…' : label}</span>
        {!isLoading && !isDone && <ArrowUpRight size={15} />}
      </span>
    </button>
  );
}

export default HapticActionButton;
