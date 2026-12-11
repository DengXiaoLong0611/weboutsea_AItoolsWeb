export const portraitUploadLimits = {
  maxBytes: 10 * 1024 * 1024,
  recommendedPixels: 512,
} as const;

export type PortraitPhotoValidation =
  | { ok: true; warning: boolean }
  | { ok: false; reason: 'type' | 'size' };

export const portraitPhotoAccept = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif';

export function isPortraitHeic(file: File) {
  return ['image/heic', 'image/heif'].includes(file.type) ||
    ((!file.type || file.type === 'application/octet-stream') && /\.hei[cf]$/i.test(file.name));
}

export function validatePortraitPhoto(file: File): PortraitPhotoValidation {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && !isPortraitHeic(file)) {
    return { ok: false, reason: 'type' };
  }
  if (!file.size || file.size > portraitUploadLimits.maxBytes) {
    return { ok: false, reason: 'size' };
  }
  return { ok: true, warning: false };
}
