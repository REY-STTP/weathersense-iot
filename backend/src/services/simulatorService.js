import { getRepository } from '../models/repository.js';
import { classifyLight, classifyEnvironmentPoint, analyzeEnvironment } from './analysisService.js';

let timerHandle = null;
let ioRef = null;
const lastRealIngestAt = new Map();

export function markRealDeviceIngest(deviceId) {
  lastRealIngestAt.set(deviceId, Date.now());
}

export function isDeviceReceivingRealData(deviceId) {
  const ts = lastRealIngestAt.get(deviceId);
  if (!ts) return false;
  return Date.now() - ts < 60_000; // 60 detik terakhir menerima data asli ESP32
}

async function generateSimulatedTick() {
  try {
    const repo = getRepository();
    const settings = await repo.getSettings();
    if (!settings.simulationEnabled) return;

    const devices = await repo.listDevices({ includeInactive: false });
    const activeDevices = devices.filter((d) => d.isActive && d.status !== 'maintenance');

    const now = new Date();
    const hour = now.getHours() + now.getMinutes() / 60;
    const solarWave = Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI));

    for (const dev of activeDevices) {
      // Jangan timpa perangkat yang sedang aktif mengirim data asli dari ESP32
      if (isDeviceReceivingRealData(dev.id)) continue;

      const latest = await repo.getLatestReading(dev.id);
      const baseTemp = latest ? latest.temperature : 26.5 + solarWave * 4.5;
      const baseHum = latest ? latest.humidity : 76 - solarWave * 15;
      const baseLight = latest ? latest.lightRaw : Math.round(350 + solarWave * 2800);

      const targetTemp = 24.4 + solarWave * 7.2 + (dev.deviceCode === 'WEATHER-002' ? 1.3 : 0);
      const targetHum = 81 - solarWave * 20 + (dev.deviceCode === 'WEATHER-002' ? 5.0 : 0);
      const targetLight = 280 + solarWave * 3150;

      const temperature = Number(
        Math.min(
          42,
          Math.max(16, baseTemp + (targetTemp - baseTemp) * 0.14 + (Math.random() - 0.5) * 0.45)
        ).toFixed(1)
      );

      const humidity = Number(
        Math.min(
          97,
          Math.max(32, baseHum + (targetHum - baseHum) * 0.14 + (Math.random() - 0.5) * 1.4)
        ).toFixed(1)
      );

      const lightRaw = Math.round(
        Math.min(
          4095,
          Math.max(80, baseLight + (targetLight - baseLight) * 0.18 + (Math.random() - 0.5) * 140)
        )
      );

      const { lightPercent, lightCategory } = classifyLight(lightRaw, settings);
      const environmentCondition = classifyEnvironmentPoint(temperature, humidity, lightRaw, settings);

      const inserted = await repo.insertReading({
        deviceId: dev.id,
        temperature,
        humidity,
        lightRaw,
        lightPercent,
        lightCategory,
        environmentCondition,
        isSimulated: true,
      });

      await repo.touchDeviceSeen(dev.id, 'online');

      const recentRes = await repo.getReadings({ deviceId: dev.id, rangeHours: 2, limit: 40, order: 'ASC' });
      const analysis = analyzeEnvironment(inserted, recentRes.readings, settings);

      if (ioRef) {
        ioRef.emit('sensor:update', {
          reading: inserted,
          device: await repo.getDeviceById(dev.id),
          analysis,
        });
      }
    }
  } catch (err) {
    console.error('[Simulator] Gagal memproses tick simulasi:', err.message);
  }
}

export async function startSimulator(io) {
  ioRef = io;
  await restartSimulatorSchedule();
}

export async function restartSimulatorSchedule() {
  if (timerHandle) {
    clearInterval(timerHandle);
    timerHandle = null;
  }

  const repo = getRepository();
  const settings = await repo.getSettings();
  if (!settings.simulationEnabled) {
    console.log('[Simulator] Mode simulasi dinonaktifkan melalui pengaturan sistem.');
    return;
  }

  const intervalMs = Math.max(3000, Number(settings.sendIntervalSeconds || 5) * 1000);
  timerHandle = setInterval(generateSimulatedTick, intervalMs);
  console.log(`[Simulator] Generator data simulasi aktif setiap ${intervalMs / 1000} detik (berlabel Data Simulasi).`);
}

export function stopSimulator() {
  if (timerHandle) {
    clearInterval(timerHandle);
    timerHandle = null;
  }
}

