import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { sensorService } from '../services/sensorService';
import { getSocket } from '../services/socketService';
import {
  resolveWeatherSceneFromSensor,
  WEATHER_SCENES,
  type WeatherSceneKey,
  type WeatherSceneMeta,
} from '../utils/weatherScene';
import type { EnvironmentAnalysis, SensorReading } from '../types';

interface WeatherSceneContextValue {
  autoSceneKey: WeatherSceneKey;
  activeSceneKey: WeatherSceneKey;
  scene: WeatherSceneMeta;
  manualPreviewScene: WeatherSceneKey | null;
  setManualPreviewScene: (key: WeatherSceneKey | null) => void;
  syncFromSensor: (reading: SensorReading | null, analysis?: EnvironmentAnalysis | null) => void;
}

const WeatherSceneContext = createContext<WeatherSceneContextValue | undefined>(undefined);

export const WeatherSceneProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [autoSceneKey, setAutoSceneKey] = useState<WeatherSceneKey>(() =>
    resolveWeatherSceneFromSensor(null)
  );
  const [manualPreviewScene, setManualPreviewScene] = useState<WeatherSceneKey | null>(null);

  const syncFromSensor = useCallback(
    (reading: SensorReading | null, analysis?: EnvironmentAnalysis | null) => {
      setAutoSceneKey(resolveWeatherSceneFromSensor(reading, analysis));
    },
    []
  );

  // Inisialisasi latar cuaca saat pertama kali membuka rute publik mana pun
  useEffect(() => {
    let active = true;
    sensorService
      .getDashboard()
      .then((res) => {
        if (active && res.latestReading) {
          setAutoSceneKey(resolveWeatherSceneFromSensor(res.latestReading, res.analysis));
        }
      })
      .catch(() => {});

    const socket = getSocket();
    const handleUpdate = (payload: {
      reading: SensorReading;
      analysis?: EnvironmentAnalysis | null;
    }) => {
      if (payload?.reading) {
        setAutoSceneKey(resolveWeatherSceneFromSensor(payload.reading, payload.analysis));
      }
    };

    socket.on('sensor:update', handleUpdate);
    return () => {
      active = false;
      socket.off('sensor:update', handleUpdate);
    };
  }, []);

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
