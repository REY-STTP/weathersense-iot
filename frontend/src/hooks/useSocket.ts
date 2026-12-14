import { useEffect, useRef, useState } from 'react';
import { getSocket } from '../services/socketService';
import type { Device, EnvironmentAnalysis, SensorReading } from '../types';

export interface SensorUpdateEvent {
  reading: SensorReading;
  device: Device;
  analysis: EnvironmentAnalysis | null;
  alerts?: string[];
}

export interface DeviceUpdateEvent {
  action: string;
  device?: Device;
  deviceId?: string;
}

export function useSocket(handlers?: {
  onSensorUpdate?: (payload: SensorUpdateEvent) => void;
  onDeviceUpdated?: (payload: DeviceUpdateEvent) => void;
}) {
  const [connected, setConnected] = useState<boolean>(() => getSocket().connected);
  const sensorHandlerRef = useRef(handlers?.onSensorUpdate);
  const deviceHandlerRef = useRef(handlers?.onDeviceUpdated);

  sensorHandlerRef.current = handlers?.onSensorUpdate;
  deviceHandlerRef.current = handlers?.onDeviceUpdated;

  useEffect(() => {
    const socket = getSocket();

    const handleConnect = () => setConnected(true);
    const handleDisconnect = () => setConnected(false);
    const handleSensor = (payload: SensorUpdateEvent) => {
      sensorHandlerRef.current?.(payload);
    };
    const handleDevice = (payload: DeviceUpdateEvent) => {
      deviceHandlerRef.current?.(payload);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('sensor:update', handleSensor);
    socket.on('device:updated', handleDevice);

    setConnected(socket.connected);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('sensor:update', handleSensor);
      socket.off('device:updated', handleDevice);
    };
  }, []);

  return { connected };
}
