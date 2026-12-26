import { describe, it, expect } from 'vitest';
import { imageUrl, mediaKind, mergeMedia } from './marketplaceMedia';
describe('marketplace media', () => {
  it('accepts direct HTTPS links including query parameters and no extension', () => {
    expect(imageUrl(' https://images.example.com/photo?id=1 ')).toBe('https://images.example.com/photo?id=1');
  });
  it('rejects invalid, unsafe and credential-bearing links', () => {
    for (const value of ['hello', 'javascript:alert(1)', 'data:image/png;base64,a', 'http://example.com/a.png', 'https://user:password@example.com/a']) expect(imageUrl(value)).toBeNull();
  });
  it('detects videos and documents even with query parameters', () => {
    expect(mediaKind('https://example.com/a.mp4?token=x')).toBe('video');
    expect(mediaKind('https://example.com/a.pdf?token=x')).toBe('document');
    expect(mediaKind('https://example.com/image?id=1')).toBe('image');
  });
  it('preserves existing images without duplicates', () => expect(mergeMedia(['a','b'], ['b','c'])).toEqual(['a','b','c']));
});
