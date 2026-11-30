import { useEffect, useState } from 'react';
import { getSocket } from '../services/socketService';
import type { Device, EnvironmentAnalysis, SensorReading } from '../types';

export interface SensorUpdateEvent {
  reading: SensorReading;
  device: Device;
  analysis: EnvironmentAnalysis | null;
  alerts?: string[];
}

export function useSocket(handlers?: {
  onSensorUpdate?: (payload: SensorUpdateEvent) => void;
  onDeviceUpdated?: (payload: { action: string; device?: Device; deviceId?: string }) => void;
}) {
  const [connected, setConnected] = useState<boolean>(() => getSocket().connected);

  useEffect(() => {
    const socket = getSocket();

    const handleConnect = () => setConnected(true);
    const handleDisconnect = () => setConnected(false);

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    if (handlers?.onSensorUpdate) {
      socket.on('sensor:update', handlers.onSensorUpdate);
    }
    if (handlers?.onDeviceUpdated) {
      socket.on('device:updated', handlers.onDeviceUpdated);
    }

    setConnected(socket.connected);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      if (handlers?.onSensorUpdate) {
        socket.off('sensor:update', handlers.onSensorUpdate);
      }
      if (handlers?.onDeviceUpdated) {
        socket.off('device:updated', handlers.onDeviceUpdated);
      }
    };
  }, [handlers?.onSensorUpdate, handlers?.onDeviceUpdated]);

  return { connected };
}

