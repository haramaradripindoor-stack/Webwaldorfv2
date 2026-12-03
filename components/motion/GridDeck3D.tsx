'use client';

import { useId, useLayoutEffect, useRef, type CSSProperties } from 'react';
import gsap from 'gsap';

export type GridDeckVariant = 'deck' | 'sweep' | 'tunnel' | 'dive' | 'split' | 'rise';

export interface GridDeckItem {
  id: string;
  imageUrl?: string;
  videoUrl?: string;
  alt?: string;
  title?: string;
  tag?: string;
  accentColor?: string;
  fallbackGradient?: string;
}

export interface GridDeck3DProps {
  items: GridDeckItem[];
  variant?: GridDeckVariant;
  columns?: number;
  depth?: number;
  spread?: number;
  tilt?: number;
  spin?: number;
  /** Yoyo autoplay cycle duration in seconds; set 0 to disable autoplay (scroll-only). */
  autoPlayDuration?: number;
  perspective?: number;
  gridWidthPercent?: number;
  itemRatio?: number;
  gap?: number;
  radius?: number;
  viewportHeight?: number;
  backgroundColor?: string;
  showHint?: boolean;
  hintLabel?: string;
  /** Disable user wheel scrolling (keeps GSAP autoplay/yoyo active in embedded previews). */
  previewOnly?: boolean;
  className?: string;
  style?: CSSProperties;
}

const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value);

// Deterministic per-cell hash so config updates rebuild without random layout jumps.
const hash = (index: number, salt: number) => {
  const value = Math.sin((index + 1) * 12.98979 + salt * 78.2329) * 43758.54529;
  return value - Math.floor(value);
};

const spanOf = (index: number, salt: number, min: number, max: number) =>
  min + hash(index, salt) * (max - min);

const REST_PROGRESS = 0.4;
const AUTOPLAY_END = 0.6;

/**
 * Scroll-scrubbed 3D GSAP perspective grid with 6 spatial formations (`deck`, `sweep`,
 * `tunnel`, `dive`, `split`, `rise`) and gesture-aware yoyo autoplay.
 */
