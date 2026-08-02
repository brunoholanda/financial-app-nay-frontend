/** Compressão de comprovante no browser — só imagens, legíveis e leves. */

const MAX_EDGE = 1600;
/** ~15% abaixo do valor anterior (0.72 → 0.61). */
const JPEG_QUALITY = 0.61;
const MAX_OUTPUT_BYTES = 900_000;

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

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Não foi possível ler a imagem.'));
    };
    img.src = url;
  });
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
          reject(new Error('Falha ao comprimir a imagem.'));
          return;
        }
        resolve(blob);
      },
      type,
      quality,
    );
  });
}

/**
 * Redimensiona (max 1600px) e grava como JPEG ~0.61.
 * Se ainda estiver grande, baixa a qualidade até ~900 KB.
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

  const img = await loadImage(file);
  let { width, height } = img;
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  width = Math.max(1, Math.round(width * scale));
  height = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas não disponível neste navegador.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let quality = JPEG_QUALITY;
  let blob = await canvasToBlob(canvas, 'image/jpeg', quality);
  while (blob.size > MAX_OUTPUT_BYTES && quality > 0.45) {
    quality -= 0.08;
    blob = await canvasToBlob(canvas, 'image/jpeg', quality);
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
