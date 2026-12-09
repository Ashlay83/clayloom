import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { uploadImage } from '../utils/cloudinary.js';
import { JPEG_BYTES } from './helpers.js';

describe('rate limit on the public photo upload', () => {
  it('allows 20 uploads in a row, then answers 429', async () => {
    vi.mocked(uploadImage).mockResolvedValue({
      url: 'https://res.cloudinary.com/test-cloud/image/upload/v1/clayloom/custom-requests/x.jpg',
      publicId: 'clayloom/custom-requests/x',
    });

    const statuses: number[] = [];
    let last: request.Response | undefined;

    for (let i = 0; i < 21; i++) {
      last = await request(app)
        .post('/api/upload/custom-photo')
        .attach('image', JPEG_BYTES, { filename: 'photo.jpg', contentType: 'image/jpeg' });
      statuses.push(last.status);
    }

    expect(statuses.slice(0, 20).every((status) => status === 201)).toBe(true);
    expect(statuses[20]).toBe(429);
    expect(last?.body).toEqual({ error: 'Too many uploads, please try again later' });
  });
});