import { api, ApiError } from './api';

const MAX_EDGE = 2400;

// Phone photos are often 5–10 MB; shrink to a sensible web size as WebP before uploading.
async function shrink(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.type === 'image/webp' && file.size < 1_500_000) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const out = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.85));
    return out && out.size < file.size ? out : file;
  } catch {
    return file; // the server still validates the format
  }
}

export async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append('file', await shrink(file), file.name);
  const res = await fetch('/api/admin/uploads', { method: 'POST', body: form });
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !data.url) throw new ApiError(res.status, data.error ?? `Upload failed (${res.status})`);
  return data.url;
}

// Tell the server an upload was discarded before saving; it is only deleted if nothing uses it.
export const discardUpload = (url: string) => {
  if (url.startsWith('/media/')) api('/admin/uploads', { method: 'DELETE', body: { url } }).catch(() => {});
};
