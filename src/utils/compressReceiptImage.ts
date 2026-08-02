/** Compressão de comprovante no browser — só imagens, legíveis e leves. */

/** Lado máximo inicial (celular costuma mandar 3000–4000px). */
const MAX_EDGE_START = 1280;
/** Qualidade JPEG inicial (~0.61). */
const JPEG_QUALITY_START = 0.61;
/** Teto duro do arquivo final — prioridade para envio pelo celular. */
const MAX_OUTPUT_BYTES = 350_000;
const MIN_EDGE = 720;
const MIN_QUALITY = 0.4;

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/jpg',
  'image/heic',
  'image/heif',
]);

export type CompressedReceipt = {
  blob: Blob;
  file: File;
  previewUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
};

function assertImageFile(file: File): void {
  const type = (file.type || '').toLowerCase();
  const name = file.name.toLowerCase();
  const looksImage =
    type.startsWith('image/') ||
    /\.(jpe?g|png|webp|heic|heif)$/i.test(name);
  if (!looksImage) {
    throw new Error('Envie apenas uma imagem (JPEG, PNG ou WebP).');
  }
  if (type && !ALLOWED_TYPES.has(type) && !type.startsWith('image/')) {
    throw new Error('Formato de imagem não suportado.');
  }
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(
        new Error(
          'Não foi possível ler a imagem. No iPhone, use “Mais compatível” / JPEG se a câmera gravar HEIC.',
        ),
      );
    };
    img.src = url;
  });
}

type DrawableSource = {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
};

async function loadDrawable(file: File): Promise<DrawableSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, {
        // Corrige rotação EXIF das fotos de celular
        imageOrientation: 'from-image',
      } as ImageBitmapOptions);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
      /* fallback Image() */
    }
  }

  const img = await loadImageElement(file);
  return {
    source: img,
    width: img.naturalWidth || img.width,
    height: img.naturalHeight || img.height,
    release: () => undefined,
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Falha ao comprimir a imagem neste navegador.'));
          return;
        }
        resolve(blob);
      },
      type,
      quality,
    );
  });
}

function drawScaled(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  maxEdge: number,
): { canvas: HTMLCanvasElement; width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
  const width = Math.max(1, Math.round(srcW * scale));
  const height = Math.max(1, Math.round(srcH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas não disponível neste navegador.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);
  return { canvas, width, height };
}

/**
 * Redimensiona e grava como JPEG. Usado no desktop e na página do celular (/comprovante/:token).
 * Meta: arquivo tipicamente bem abaixo de 350 KB, ainda legível.
 */
export async function compressReceiptImage(
  input: File | Blob,
  fileName = 'comprovante.jpg',
): Promise<CompressedReceipt> {
  const file =
    input instanceof File
      ? input
      : new File([input], fileName, { type: input.type || 'image/jpeg' });
  assertImageFile(file);

  const drawable = await loadDrawable(file);
  try {
    let maxEdge = MAX_EDGE_START;
    let quality = JPEG_QUALITY_START;
    let { canvas, width, height } = drawScaled(
      drawable.source,
      drawable.width,
      drawable.height,
      maxEdge,
    );
    let blob = await canvasToBlob(canvas, 'image/jpeg', quality);

    // 1) Baixa qualidade
    while (blob.size > MAX_OUTPUT_BYTES && quality > MIN_QUALITY) {
      quality = Math.max(MIN_QUALITY, quality - 0.07);
      blob = await canvasToBlob(canvas, 'image/jpeg', quality);
    }

    // 2) Se ainda grande (fotos de celular), reduz resolução e tenta de novo
    while (blob.size > MAX_OUTPUT_BYTES && maxEdge > MIN_EDGE) {
      maxEdge = Math.max(MIN_EDGE, Math.round(maxEdge * 0.82));
      quality = Math.max(MIN_QUALITY, quality - 0.03);
      ({ canvas, width, height } = drawScaled(
        drawable.source,
        drawable.width,
        drawable.height,
        maxEdge,
      ));
      blob = await canvasToBlob(canvas, 'image/jpeg', quality);
      while (blob.size > MAX_OUTPUT_BYTES && quality > MIN_QUALITY) {
        quality = Math.max(MIN_QUALITY, quality - 0.05);
        blob = await canvasToBlob(canvas, 'image/jpeg', quality);
      }
    }

    const outName = fileName.replace(/\.[^.]+$/, '') + '.jpg';
    const outFile = new File([blob], outName, { type: 'image/jpeg' });
    const previewUrl = URL.createObjectURL(blob);

    return {
      blob,
      file: outFile,
      previewUrl,
      width,
      height,
      sizeBytes: blob.size,
    };
  } finally {
    drawable.release();
  }
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function revokeCompressedPreview(previewUrl: string | null | undefined) {
  if (previewUrl?.startsWith('blob:')) {
    URL.revokeObjectURL(previewUrl);
  }
}

/** Heurística simples: telefone / tablet. */
export function isMobileClient(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(max-width: 768px) and (pointer: coarse)').matches;
  }
  return false;
}
