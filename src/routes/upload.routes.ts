import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import os from 'os';
import { authenticate } from '../middleware/auth';
import { uploadImage } from '../controllers/upload.controller';

const router = Router();

// Store uploads in the OS temp dir — we delete them right after Cloudinary upload
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, os.tmpdir()),
  filename:    (_req, file, cb) => {
    const ext  = path.extname(file.originalname) || '.jpg';
    const name = `fitos_${Date.now()}${ext}`;
    cb(null, name);
  },
});

const fileFilter = (
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG, PNG, WEBP, and HEIC images are allowed'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB cap
});

// POST /api/v1/upload
// Auth required (any role) — clients and trainers can both upload
router.post('/', authenticate, upload.single('image'), uploadImage);

export default router;
