import { Router } from 'express';
import { z } from 'zod';
import {
  loginAdmin,
  getCurrentAdmin,
  updateAdminProfile,
  updateAdminPassword,
  requestPasswordReset,
} from '../controllers/authController.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = Router();

const loginSchema = z
  .object({
    username: z.string().trim().min(1, 'Username wajib diisi.').optional(),
    email: z.string().trim().min(1).optional(),
    password: z.string().min(1, 'Kata sandi wajib diisi.'),
    rememberMe: z.boolean().optional(),
  })
  .refine((data) => Boolean(data.username || data.email), {
    message: 'Username wajib diisi.',
    path: ['username'],
  });

const profileSchema = z.object({
  fullName: z.string().min(2, 'Nama lengkap minimal 2 karakter.').max(120),
  email: z.string().email('Format alamat email tidak valid.'),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Kata sandi saat ini wajib diisi.'),
  newPassword: z.string().min(8, 'Kata sandi baru minimal 8 karakter.').max(100),
});

const forgotSchema = z.object({
  email: z.string().email('Masukkan alamat email Admin yang valid.'),
});

router.post('/login', validateBody(loginSchema), loginAdmin);
router.post('/forgot-password', validateBody(forgotSchema), requestPasswordReset);
router.get('/me', requireAuth, requireAdmin, getCurrentAdmin);
router.put('/profile', requireAuth, requireAdmin, validateBody(profileSchema), updateAdminProfile);
router.put('/password', requireAuth, requireAdmin, validateBody(passwordSchema), updateAdminPassword);

export default router;

