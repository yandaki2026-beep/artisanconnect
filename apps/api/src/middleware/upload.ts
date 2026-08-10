import multer from 'multer';
import { env } from '../config/env';

export const uploadMemory = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_UPLOAD_BYTES,
    files: 10,
  },
});

export const singleImage = uploadMemory.single('image');
export const avatarUpload = uploadMemory.single('avatar');
export const portfolioImageUpload = uploadMemory.single('image');
export const verificationUpload = uploadMemory.array('documents', 4);
