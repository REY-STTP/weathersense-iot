import { Router } from 'express';
import { z } from 'zod';
import {
  listPublicLocations,
  listAllLocations,
  createLocation,
  updateLocation,
  deleteLocation,
} from '../controllers/locationController.js';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = Router();

const nullableCoord = (min, max, label) =>
  z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
    z.number().min(min, `${label} minimal ${min}`).max(max, `${label} maksimal ${max}`).nullable()
  );

const nullableDeviceId = z.preprocess(
  (val) => (val === '' || val === null || val === undefined ? null : String(val)),
  z.string().min(1).nullable()
);

const locationSchema = z.object({
  name: z.string().trim().min(2, 'Nama lokasi minimal 2 karakter.').max(180),
  address: z.string().trim().min(4, 'Alamat atau area pemasangan minimal 4 karakter.').max(500),
  latitude: nullableCoord(-90, 90, 'Latitude').optional(),
  longitude: nullableCoord(-180, 180, 'Longitude').optional(),
  description: z.string().trim().max(1000).optional().default(''),
  deviceId: nullableDeviceId.optional(),
  isActive: z.boolean().optional().default(true),
});

router.get('/public', listPublicLocations);
router.get('/', requireAuth, requireAdmin, listAllLocations);
router.post('/', requireAuth, requireAdmin, validateBody(locationSchema), createLocation);
router.put('/:id', requireAuth, requireAdmin, validateBody(locationSchema), updateLocation);
router.delete('/:id', requireAuth, requireAdmin, deleteLocation);

export default router;
