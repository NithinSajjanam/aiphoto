import { describe, expect, it } from 'vitest';
import { formatFileSize, validatePhotoFile } from './validation';

function makeFile(name: string, type: string, size?: number): File {
  const file = new File(['photo-bytes'], name, { type });
  if (size !== undefined) {
    Object.defineProperty(file, 'size', { value: size });
  }
  return file;
}

describe('validatePhotoFile', () => {
  it('accepts JPG, PNG and WEBP files up to 10 MB', () => {
    expect(validatePhotoFile(makeFile('me.jpg', 'image/jpeg', 2_000_000))).toBeNull();
    expect(validatePhotoFile(makeFile('me.png', 'image/png', 500))).toBeNull();
    expect(validatePhotoFile(makeFile('me.webp', 'image/webp', 1024))).toBeNull();
  });

  it('accepts a supported extension when the browser leaves the MIME type empty', () => {
    expect(validatePhotoFile(makeFile('me.JPEG', '', 1000))).toBeNull();
    expect(validatePhotoFile(makeFile('me.png', 'application/octet-stream', 1000))).toBeNull();
  });

  it('rejects unsupported formats', () => {
    expect(validatePhotoFile(makeFile('cv.pdf', 'application/pdf', 1000))).toMatch(/JPG, PNG or WEBP/);
    expect(validatePhotoFile(makeFile('anim.gif', 'image/gif', 1000))).toMatch(/JPG, PNG or WEBP/);
    expect(validatePhotoFile(makeFile('photo.jpg', 'image/heic', 1000))).toMatch(/JPG, PNG or WEBP/);
  });

  it('rejects empty files and files over 10 MB', () => {
    expect(validatePhotoFile(makeFile('empty.jpg', 'image/jpeg', 0))).toMatch(/empty/);
    expect(validatePhotoFile(makeFile('big.jpg', 'image/jpeg', 10 * 1024 * 1024 + 1))).toMatch(/10 MB/);
    expect(validatePhotoFile(makeFile('limit.jpg', 'image/jpeg', 10 * 1024 * 1024))).toBeNull();
  });
});

describe('formatFileSize', () => {
  it('formats bytes, kilobytes and megabytes', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2 KB');
    expect(formatFileSize(2.5 * 1024 * 1024)).toBe('2.5 MB');
  });
});
