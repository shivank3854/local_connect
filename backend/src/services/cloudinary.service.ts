import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

const isCloudinaryConfigured = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
    files: 6,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new AppError('Only JPEG, PNG, WEBP images or PDF documents are allowed.', 400));
      return;
    }
    cb(null, true);
  },
});

export const uploadBufferToCloudinary = async (
  buffer: Buffer,
  folder: string,
  mimetype: string
): Promise<{ url: string; publicId: string; storage: 'cloudinary' | 'inline-dev' }> => {
  if (!isCloudinaryConfigured) {
    if (env.isProduction) {
      throw new AppError(
        'Cloudinary media storage is not configured on the server. Please set CLOUDINARY_* environment variables.',
        503
      );
    }
    // Safe dev/test fallback: bounded base64 data URI when Cloudinary env vars are not set locally
    const base64 = buffer.toString('base64');
    return {
      url: `data:${mimetype};base64,${base64}`,
      publicId: `local-dev-${Date.now()}`,
      storage: 'inline-dev',
    };
  }

  return new Promise((resolve, reject) => {
    const resourceType = mimetype === 'application/pdf' ? 'raw' : 'image';
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `local-connect/${folder}`,
        resource_type: resourceType,
      },
      (error, result) => {
        if (error || !result) {
          reject(new AppError('Failed to upload file to Cloudinary.', 502));
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          storage: 'cloudinary',
        });
      }
    );
    stream.end(buffer);
  });
};
