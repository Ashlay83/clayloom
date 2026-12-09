import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { Product } from '../models/product.js';
import { deleteImage } from '../utils/cloudinary.js';
import { createProduct, loginAsAdmin } from './helpers.js';

const imageOf = (publicId: string) => ({
  url: `https://res.cloudinary.com/test-cloud/image/upload/v1/${publicId}.jpg`,
  publicId,
});
const OLD = imageOf('clayloom/products/old');
const NEW = imageOf('clayloom/products/new');

describe('product images and Cloudinary cleanup', () => {
  let token: string;

  beforeEach(async () => {
    token = await loginAsAdmin();
  });

  const patch = (id: string, body: object) =>
    request(app).patch(`/api/products/${id}`).set('Authorization', `Bearer ${token}`).send(body);

  const remove = (id: string) =>
    request(app).delete(`/api/products/${id}`).set('Authorization', `Bearer ${token}`);

  describe('PATCH', () => {
    it('deletes the old file when the image is replaced', async () => {
      const product = await createProduct({ image: OLD });

      const response = await patch(product.id, { image: NEW });

      expect(response.status).toBe(200);
      expect(response.body.image.publicId).toBe(NEW.publicId);
      expect(deleteImage).toHaveBeenCalledTimes(1);
      expect(deleteImage).toHaveBeenCalledWith(OLD.publicId);
    });

    it('deletes nothing when the same image is sent again', async () => {
      const product = await createProduct({ image: OLD });

      const response = await patch(product.id, { image: OLD });

      expect(response.status).toBe(200);
      expect(deleteImage).not.toHaveBeenCalled();
    });

    it('deletes nothing when a product gets its first image', async () => {
      const product = await createProduct();

      const response = await patch(product.id, { image: NEW });

      expect(response.status).toBe(200);
      expect(response.body.image.publicId).toBe(NEW.publicId);
      expect(deleteImage).not.toHaveBeenCalled();
    });

    it('removes the image when image is null, and deletes the file', async () => {
      const product = await createProduct({ image: OLD });

      const response = await patch(product.id, { image: null });

      expect(response.status).toBe(200);
      expect(response.body.image).toBeUndefined();
      expect(deleteImage).toHaveBeenCalledWith(OLD.publicId);

      const saved = await Product.findById(product.id);
      expect(saved?.image).toBeUndefined();
    });

    it('keeps the file when another product still uses it', async () => {
      const product = await createProduct({ image: OLD });
      await createProduct({ name: 'Twin product', image: OLD });

      const response = await patch(product.id, { image: NEW });

      expect(response.status).toBe(200);
      expect(deleteImage).not.toHaveBeenCalled();
    });

    it('still succeeds when Cloudinary fails to delete the old file', async () => {
      const logSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(deleteImage).mockRejectedValueOnce(new Error('Cloudinary is down'));
      const product = await createProduct({ image: OLD });

      const response = await patch(product.id, { image: NEW });

      expect(response.status).toBe(200);
      expect(response.body.image.publicId).toBe(NEW.publicId);
      expect(logSpy).toHaveBeenCalled();
      logSpy.mockRestore();
    });
  });

  describe('DELETE', () => {
    it('deletes the product and its image file', async () => {
      const product = await createProduct({ image: OLD });

      const response = await remove(product.id);

      expect(response.status).toBe(204);
      expect(await Product.countDocuments()).toBe(0);
      expect(deleteImage).toHaveBeenCalledWith(OLD.publicId);
    });

    it('does not contact Cloudinary for a product without an image', async () => {
      const product = await createProduct();

      const response = await remove(product.id);

      expect(response.status).toBe(204);
      expect(deleteImage).not.toHaveBeenCalled();
    });

    it('keeps the file when another product uses the same image', async () => {
      const product = await createProduct({ image: OLD });
      await createProduct({ name: 'Twin product', image: OLD });

      const response = await remove(product.id);

      expect(response.status).toBe(204);
      expect(await Product.countDocuments()).toBe(1);
      expect(deleteImage).not.toHaveBeenCalled();
    });

    it('still deletes the product when Cloudinary fails', async () => {
      const logSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(deleteImage).mockRejectedValueOnce(new Error('Cloudinary is down'));
      const product = await createProduct({ image: OLD });

      const response = await remove(product.id);

      expect(response.status).toBe(204);
      expect(await Product.countDocuments()).toBe(0);
      logSpy.mockRestore();
    });

    it('returns 404 for a product that does not exist', async () => {
      const response = await remove('64b7f0f0f0f0f0f0f0f0f0f0');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'Error Product Not Found' });
    });

    it('returns 400 for an id that is not shaped like an id', async () => {
      const response = await remove('abc');

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Invalid id' });
    });
  });
});