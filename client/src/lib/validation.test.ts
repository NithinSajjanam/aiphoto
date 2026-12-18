import { describe, expect, it } from 'vitest';
import { validatePhotoFile } from './validation';

function makeFile(name: string, size: number, type: string): File {
  return new File([new Uint8Array(size)], name, { type });
}


describe('validatePhotoFile', () => {
  it('accepts a JPEG by mime type', () => {
    expect(validatePhotoFile(makeFile('photo.jpg', 1024, 'image/jpeg'))).toBeNull();
  });

  it('accepts a PNG by extension when the browser gives no mime type', () => {
    expect(validatePhotoFile(makeFile('photo.png', 1024, ''))).toBeNull();
  });

  it('rejects an unsupported mime type', () => {
    expect(validatePhotoFile(makeFile('photo.gif', 1024, 'image/gif'))).toBe('Use a JPG, PNG or WEBP photo.');
  });

  it('rejects an empty file', () => {
    expect(validatePhotoFile(makeFile('photo.jpg', 0, 'image/jpeg'))).toBe('This file is empty. Choose another photo.');
  });

  it('rejects files larger than 10 MB', () => {
    expect(validatePhotoFile(makeFile('photo.jpg', 10 * 1024 * 1024 + 1, 'image/jpeg'))).toBe(
      'This file is larger than 10 MB. Choose a smaller photo.',
    );
  });
});
