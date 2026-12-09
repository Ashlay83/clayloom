import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { uploadImage } from '../utils/cloudinary.js';
import {
  loginAsAdmin,
  JPEG_BYTES,
  PNG_BYTES,
  WEBP_BYTES,
  GIF_BYTES,
  TEXT_BYTES,
} from './helpers.js';

const UPLOADED = {
  url: 'https://res.cloudinary.com/test-cloud/image/upload/v1/clayloom/custom-requests/new1.jpg',
  publicId: 'clayloom/custom-requests/new1',
};

beforeEach(() => {
  vi.mocked(uploadImage).mockResolvedValue(UPLOADED);
});

const goodPhotos: [string, Buffer, string][] = [
  ['JPEG', JPEG_BYTES, 'image/jpeg'],
  ['PNG', PNG_BYTES, 'image/png'],
  ['WebP', WEBP_BYTES, 'image/webp'],
];

describe('POST /api/upload/custom-photo (public)', () => {
  const publicUpload = () => request(app).post('/api/upload/custom-photo');

  it.each(goodPhotos)('accepts a %s photo with no login', async (_name, bytes, contentType) => {
    const response = await publicUpload().attach('image', bytes, { filename: 'photo', contentType });

    expect(response.status).toBe(201);
    expect(response.body).toEqual(UPLOADED);
    expect(uploadImage).toHaveBeenCalledWith(expect.any(Buffer), 'clayloom/custom-requests');
  });

  it('rejects a text file that only claims to be a JPEG', async () => {
    const response = await publicUpload().attach('image', TEXT_BYTES, {
      filename: 'photo.jpg',
      contentType: 'image/jpeg',
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Only JPEG, PNG or WebP images are allowed' });
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('rejects a GIF', async () => {
    const response = await publicUpload().attach('image', GIF_BYTES, {
      filename: 'photo.gif',
      contentType: 'image/gif',
    });

    expect(response.status).toBe(400);
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('rejects a request with no file', async () => {
    const response = await publicUpload();

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No image uploaded' });
  });

  it('rejects a file sent under the wrong field name', async () => {
    const response = await publicUpload().attach('file', JPEG_BYTES, {
      filename: 'photo.jpg',
      contentType: 'image/jpeg',
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Invalid upload' });
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('rejects two files in one request', async () => {
    const response = await publicUpload()
      .attach('image', JPEG_BYTES, { filename: 'a.jpg', contentType: 'image/jpeg' })
      .attach('image', JPEG_BYTES, { filename: 'b.jpg', contentType: 'image/jpeg' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Invalid upload' });
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('rejects a file larger than 5 MB', async () => {
    const tooBig = Buffer.concat([JPEG_BYTES, Buffer.alloc(5 * 1024 * 1024)]);

    const response = await publicUpload().attach('image', tooBig, {
      filename: 'big.jpg',
      contentType: 'image/jpeg',
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Image is too large (5 MB at most)' });
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('hides the details when Cloudinary fails', async () => {
    const logSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(uploadImage).mockRejectedValueOnce(new Error('secret internal detail'));

    const response = await publicUpload().attach('image', JPEG_BYTES, {
      filename: 'photo.jpg',
      contentType: 'image/jpeg',
    });

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Something went wrong' });
    expect(JSON.stringify(response.body)).not.toContain('secret internal detail');
    logSpy.mockRestore();
  });
});

describe('POST /api/upload (admin)', () => {
  let token: string;

  beforeEach(async () => {
    token = await loginAsAdmin();
  });

  const adminUpload = () =>
    request(app).post('/api/upload').set('Authorization', `Bearer ${token}`);

  it('accepts a JPEG and stores it in the products folder', async () => {
    const response = await adminUpload().attach('image', JPEG_BYTES, {
      filename: 'photo.jpg',
      contentType: 'image/jpeg',
    });

    expect(response.status).toBe(201);
    expect(uploadImage).toHaveBeenCalledWith(expect.any(Buffer), 'clayloom/products');
  });

  it('rejects a text file that only claims to be a JPEG', async () => {
    const response = await adminUpload().attach('image', TEXT_BYTES, {
      filename: 'photo.jpg',
      contentType: 'image/jpeg',
    });

    expect(response.status).toBe(400);
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('rejects a request with no file', async () => {
    const response = await adminUpload();

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'No image uploaded' });
  });
});