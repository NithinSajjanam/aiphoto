export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
const EXTENSION_PATTERN = /\.(jpe?g|png|webp)$/i;

/**
 * Fast client-side checks. The server repeats stronger checks on the real file bytes.
 */
export function validatePhotoFile(file: File): string | null {
  if (file.size === 0) {
    return 'This file is empty. Choose another photo.';
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'This file is larger than 10 MB. Choose a smaller photo.';
  }

  const mime = file.type.toLowerCase();
  const mimeAccepted = (ACCEPTED_MIME_TYPES as readonly string[]).includes(mime);
  const extensionAccepted = EXTENSION_PATTERN.test(file.name);

  if (!mimeAccepted && !extensionAccepted) {
    return 'Use a JPG, PNG or WEBP photo.';
  }

  // Some browsers leave the type empty. If a type is present but wrong, reject it early.
  if (mime && !mimeAccepted && mime !== 'application/octet-stream') {
    return 'Use a JPG, PNG or WEBP photo.';
  }

  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
