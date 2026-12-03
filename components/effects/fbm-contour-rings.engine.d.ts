export interface FbmContourRingsConfig {
  rings: number;
  thickness: number;
  radius: number;
  seed: number;
  tint: string;
  bgColor: string;
  scale: number;
  speed: number;
  fps: number;
  animate: boolean;
}

export interface FbmContourRingsHandle {
  update(next: FbmContourRingsConfig): void;
  destroy(): void;
}

export function createFbmContourRings(root: HTMLElement, initial: FbmContourRingsConfig): FbmContourRingsHandle;
