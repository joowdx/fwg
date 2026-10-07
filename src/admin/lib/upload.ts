import { api, ApiError } from './api';

const MAX_EDGE = 1600; // 600px cards at 2x DPR, with room for the lightbox

type Shrunk = { blob: Blob; width?: number; height?: number };

// Phone photos are often 5–10 MB; shrink to a sensible web size as WebP before uploading.
// Also reports the pixel size of what is sent, so pages can reserve space for the image.
async function shrink(file: File): Promise<Shrunk> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return { blob: file };
  try {
    const bmp = await createImageBitmap(file);
    const original = { blob: file, width: bmp.width, height: bmp.height };
    const scale = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.type === 'image/webp' && file.size < 1_500_000) { bmp.close(); return original; }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const out = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.85));
    return out && out.size < file.size ? { blob: out, width: canvas.width, height: canvas.height } : original;
  } catch {
    return { blob: file }; // the server still validates the format
  }
}

export async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  const { blob, width, height } = await shrink(file);
  form.append('file', blob, file.name);
  if (width && height) {
    form.append('width', String(width));
    form.append('height', String(height));
  }
  const res = await fetch('/api/admin/uploads', { method: 'POST', body: form });
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !data.url) throw new ApiError(res.status, data.error ?? `Upload failed (${res.status})`);
  return data.url;
}

// Tell the server an upload was discarded before saving; it is only deleted if nothing uses it.
export const discardUpload = (url: string) => {
  if (url.startsWith('/media/')) api('/admin/uploads', { method: 'DELETE', body: { url } }).catch(() => {});
};