export function GridDeck3D({
  items,
  variant = 'deck',
  columns = 3,
  depth = 500,
  spread = 1000,
  tilt = 30,
  spin = 70,
  autoPlayDuration = 12,
  perspective = 3000,
  gridWidthPercent = 52,
  itemRatio = 0.8,
  gap = 9,
  radius = 8,
  viewportHeight = 520,
  backgroundColor = '#090B0E',
  showHint = true,
  hintLabel = 'Scroll',
  previewOnly = false,
  className,
  style,
}: GridDeck3DProps) {
  const scopeId = useId().replace(/:/g, '');
  const viewportRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = viewportRef.current;
    if (!root || items.length === 0) return;

    const grid = root.querySelector<HTMLElement>('[data-g3d-grid]');
    const wrap = root.querySelector<HTMLElement>('[data-g3d-wrap]');
    const cells = Array.from(root.querySelectorAll<HTMLElement>('[data-g3d-item]'));
    const inners = cells
      .map((cell) => cell.querySelector<HTMLElement>('[data-g3d-inner]'))
      .filter((el): el is HTMLElement => el !== null);
    if (!grid || !wrap || !cells.length) return;

    gsap.set([wrap, ...cells, ...inners], { clearProps: 'all' });

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const safeCols = Math.max(1, columns);
    const timeline = gsap.timeline({ paused: true, defaults: { ease: 'none' } });

    if (variant === 'sweep') {
      timeline
        .set(wrap, { rotationY: tilt })
        .set(cells, { z: (i: number) => spanOf(i, 1, -depth, depth * 0.125) })
        .fromTo(
          cells,
          { xPercent: (i: number) => spanOf(i, 2, -spread, -spread * 0.5) },
          { xPercent: (i: number) => spanOf(i, 3, spread * 0.5, spread) },
          0
        )
        .fromTo(inners, { scale: 2 }, { scale: 0.5 }, 0);
    } else if (variant === 'tunnel') {
      timeline
        .set(wrap, { rotationX: tilt })
        .set(cells, { z: (i: number) => spanOf(i, 1, -depth, -depth / 3) })
        .fromTo(
          cells,
          {
            yPercent: (i: number) => spanOf(i, 2, spread * 0.1, spread),
            rotationY: -spin,
          },
          {
            ease: 'power2',
            yPercent: (i: number) => spanOf(i, 3, -spread, -spread * 0.1),
            rotationY: spin,
          },
          0
        )
        .fromTo(
          wrap,
          { rotationZ: -5 },
          { rotationX: -tilt, rotationZ: 10, scale: 1.2 },
          0
        )
        .fromTo(inners, { scale: 2 }, { scale: 0.5 }, 0);

      const span = timeline.duration();
      timeline
        .fromTo(
          cells,
          { filter: 'brightness(165%)' },
          { filter: 'brightness(100%)', duration: span * REST_PROGRESS },
          0
        )
        .to(
          cells,
          { filter: 'brightness(15%)', duration: span * (1 - AUTOPLAY_END) },
          span * AUTOPLAY_END
        );
    } else if (variant === 'dive') {
      timeline
        .set(cells, {
          transformOrigin: '50% 0%',
          z: (i: number) => spanOf(i, 1, -depth, -depth * 0.4),
          rotationX: (i: number) => spanOf(i, 2, -spin, -tilt),
          filter: 'brightness(35%)',
        })
        .to(
          cells,
          {
            xPercent: (i: number) => spanOf(i, 3, -spread * 0.15, spread * 0.15),
            yPercent: (i: number) => spanOf(i, 4, -spread * 0.3, spread * 0.3),
            rotationX: 0,
            filter: 'brightness(125%)',
          },
          0
        )
        .to(wrap, { z: depth * 1.3 }, 0)
        .fromTo(inners, { scale: 2 }, { scale: 0.5 }, 0);
    } else if (variant === 'deck') {
      timeline
        .set(wrap, { transformOrigin: '0% 50%', rotationY: tilt, xPercent: -75 })
        .set(cells, { transformOrigin: '50% 0%' })
        .to(cells, { duration: 0.5, ease: 'power2', z: depth, stagger: 0.04 }, 0)
        .to(cells, { duration: 0.5, ease: 'power2.in', z: 0, stagger: 0.04 }, 0.5)
        .fromTo(
          cells,
          { rotationX: -spin, filter: 'brightness(118%)' },
          { duration: 1, rotationX: spin, filter: 'brightness(22%)', stagger: 0.04 },
          0
        );
    } else if (variant === 'split') {
      const evenRows = cells.filter((_, i) => Math.floor(i / safeCols) % 2 === 0);
      const oddRows = cells.filter((_, i) => Math.floor(i / safeCols) % 2 === 1);
      timeline
        .set(wrap, { rotationX: tilt })
        .to(wrap, { rotationX: tilt * 0.6 })
        .fromTo(cells, { filter: 'brightness(30%)' }, { filter: 'brightness(100%)' }, 0)
        .to(evenRows, { xPercent: -100, ease: 'power1' }, 0)
        .to(oddRows, { xPercent: 100, ease: 'power1' }, 0)
        .addLabel('rowsEnd', '>-=0.15')
        .to(
          cells,
          {
            ease: 'power1',
            yPercent: (i: number) => spanOf(i, 1, -spread * 0.1, spread * 0.2),
          },
          'rowsEnd'
        );
    } else {
      timeline.fromTo(
        cells,
        { transformOrigin: '50% 200%', rotationX: 0, yPercent: spread * 0.4 },
        { yPercent: 0, rotationY: spin, scale: 0.8, stagger: 0.03 }
      );
      const composed = timeline.duration();
      timeline.to(cells, { opacity: 0.25, duration: composed * 0.35, ease: 'none' }, composed);
    }

    let autoplay: gsap.core.Timeline | null = null;
    let resumeTimer = 0;
    let raf = 0;
    let visible = true;
    let autoplayPausedByScroll = false;
    let geo = { runway: 0, start: 0, range: 1 };

    const measure = () => {
      const slot = root.clientHeight || viewportHeight;
      const runway = slot * 1.05;
      root.style.setProperty('--g3d-track-height', `${runway * 2 + grid.offsetHeight}px`);
      geo = {
        runway,
        start: wrap.offsetTop,
        range: Math.max(1, wrap.offsetHeight + slot * 1.1),
      };
    };

    const render = () => {
      const scrolled = reduced ? geo.start + geo.range * 0.5 : root.scrollTop;
      const progress = clamp01((scrolled - geo.start) / geo.range);
      grid.style.transform = `translate3d(0, ${geo.runway - scrolled}px, 0)`;
      timeline.progress(progress);
      root.dataset.progress = progress.toFixed(3);
      root.dataset.scrolled = progress > REST_PROGRESS + 0.03 ? 'true' : 'false';
      root.dataset.ready = 'true';
    };

    const syncAutoplayPause = () => {
      const want =
        !visible ||
        document.hidden ||
        document.documentElement.classList.contains('is-scrolling');
      if (want === autoplayPausedByScroll) return;
      autoplayPausedByScroll = want;
      autoplay?.paused(want);
    };

    const stopAutoplay = () => {
      gsap.ticker.remove(syncAutoplayPause);
      autoplay?.kill();
      autoplay = null;
      autoplayPausedByScroll = false;
    };

    const startAutoplay = () => {
      if (reduced || !(autoPlayDuration > 0)) return;
      const travel = Math.max(1, root.scrollHeight - root.clientHeight);
      const proxy = { y: root.scrollTop };
      const at = (progress: number) => clamp01((geo.start + geo.range * progress) / travel) * travel;
      const near = at(REST_PROGRESS);
      const far = at(AUTOPLAY_END);
      const target = Math.abs(proxy.y - far) >= Math.abs(proxy.y - near) ? far : near;

      autoplay = gsap.timeline({ repeat: -1, yoyo: true, repeatDelay: 0.6 }).to(proxy, {
        y: target,
        duration: Math.max(1, autoPlayDuration),
        ease: 'sine.inOut',
        onUpdate: () => {
          root.scrollTop = proxy.y;
        },
      });
      gsap.ticker.add(syncAutoplayPause);
      syncAutoplayPause();
    };

    const pauseForGesture = () => {
      stopAutoplay();
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(startAutoplay, 1200);
    };

    measure();
    root.scrollTop = geo.start + geo.range * REST_PROGRESS;
    render();
    startAutoplay();

    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        stopAutoplay();
        measure();
        render();
        startAutoplay();
      });
    });
    ro.observe(root);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? true;
        syncAutoplayPause();
      },
      { threshold: 0.02 }
    );
    io.observe(root);

    root.addEventListener('scroll', render, { passive: true });
    root.addEventListener('wheel', pauseForGesture, { passive: true });
    root.addEventListener('touchstart', pauseForGesture, { passive: true });
    root.addEventListener('pointerdown', pauseForGesture);
    root.addEventListener('keydown', pauseForGesture);

    return () => {
      root.removeEventListener('scroll', render);
      root.removeEventListener('wheel', pauseForGesture);
      root.removeEventListener('touchstart', pauseForGesture);
      root.removeEventListener('pointerdown', pauseForGesture);
      root.removeEventListener('keydown', pauseForGesture);
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(raf);
      window.clearTimeout(resumeTimer);
      stopAutoplay();
      timeline.kill();
      grid.style.transform = '';
      root.style.removeProperty('--g3d-track-height');
      gsap.set([wrap, ...cells, ...inners], { clearProps: 'all' });
      delete root.dataset.scrolled;
      root.dataset.ready = 'disposed';
    };
  }, [items, variant, columns, depth, spread, tilt, spin, autoPlayDuration, viewportHeight]);

  const cls = `g3d-${scopeId}`;
  const cssText = `
    .${cls}-vp {
      position: relative;
      box-sizing: border-box;
      width: 100%;
      height: var(--g3d-viewport-height);
      overflow-x: hidden;
      overflow-y: ${previewOnly ? 'hidden' : 'auto'};
      overscroll-behavior: contain;
      scrollbar-width: none;
      color: #F4F1EA;
      outline: none;
    }
    .${cls}-vp::-webkit-scrollbar { display: none; }
    .${cls}-track { position: relative; height: var(--g3d-track-height, 300%); }
    .${cls}-window { position: sticky; top: 0; height: var(--g3d-viewport-height); overflow: hidden; }
    .${cls}-hint {
      position: absolute;
      z-index: 4;
      left: 50%;
      bottom: 16px;
      margin: 0;
      display: grid;
      justify-items: center;
      gap: 6px;
      pointer-events: none;
      font-size: 0.6875rem;
      font-weight: 500;
      line-height: 1;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #F5F3EE;
      text-shadow: 0 1px 10px rgba(0,0,0,0.7);
      opacity: 1;
      transform: translateX(-50%);
      transition: opacity 0.45s ease;
    }
    .${cls}-hint i {
      display: block;
      width: 1px;
      height: 18px;
      background: currentColor;
      transform-origin: 50% 0;
      animation: ${cls}-float 1.5s ease-in-out infinite;
    }
    @keyframes ${cls}-float {
      0%, 100% { opacity: 0.35; transform: scaleY(0.5); }
      50% { opacity: 1; transform: scaleY(1); }
    }
    .${cls}-vp[data-scrolled='true'] .${cls}-hint { opacity: 0; }
    .${cls}-grid {
      position: absolute;
      top: 0;
      left: 0;
      box-sizing: border-box;
      display: grid;
      place-items: center;
      padding: 1.5rem;
      width: 100%;
      perspective: var(--g3d-perspective);
    }
    .${cls}-wrap {
      width: var(--g3d-grid-width);
      display: grid;
      grid-template-columns: repeat(var(--g3d-columns), 1fr);
      gap: var(--g3d-gap);
      transform-style: preserve-3d;
    }
    .${cls}-item {
      position: relative;
      aspect-ratio: var(--g3d-item-ratio);
      width: 100%;
      min-width: 0;
      overflow: hidden;
      border-radius: var(--g3d-radius);
      display: grid;
      place-items: center;
      background: #141720;
      border: 1px solid rgba(255,255,255,0.08);
    }
    .${cls}-inner { position: relative; width: 100%; height: 100%; }
    .${cls}-inner > img, .${cls}-inner > video {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    @media (prefers-reduced-motion: reduce) {
      .${cls}-vp { overflow-y: hidden; }
      .${cls}-hint i { animation: none; }
    }
  `;

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        overflow: 'hidden',
        borderRadius: radius + 4,
        backgroundColor,
        ...style,
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: cssText }} />
      <div
        ref={viewportRef}
        className={`${cls}-vp`}
        style={
          {
            '--g3d-viewport-height': `${viewportHeight}px`,
            '--g3d-perspective': `${perspective}px`,
            '--g3d-grid-width': `${gridWidthPercent}%`,
            '--g3d-columns': Math.max(1, columns),
            '--g3d-item-ratio': itemRatio,
            '--g3d-gap': `${gap}px`,
            '--g3d-radius': `${radius}px`,
          } as CSSProperties
        }
        data-variant={variant}
        data-lenis-prevent=""
        data-ready="pending"
        tabIndex={0}
        aria-label={`Grid Deck 3D (${variant})`}
      >
        <div className={`${cls}-track`}>
          <div className={`${cls}-window`}>
            {showHint && (
              <p className={`${cls}-hint`}>
                {hintLabel}
                <i aria-hidden="true" />
              </p>
            )}
            <div className={`${cls}-grid`} data-g3d-grid="" aria-hidden="true">
              <div className={`${cls}-wrap`} data-g3d-wrap="">
                {items.map((item, idx) => (
                  <div key={item.id} className={`${cls}-item`} data-g3d-item="" data-index={idx}>
                    <div className={`${cls}-inner`} data-g3d-inner="">
                      {item.videoUrl ? (
                        <video src={item.videoUrl} autoPlay muted loop playsInline />
                      ) : item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.alt ?? item.title ?? ''} loading="eager" decoding="async" />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            padding: 12,
                            boxSizing: 'border-box',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            background:
                              item.fallbackGradient ??
                              `radial-gradient(circle at 20% 20%, ${item.accentColor ?? '#C8FF3D'}38, transparent 60%), linear-gradient(155deg, #161A23 0%, #0B0D12 100%)`,
                          }}
                        >
                          <span
                            style={{
                              fontFamily: 'ui-monospace, SFMono-Regular, monospace',
                              fontSize: 10,
                              letterSpacing: '0.12em',
                              color: item.accentColor ?? '#C8FF3D',
                            }}
                          >
                            {item.tag ?? `#${String(idx + 1).padStart(2, '0')}`}
                          </span>
                          <span style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.15, color: '#F4F1EA' }}>
                            {item.title ?? `Module ${idx + 1}`}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default GridDeck3D;
