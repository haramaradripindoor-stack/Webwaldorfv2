'use client';

import { useEffect, useId, useRef, type CSSProperties } from 'react';

export interface TypeRevealItem {
  id: string;
  eyebrow?: string;
  linesBefore: string[];
  highlightWord: string;
  body?: string;
  imageUrl?: string;
  imageAlt?: string;
  fallbackGradient?: string;
  align?: 'left' | 'center' | 'right';
}

export interface TypeRevealBlockProps {
  items: TypeRevealItem[];
  /** Headline font size in px (28 - 120). */
  fontSize?: number;
  /** Headline font weight (300 - 900). */
  fontWeight?: number;
  /** Letter spacing in em (-0.12 - 0.04). */
  tracking?: number;
  /** Line height ratio (0.9 - 1.6). */
  lineHeight?: number;
  /** Embedded media aspect ratio (0.6 - 3.0). */
  imageRatio?: number;
  /** Embedded media border radius in px (0 - 96). */
  imageRadius?: number;
  /** Spacing around revealed media slot in px (0 - 80). */
  gap?: number;
  /** Skew angle in deg applied to shifted word (-40 - 40). */
  skew?: number;
  /** Horizontal pixel shift for trailing word as slot opens. */
  textShift?: number;
  /** Scroll span percentage of stage height (60 - 220). */
  span?: number;
  /** Smoothing factor per frame (0.02 - 1.0). */
  smoothing?: number;
  /** Minimum opacity of supporting body copy when drifted (0 - 1). */
  textFade?: number;
  /** Drive reveal via manual scroll, autonomous continuous auto-scroll, or wave loop. */
  playback?: 'scroll' | 'auto-scroll' | 'live';
  /** Auto-scroll velocity in px/s when `playback="auto-scroll"` (default 72). */
  autoSpeed?: number;
  /** Pause autonomous playback without losing current position. */
  paused?: boolean;
  /** Intrinsic expanded width of inline curtain media in px (default 340). */
  mediaWidth?: number;
  /** Stage max-height in px when using internal scroller. */
  viewportHeight?: number;
  /** Outer viewport border radius in px. */
  cornerRadius?: number;
  /** Background colour. */
  backgroundColor?: string;
  /** Text colour. */
  textColor?: string;
  className?: string;
  style?: CSSProperties;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/**
 * Editorial scroll-driven (or autonomous live) headline reveal where an inline
 * media slot opens directly inside a line of type without invalidating layout.
 */
export function TypeRevealBlock({
  items,
  fontSize = 64,
  fontWeight = 700,
  tracking = -0.045,
  lineHeight = 1.06,
  imageRatio = 1.72,
  imageRadius = 36,
  gap = 20,
  skew = -14,
  textShift = 0,
  span = 125,
  smoothing = 0.14,
  textFade = 0.25,
  playback = 'scroll',
  autoSpeed = 72,
  paused = false,
  mediaWidth = 340,
  viewportHeight = 620,
  cornerRadius = 20,
  backgroundColor = '#0E1015',
  textColor = '#F4F1EA',
  className,
  style,
}: TypeRevealBlockProps) {
  const scopeId = useId().replace(/:/g, '');
  const viewportRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const blockRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const scroller = scrollerRef.current;
    if (!viewport || !scroller || items.length === 0) return;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const state = items.map((_, i) => ({
      el: blockRefs.current[i],
      open: reduced ? 1 : 0,
      drift: 0,
      targetOpen: reduced ? 1 : 0,
      targetDrift: 0,
      paintedOpen: -1,
      paintedDrift: -1,
    }));

    const paint = (s: (typeof state)[number], open: number, drift: number) => {
      if (!s.el) return;
      if (Math.abs(open - s.paintedOpen) > 0.002) {
        s.el.style.setProperty('--tr-open', open.toFixed(4));
        s.paintedOpen = open;
      }
      if (Math.abs(drift - s.paintedDrift) > 0.002) {
        s.el.style.setProperty('--tr-drift', drift.toFixed(4));
        s.paintedDrift = drift;
      }
    };

    if (reduced) {
      state.forEach((s) => paint(s, 1, 0));
      return;
    }

    let visible = true;
    let dead = false;
    let raf = 0;
    const startTime = performance.now();
    let lastTime = startTime;
    const smooth = Math.max(0.02, Math.min(1, smoothing));

    const computeScrollTargets = () => {
      const stageRect = scroller.getBoundingClientRect();
      const stageH = scroller.clientHeight || 1;
      const scale = stageRect.height / stageH || 1;
      const spanPx = Math.max(40, (stageH * span) / 100);
      const center = stageH * 0.5;
      const exitY = stageH * 0.25;

      for (const s of state) {
        if (!s.el) continue;
        const rect = s.el.getBoundingClientRect();
        const top = (rect.top - stageRect.top) / scale;

        if (playback === 'auto-scroll') {
          s.targetOpen = easeInOutQuad(clamp01((stageH - top) / spanPx));
          const bodyEl = s.el.querySelector<HTMLElement>('[data-tr-body]');
          if (!bodyEl) {
            s.targetDrift = 0;
          } else {
            const bodyRect = bodyEl.getBoundingClientRect();
            const bodyTop = (bodyRect.top - stageRect.top) / scale;
            const bodyH = bodyRect.height / scale;
            s.targetDrift = clamp01((exitY - bodyTop) / Math.max(1, exitY + bodyH));
          }
        } else {
          const blockCenter = top + rect.height / scale / 2;
          const dist = Math.abs(blockCenter - center);
          const progress = clamp01(1 - dist / spanPx);
          s.targetOpen = easeInOutQuad(progress);

          const aboveCenter = clamp01((center - blockCenter) / spanPx);
          s.targetDrift = clamp01((aboveCenter - 0.25) / 0.75);
        }
      }
    };

    const tick = (now: number) => {
      raf = 0;
      if (dead || !visible || document.hidden) return;

      const dt = Math.min(0.1, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      if (playback === 'live') {
        const elapsed = (now - startTime) * 0.00055;
        state.forEach((s, idx) => {
          const wave = 0.5 + 0.5 * Math.sin(elapsed * Math.PI * 2 - idx * 1.15);
          s.targetOpen = easeInOutQuad(wave);
          s.targetDrift = clamp01((1 - wave) * 0.85);
        });
      } else {
        if (
          playback === 'auto-scroll' &&
          !paused &&
          autoSpeed > 0 &&
          !document.documentElement.classList.contains('is-scrolling')
        ) {
          const limit = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
          if (limit > 0) {
            const next = scroller.scrollTop + autoSpeed * dt;
            scroller.scrollTop = next >= limit ? 0 : next;
          }
        }
        computeScrollTargets();
      }

      const blend = smooth >= 1 ? 1 : 1 - (1 - smooth) ** (dt * 60);
      for (const s of state) {
        s.open += (s.targetOpen - s.open) * blend;
        s.drift += (s.targetDrift - s.drift) * blend;
        paint(s, s.open, s.drift);
      }

      raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (dead || raf || !visible || document.hidden) return;
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? true;
        if (visible) wake();
      },
      { threshold: 0.02 }
    );
    io.observe(viewport);

    const onVisibility = () => {
      if (!document.hidden && visible) wake();
    };
    document.addEventListener('visibilitychange', onVisibility);
    scroller.addEventListener('scroll', computeScrollTargets, { passive: true });

    computeScrollTargets();
    raf = requestAnimationFrame(tick);

    return () => {
      dead = true;
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      scroller.removeEventListener('scroll', computeScrollTargets);
    };
  }, [items, playback, span, smoothing, autoSpeed, paused]);

  const cls = `tr-${scopeId}`;
  const cssText = `
    .${cls}-scroll {
      height: 100%;
      overflow-y: ${playback === 'live' ? 'hidden' : 'auto'};
      overflow-x: hidden;
      scrollbar-width: none;
      overscroll-behavior: contain;
    }
    .${cls}-scroll::-webkit-scrollbar { display: none; }
    .${cls}-run {
      display: flex;
      flex-direction: column;
      padding: 0 clamp(20px, 5vw, 64px);
    }
    .${cls}-pad {
      flex: none;
      height: ${Math.round(viewportHeight * 0.42)}px;
    }
    .${cls}-block {
      --tr-open: 0;
      --tr-drift: 0;
      flex: none;
      padding: 8% 0;
      max-width: 84%;
    }
    .${cls}-block[data-align=center] { align-self: center; text-align: center; }
    .${cls}-block[data-align=right] { align-self: flex-end; text-align: right; }
    .${cls}-eyebrow {
      margin: 0 0 1rem;
      font-size: 0.75rem;
      font-weight: 500;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      opacity: 0.6;
    }
    .${cls}-type {
      margin: 0;
      font-size: clamp(28px, 4.8vw, var(--tr-font-size));
      line-height: var(--tr-line-height);
      font-weight: var(--tr-weight);
      letter-spacing: var(--tr-tracking);
    }
    .${cls}-slot {
      display: inline-grid;
      grid-template-columns: minmax(0, calc(var(--tr-open) * var(--tr-media-width)));
      align-items: center;
      vertical-align: top;
      padding-top: calc(var(--tr-open) * var(--tr-gap));
      gap: calc(var(--tr-open) * var(--tr-gap));
    }
    .${cls}-frame {
      display: block;
      position: relative;
      width: 100%;
      aspect-ratio: var(--tr-ratio);
      overflow: hidden;
      border-radius: var(--tr-img-radius);
      opacity: clamp(0, calc(var(--tr-open) * 1.35), 1);
      will-change: opacity;
    }
    .${cls}-fill {
      position: absolute;
      top: 50%;
      left: 0;
      width: var(--tr-media-width);
      aspect-ratio: var(--tr-ratio);
      transform: translateY(-50%);
      background-size: cover;
      background-position: center;
    }
    .${cls}-word {
      display: inline-block;
      white-space: nowrap;
      transform: translate3d(calc(var(--tr-open) * var(--tr-shift)), 0, 0)
        skewX(calc(var(--tr-open) * var(--tr-skew)));
      will-change: transform;
    }
    .${cls}-body {
      margin: 1.75rem 0 0;
      max-width: 46ch;
      font-size: 0.95rem;
      line-height: 1.6;
      opacity: calc(1 - var(--tr-drift) * (1 - var(--tr-fade)));
      will-change: opacity;
    }
    .${cls}-block[data-align=center] .${cls}-body { margin-left: auto; margin-right: auto; }
    .${cls}-block[data-align=right] .${cls}-body { margin-left: auto; }
    @media (prefers-reduced-motion: reduce) {
      .${cls}-frame, .${cls}-word, .${cls}-body { will-change: auto; }
    }
  `;

  return (
    <div
      ref={viewportRef}
      className={className}
      style={
        {
          position: 'relative',
          width: '100%',
          height: `min(${viewportHeight}px, 100%)`,
          overflow: 'hidden',
          borderRadius: cornerRadius,
          backgroundColor,
          color: textColor,
          '--tr-font-size': `${fontSize}px`,
          '--tr-weight': fontWeight,
          '--tr-tracking': `${tracking}em`,
          '--tr-line-height': lineHeight,
          '--tr-ratio': imageRatio,
          '--tr-img-radius': `${imageRadius}px`,
          '--tr-media-width': `${mediaWidth}px`,
          '--tr-gap': `${gap}px`,
          '--tr-skew': `${skew}deg`,
          '--tr-shift': `${textShift}px`,
          '--tr-fade': textFade,
          ...style,
        } as CSSProperties
      }
    >
      <style dangerouslySetInnerHTML={{ __html: cssText }} />

      <div ref={scrollerRef} className={`${cls}-scroll`} data-lenis-prevent="">
        <div className={`${cls}-run`}>
          {playback !== 'live' && <div className={`${cls}-pad`} />}
          {items.map((item, idx) => (
            <article
              key={item.id}
              ref={(el) => {
                blockRefs.current[idx] = el;
              }}
              className={`${cls}-block`}
              data-align={item.align ?? 'left'}
            >
              {item.eyebrow && <p className={`${cls}-eyebrow`}>{item.eyebrow}</p>}
              <h2 className={`${cls}-type`}>
                {item.linesBefore.map((line, lineIdx) => (
                  <span key={lineIdx}>
                    {line}
                    <br />
                  </span>
                ))}
                <span className={`${cls}-slot`}>
                  <span className={`${cls}-frame`}>
                    <span
                      className={`${cls}-fill`}
                      role={item.imageAlt ? 'img' : undefined}
                      aria-label={item.imageAlt}
                      style={{
                        backgroundImage: item.imageUrl
                          ? `url("${item.imageUrl}")`
                          : item.fallbackGradient ??
                            'linear-gradient(135deg, rgba(56,189,248,0.45), rgba(124,58,237,0.55))',
                      }}
                    />
                  </span>
                  <span className={`${cls}-word`}>{item.highlightWord}</span>
                </span>
              </h2>
              {item.body && <p className={`${cls}-body`} data-tr-body="">{item.body}</p>}
            </article>
          ))}
          {playback !== 'live' && <div className={`${cls}-pad`} />}
        </div>
      </div>
    </div>
  );
}

export default TypeRevealBlock;
