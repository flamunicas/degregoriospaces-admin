const PUBLIC_SITE_URL = (
  import.meta.env.VITE_PUBLIC_SITE_URL || 'https://degregoriospaces.netlify.app'
).replace(/\/+$/, '');

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function resolveImageUrl(src: string): string {
  if (!src) return '';
  if (
    src.startsWith('http://') ||
    src.startsWith('https://') ||
    src.startsWith('data:') ||
    src.startsWith('blob:')
  ) {
    return src;
  }
  if (src.startsWith('/api/media/') && API_BASE_URL) {
    return `${API_BASE_URL}${src}`;
  }
  if (src.startsWith('/')) {
    return `${PUBLIC_SITE_URL}${src}`;
  }
  return src;
}

export interface CompressedImage {
  blob: Blob;
  dataUrl: string;
  mimeType: string;
  width: number;
  height: number;
}

/**
 * Ridimensiona e comprime una foto lato browser (max 1600px, WebP o JPEG 0.82)
 * così anche le foto scattate da smartphone restano leggere e veloci da caricare.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1600,
  quality = 0.82,
): Promise<CompressedImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Seleziona un file immagine valido (JPG, PNG, WebP).');
  }

  const bitmap = await loadImage(file);
  let { width, height } = bitmap;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Impossibile elaborare l’immagine nel browser.');
  }
  ctx.drawImage(bitmap, 0, 0, width, height);

  const preferredType = supportsWebP() ? 'image/webp' : 'image/jpeg';
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Errore durante la compressione dell’immagine.'))),
      preferredType,
      quality,
    );
  });

  if (blob.size > 4 * 1024 * 1024) {
    throw new Error('Immagine troppo grande anche dopo la compressione (max 4 MB).');
  }

  const dataUrl = await blobToDataUrl(blob);
  return { blob, dataUrl, mimeType: blob.type || preferredType, width, height };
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
      reject(new Error('Impossibile leggere il file immagine.'));
    };
    img.src = url;
  });
}

function supportsWebP(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Errore lettura immagine compressa.'));
    reader.readAsDataURL(blob);
  });
}
