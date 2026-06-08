import { Response, NextFunction } from 'express';
import { cloudinary } from '../config/cloudinary';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../types';
import * as fs from 'fs';

export const uploadImage = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.file) {
      sendError(res, 'No image file provided');
      return;
    }

    // Upload to Cloudinary from the temp file path
    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: 'fitos/meals',
      transformation: [
        { width: 1200, height: 1200, crop: 'limit' },
        { quality: 'auto:good' },
        { fetch_format: 'auto' },
      ],
    });

    // Clean up temp file
    fs.unlink(req.file.path, () => {});

    sendSuccess(res, 'Image uploaded', { url: result.secure_url }, 201);
  } catch (err) {
    // Clean up temp file on error too
    if (req.file?.path) fs.unlink(req.file.path, () => {});
    next(err);
  }
};
