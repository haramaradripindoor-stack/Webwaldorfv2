export type WebpConversionResult = {
  file: File;
  originalBytes: number;
  finalBytes: number;
  converted: boolean;
  width?: number;
  height?: number;
};

/**
 * Convierte imágenes bitmap (JPG, PNG, etc.) a WebP en el navegador antes de subirlas
 * a Supabase Storage. Mantiene SVGs y WebPs ya optimizados sin recomprimir innecesariamente.
 */
export async function convertImageToWebp(
  input: File,
  options: { maxDimension?: number; quality?: number } = {}
): Promise<WebpConversionResult> {
  const maxDimension = options.maxDimension ?? 1600;
  const quality = options.quality ?? 0.85;
  const originalBytes = input.size;

  if (
    typeof window === 'undefined' ||
    !input.type.startsWith('image/') ||
    input.type === 'image/svg+xml' ||
    input.type === 'image/gif'
  ) {
    return { file: input, originalBytes, finalBytes: originalBytes, converted: false };
  }

  const objectUrl = URL.createObjectURL(input);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer la imagen'));
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    const scale = Math.min(1, maxDimension / Math.max(srcW, srcH, 1));
    const width = Math.max(1, Math.round(srcW * scale));
    const height = Math.max(1, Math.round(srcH * scale));

    // Si ya es WebP y no necesita redimensionar ni superar 1 MB, conservar tal cual
    if (input.type === 'image/webp' && scale === 1 && originalBytes <= 1024 * 1024) {
      return { file: input, originalBytes, finalBytes: originalBytes, converted: false, width, height };
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { file: input, originalBytes, finalBytes: originalBytes, converted: false, width, height };
    }

    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/webp', quality)
    );

    if (!blob || blob.type !== 'image/webp') {
      return { file: input, originalBytes, finalBytes: originalBytes, converted: false, width, height };
    }

    // Si ya era WebP y la recompresión quedó más pesada, mantener original
    if (input.type === 'image/webp' && blob.size >= originalBytes) {
      return { file: input, originalBytes, finalBytes: originalBytes, converted: false, width, height };
    }

    const baseName = input.name.replace(/\.[^.]+$/, '') || 'imagen';
    const webpFile = new File([blob], `${baseName}.webp`, { type: 'image/webp' });

    return {
      file: webpFile,
      originalBytes,
      finalBytes: webpFile.size,
      converted: true,
      width,
      height,
    };
  } catch {
    return { file: input, originalBytes, finalBytes: originalBytes, converted: false };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
