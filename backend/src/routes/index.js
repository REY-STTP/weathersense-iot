import { Router } from 'express';
import authRoutes from './authRoutes.js';
import sensorRoutes from './sensorRoutes.js';
import deviceRoutes from './deviceRoutes.js';
import locationRoutes from './locationRoutes.js';
import settingsRoutes from './settingsRoutes.js';
import { getRepository, isDatabaseConnected } from '../models/repository.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    status: 'ok',
    service: 'WeatherSense API',
    storageDriver: getRepository().driver,
    databaseConnected: isDatabaseConnected(),
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/sensors', sensorRoutes);
router.use('/devices', deviceRoutes);
router.use('/locations', locationRoutes);
router.use('/settings', settingsRoutes);

export default router;
