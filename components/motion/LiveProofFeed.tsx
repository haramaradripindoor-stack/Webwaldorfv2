'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import gsap from 'gsap';
import { Bell, CheckCheck, ShieldCheck } from 'lucide-react';

export interface FeedNotificationItem {
  id: string;
  sender: string;
  message: string;
  time: string;
  tag?: string;
}

export interface LiveProofFeedProps {
  variant?: 'ios-push' | 'whatsapp-thread' | 'vault-payment';
  items: FeedNotificationItem[];
  accentColor?: string;
  replayKey?: string | number;
  className?: string;
  style?: CSSProperties;
}

/**
 * Animated OS/Messaging proof stack distilled from Jitter Devices templates
 * (Push Notification [iOS], WhatsApp Messages, The Vault: Contactless Payment).
 */
export function LiveProofFeed({
  variant = 'ios-push',
  items,
  accentColor = '#C8FF3D',
  replayKey,
  className,
  style,
}: LiveProofFeedProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const nodes = gsap.utils.toArray<HTMLElement>('[data-feed-item]');
      if (!nodes.length) return;
      gsap.fromTo(
        nodes,
        { y: 22, scale: 0.94, opacity: 0 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.55,
          stagger: 0.24,
          ease: 'back.out(1.4)',
        },
      );
    }, root);

    return () => ctx.revert();
  }, [variant, items.length, replayKey]);

  if (variant === 'vault-payment') {
    const first = items[0] ?? { id: 'p', sender: 'Payment Approved', message: 'Instant checkout confirmed', time: 'now', tag: '$149,000 CLP' };
    return (
      <div
        ref={rootRef}
        className={className}
        style={{
          display: 'grid',
          gap: 12,
          padding: 20,
          borderRadius: 22,
          background: 'linear-gradient(155deg, #171B24 0%, #0E1016 100%)',
          border: '1px solid rgba(255,255,255,0.1)',
          maxWidth: 360,
          width: '100%',
          ...style,
        }}
      >
        <div
          data-feed-item
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              background: `${accentColor}20`,
              color: accentColor,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ShieldCheck size={18} />
          </span>
          <span style={{ fontSize: 12, fontFamily: 'monospace', color: 'rgba(244,241,234,0.6)' }}>
            {first.time}
          </span>
        </div>
        <div data-feed-item>
          <div style={{ fontSize: 13, color: 'rgba(244,241,234,0.65)' }}>{first.sender}</div>
          <div style={{ fontSize: 26, fontWeight: 700, color: '#F4F1EA', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
            {first.tag ?? '$149,000'}
          </div>
          <div style={{ fontSize: 13, color: accentColor, marginTop: 4 }}>{first.message}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className={className}
      style={{
        display: 'grid',
        gap: 10,
        width: '100%',
        maxWidth: 380,
        ...style,
      }}
    >
      {items.slice(0, 4).map((item, idx) => {
        const isOutgoing = variant === 'whatsapp-thread' && idx % 2 === 1;
        return (
          <div
            key={item.id}
            data-feed-item
            style={{
              justifySelf: variant === 'whatsapp-thread' ? (isOutgoing ? 'end' : 'start') : 'stretch',
              maxWidth: variant === 'whatsapp-thread' ? '86%' : '100%',
              padding: '12px 14px',
              borderRadius: variant === 'whatsapp-thread' ? 16 : 18,
              background: isOutgoing ? 'rgba(200,255,61,0.14)' : 'rgba(255,255,255,0.06)',
              backdropFilter: 'blur(12px)',
              border: isOutgoing ? `1px solid ${accentColor}44` : '1px solid rgba(255,255,255,0.1)',
              display: 'grid',
              gap: 4,
              willChange: 'transform, opacity',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: '#F4F1EA' }}>
                {variant === 'ios-push' && <Bell size={12} color={accentColor} />}
                {item.sender}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'rgba(244,241,234,0.5)' }}>
                {item.time}
                {isOutgoing && <CheckCheck size={12} color={accentColor} />}
              </span>
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.4, color: 'rgba(244,241,234,0.82)' }}>{item.message}</div>
          </div>
        );
      })}
    </div>
  );
}

export default LiveProofFeed;
