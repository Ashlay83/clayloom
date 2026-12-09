import { Product } from '../models/product.js';
import { deleteImage } from './cloudinary.js';

// Deletes the file from Cloudinary, unless a product still uses it.
// Never throws: a leftover file is harmless, a failed request is not.
export const releaseImage = async (publicId: string): Promise<void> => {
  try {
    const stillUsed = await Product.exists({ 'image.publicId': publicId });
    if (stillUsed) return;

    await deleteImage(publicId);
  } catch (error) {
    console.error('Could not delete image', publicId, error);
  }
};