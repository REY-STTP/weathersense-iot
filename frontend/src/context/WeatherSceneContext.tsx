import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { sensorService } from '../services/sensorService';
import { deviceService } from '../services/deviceService';
import { getSocket } from '../services/socketService';
import {
  resolveWeatherSceneFromSensor,
  WEATHER_SCENES,
  type WeatherSceneKey,
  type WeatherSceneMeta,
} from '../utils/weatherScene';
import type { Device, EnvironmentAnalysis, SensorReading } from '../types';

interface WeatherSceneContextValue {
  autoSceneKey: WeatherSceneKey;
  activeSceneKey: WeatherSceneKey;
  scene: WeatherSceneMeta;
  manualPreviewScene: WeatherSceneKey | null;
  setManualPreviewScene: (key: WeatherSceneKey | null) => void;
  syncFromSensor: (reading: SensorReading | null, analysis?: EnvironmentAnalysis | null) => void;
  devices: Device[];
  selectedDeviceId: string;
  setSelectedDeviceId: (id: string) => void;
  setDevices: React.Dispatch<React.SetStateAction<Device[]>>;
}

const WeatherSceneContext = createContext<WeatherSceneContextValue | undefined>(undefined);

export const WeatherSceneProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [autoSceneKey, setAutoSceneKey] = useState<WeatherSceneKey>(() =>
    resolveWeatherSceneFromSensor(null)
  );
  const [manualPreviewScene, setManualPreviewScene] = useState<WeatherSceneKey | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const selectedDeviceIdRef = useRef<string>('');

  selectedDeviceIdRef.current = selectedDeviceId;

  const syncFromSensor = useCallback(
    (reading: SensorReading | null, analysis?: EnvironmentAnalysis | null) => {
      const nextScene = resolveWeatherSceneFromSensor(reading, analysis);
      setAutoSceneKey((prev) => (prev === nextScene ? prev : nextScene));
    },
    []
  );

  const refreshPublicDevices = useCallback(() => {
    deviceService
      .listPublic()
      .then((res) => {
        setDevices(res.devices);
        setSelectedDeviceId((prev) => {
          if (res.devices.length === 0) return '';
          if (prev && res.devices.some((d) => d.id === prev)) return prev;
          return res.devices[0].id;
        });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;

    // 1 request awal yang sudah mencakup daftar perangkat & reading terbaru
    sensorService
      .getDashboard()
      .then((res) => {
        if (!active) return;
        if (res.devices?.length) setDevices(res.devices);
        if (res.activeDevice) setSelectedDeviceId((prev) => prev || res.activeDevice!.id);
        if (res.latestReading) {
          const nextScene = resolveWeatherSceneFromSensor(res.latestReading, res.analysis);
          setAutoSceneKey((prev) => (prev === nextScene ? prev : nextScene));
        }
      })
      .catch(() => {});

    const socket = getSocket();
    const handleUpdate = (payload: {
      reading: SensorReading;
      analysis?: EnvironmentAnalysis | null;
    }) => {
      if (!payload?.reading) return;
      const currentId = selectedDeviceIdRef.current;
      if (!currentId || payload.reading.deviceId === currentId) {
        const nextScene = resolveWeatherSceneFromSensor(payload.reading, payload.analysis);
        setAutoSceneKey((prev) => (prev === nextScene ? prev : nextScene));
      }
    };

    const handleDeviceUpdated = (event?: { action?: string }) => {
      if (event?.action === 'heartbeat') return;
      refreshPublicDevices();
    };

    socket.on('sensor:update', handleUpdate);
    socket.on('device:updated', handleDeviceUpdated);
    return () => {
      active = false;
      socket.off('sensor:update', handleUpdate);
      socket.off('device:updated', handleDeviceUpdated);
    };
  }, [refreshPublicDevices]);

  const activeSceneKey = manualPreviewScene ?? autoSceneKey;
  const scene = WEATHER_SCENES[activeSceneKey];

  return (
    <WeatherSceneContext.Provider
      value={{
        autoSceneKey,
        activeSceneKey,
        scene,
        manualPreviewScene,
        setManualPreviewScene,
        syncFromSensor,
        devices,
        selectedDeviceId,
        setSelectedDeviceId,
        setDevices,
      }}
    >
      {children}
    </WeatherSceneContext.Provider>
  );
};

export function useWeatherScene() {
  const ctx = useContext(WeatherSceneContext);
  if (!ctx) throw new Error('useWeatherScene harus digunakan di dalam WeatherSceneProvider');
  return ctx;
}
