import { Router } from 'express';
import { z } from 'zod';
import { getAdminSettings, updateAdminSettings } from '../controllers/settingsController.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = Router();

const settingsSchema = z.object({
  sendIntervalSeconds: z.coerce.number().int().min(1, 'Interval minimal 1 detik.').max(3600, 'Interval maksimal 3600 detik.'),
  tempMinThreshold: z.coerce.number().min(-20).max(60),
  tempMaxThreshold: z.coerce.number().min(-10).max(80),
  humidityMinThreshold: z.coerce.number().min(0).max(95),
  humidityMaxThreshold: z.coerce.number().min(5).max(100),
  lightDarkThreshold: z.coerce.number().int().min(0).max(4000),
  lightBrightThreshold: z.coerce.number().int().min(100).max(4095),
  rainDrizzleThreshold: z.coerce.number().int().min(100).max(3800).optional().default(900),
  rainHeavyThreshold: z.coerce.number().int().min(400).max(4095).optional().default(2600),
  rainAlertEnabled: z.boolean().optional().default(true),
  notificationsEnabled: z.boolean(),
  emailAlertsEnabled: z.boolean(),
  alertEmail: z.string().trim().email('Format email notifikasi tidak valid.').or(z.literal('')).optional().default(''),
  simulationEnabled: z.boolean(),
  defaultTheme: z.enum(['light', 'dark']),
});

router.get('/', requireAuth, requireAdmin, getAdminSettings);
router.put('/', requireAuth, requireAdmin, validateBody(settingsSchema), updateAdminSettings);

export default router;

