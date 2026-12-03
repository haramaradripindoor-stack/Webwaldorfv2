'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import {
  createFbmContourRings,
  type FbmContourRingsConfig,
  type FbmContourRingsHandle,
} from './fbm-contour-rings.engine.js';

export interface FbmContourRingsProps {
  rings?: number;
  thickness?: number;
  radius?: number;
  seed?: number;
  tint?: string;
  bgColor?: string;
  scale?: number;
  speed?: number;
  /** Stepped frame cadence (e.g. 12 or 24) or 60 for smooth continuous motion. */
  fps?: number;
  animate?: boolean;
  className?: string;
  style?: CSSProperties;
}

const clamp = (v: number | undefined, min: number, max: number, fb: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fb;

function toConfig(p: FbmContourRingsProps): FbmContourRingsConfig {
  return {
    rings: Math.round(clamp(p.rings, 2, 80, 14)),
    thickness: clamp(p.thickness, 0.05, 0.95, 0.42),
    radius: clamp(p.radius, 0.05, 4, 0.68),
    seed: clamp(p.seed, 0, 100, 1),
    tint: p.tint ?? '#7AE0FF',
    bgColor: p.bgColor ?? '#0B0C0E',
    scale: clamp(p.scale, 0.1, 8, 1.35),
    speed: clamp(p.speed, 0, 4, 0.45),
    fps: clamp(p.fps, 1, 60, 60),
    animate: p.animate ?? true,
  };
}

/** 5-octave FBM topographic contour rings WebGL2 shader (Jitter SkSL port). */
export function FbmContourRings({ className, style, ...props }: FbmContourRingsProps) {
  const root = useRef<HTMLDivElement>(null);
  const engine = useRef<FbmContourRingsHandle | null>(null);
  const cfg = toConfig(props);
  const latest = useRef(cfg);
  const key = JSON.stringify(cfg);

  useEffect(() => {
    latest.current = cfg;
    engine.current?.update(cfg);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const h = createFbmContourRings(root.current!, latest.current);
    engine.current = h;
    return () => {
      h.destroy();
      engine.current = null;
    };
  }, []);

  return (
    <div
      ref={root}
      className={className}
      style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', ...style }}
      aria-hidden="true"
    />
  );
}

export default FbmContourRings;
