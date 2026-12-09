import 'dotenv/config';
import mongoose from 'mongoose';
import { beforeAll, beforeEach, afterAll,vi } from 'vitest';

// Tests must never talk to the real Cloudinary
vi.mock('../utils/cloudinary.js', () => ({
  uploadImage: vi.fn(),
  deleteImage: vi.fn().mockResolvedValue(undefined),
}));

const testUri = process.env.MONGODB_URI_TEST;
if (!testUri) {
  throw new Error('MONGODB_URI_TEST is not set. Add it to backend/.env (see .env.example).');
}

// Safety: never run tests against the real database
const dbName = new URL(testUri).pathname.replace('/', '');
if (!dbName.endsWith('_test') || testUri === process.env.MONGODB_URI) {
  throw new Error(
    `Refusing to run tests: "${dbName}" does not look like a test database (its name must end with _test).`,
  );
}

// Make the rest of the app use test settings, never the real ones
process.env.MONGODB_URI = testUri;
process.env.JWT_SECRET = 'test-secret-not-for-production';
process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';

beforeAll(async () => {
  await mongoose.connect(testUri);
});

// Start every test with empty collections (the indexes stay in place)
beforeEach(async () => {
  for (const collection of Object.values(mongoose.connection.collections)) {
    await collection.deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
});