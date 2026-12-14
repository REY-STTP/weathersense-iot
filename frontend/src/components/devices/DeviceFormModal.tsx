import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Cpu, Info, MapPin, Plus, X } from 'lucide-react';
import type { Device, DeviceStatus } from '../../types';
import type { CreateDevicePayload, UpdateDevicePayload } from '../../services/deviceService';

const DEFAULT_SENSORS = [
  'DHT11 (Suhu & Kelembapan Udara)',
  'LDR GL5528 (Intensitas Cahaya ADC)',
  'Raindrop MH-RD (Deteksi Hujan ADC)',
];

interface DeviceFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialDevice?: Device | null;
  submitting: boolean;
  serverError?: string | null;
  onClose: () => void;
  onSubmitCreate: (payload: CreateDevicePayload) => Promise<void>;
  onSubmitEdit: (id: string, payload: UpdateDevicePayload) => Promise<void>;
}

export const DeviceFormModal: React.FC<DeviceFormModalProps> = ({
  open,
  mode,
  initialDevice,
  submitting,
  serverError,
  onClose,
  onSubmitCreate,
  onSubmitEdit,
}) => {
  const [deviceCode, setDeviceCode] = useState('');
  const [name, setName] = useState('');
  const [locationName, setLocationName] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [description, setDescription] = useState('');
  const [sensors, setSensors] = useState<string[]>(DEFAULT_SENSORS);
  const [customSensor, setCustomSensor] = useState('');
  const [status, setStatus] = useState<DeviceStatus>('online');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setValidationError(null);
    if (mode === 'edit' && initialDevice) {
      setDeviceCode(initialDevice.deviceCode);
      setName(initialDevice.name);
      setLocationName(initialDevice.locationName);
      setAddress(initialDevice.address);
      setLatitude(initialDevice.latitude !== null ? String(initialDevice.latitude) : '');
      setLongitude(initialDevice.longitude !== null ? String(initialDevice.longitude) : '');
      setDescription(initialDevice.description || '');
      setSensors(initialDevice.sensors.length > 0 ? initialDevice.sensors : DEFAULT_SENSORS);
      setStatus(initialDevice.status);
    } else {
      setDeviceCode('');
      setName('');
      setLocationName('');
      setAddress('');
      setLatitude('');
      setLongitude('');
      setDescription('');
      setSensors(DEFAULT_SENSORS);
      setStatus('offline');
    }
    setCustomSensor('');
  }, [open, mode, initialDevice]);

  const toggleSensor = (sensorName: string) => {
    setSensors((prev) =>
      prev.includes(sensorName) ? prev.filter((s) => s !== sensorName) : [...prev, sensorName]
    );
  };

  const addCustomSensor = () => {
    const trimmed = customSensor.trim();
    if (!trimmed) return;
    if (!sensors.includes(trimmed)) {
      setSensors((prev) => [...prev, trimmed]);
    }
    setCustomSensor('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (mode === 'create') {
      if (!/^[A-Za-z0-9_-]{3,64}$/.test(deviceCode.trim())) {
        setValidationError('Device ID minimal 3 karakter dan hanya boleh huruf, angka, "-" atau "_".');
        return;
      }
    }
    if (name.trim().length < 3) {
      setValidationError('Nama perangkat minimal 3 karakter.');
      return;
    }
    if (sensors.length === 0) {
      setValidationError('Minimal pilih atau tambahkan satu jenis sensor.');
      return;
    }

    let parsedLat: number | null = null;
    let parsedLng: number | null = null;
    if (latitude.trim() !== '') {
      parsedLat = Number(latitude);
      if (Number.isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90) {
        setValidationError('Latitude harus berupa angka antara -90 sampai 90.');
        return;
      }
    }
    if (longitude.trim() !== '') {
      parsedLng = Number(longitude);
      if (Number.isNaN(parsedLng) || parsedLng < -180 || parsedLng > 180) {
        setValidationError('Longitude harus berupa angka antara -180 sampai 180.');
        return;
      }
    }

    const basePayload: UpdateDevicePayload = {
      name: name.trim(),
      locationName: locationName.trim(),
      address: address.trim(),
      latitude: parsedLat,
      longitude: parsedLng,
      description: description.trim(),
      sensors,
      status,
      isActive: status !== 'inactive',
    };

    if (mode === 'create') {
      await onSubmitCreate({
        deviceCode: deviceCode.trim().toUpperCase(),
        ...basePayload,
      });
    } else if (initialDevice) {
      await onSubmitEdit(initialDevice.id, basePayload);
    }
  };

  const displayError = validationError || serverError;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-navy-950/50 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            className="relative z-10 my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[28px] border border-white/30 bg-slate-950/80 p-5 sm:p-7 text-white shadow-2xl backdrop-blur-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/50 pb-4 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-md"
                  style={{ background: 'linear-gradient(135deg, #5c6cf6, #3b9ef6)' }}
                >
                  <Cpu className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="heading-navy text-lg sm:text-xl">
                    {mode === 'create' ? 'Tambah Perangkat IoT Baru' : `Edit Perangkat ${initialDevice?.deviceCode}`}
                  </h2>
                  <p className="text-xs text-muted-glass">
                    Kelola identitas perangkat ESP32, lokasi pemasangan sensor, dan status operasional.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup form perangkat"
                className="rounded-xl p-2 text-slate-400 hover:bg-white/50 hover:text-navy-900 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {mode === 'edit' && (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-indigo-400/35 bg-indigo-500/10 p-3.5 text-xs text-navy-800 dark:text-indigo-100">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-300" />
                <span>
                  Perubahan lokasi pemasangan akan disimpan ke database dan dicatat pada log kejadian perangkat.{' '}
                  <strong>Seluruh data historis pengukuran tetap utuh dan tidak akan terhapus.</strong>
                </span>
              </div>
            )}

            {displayError && (
              <div className="mt-4 rounded-2xl border border-rose-400/50 bg-rose-500/15 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-200">
                {displayError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                    Device ID *
                  </label>
                  <input
                    type="text"
                    value={deviceCode}
                    disabled={mode === 'edit'}
                    onChange={(e) => setDeviceCode(e.target.value)}
                    placeholder="Contoh: WEATHER-003"
                    className="glass-input font-mono uppercase disabled:opacity-60"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                    Nama Perangkat *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Stasiun Cuaca Rooftop Lab"
                    className="glass-input"
                    required
                  />
                </div>
              </div>

              {/* Section Lokasi Pemasangan (Opsional saat registrasi hardware ESP32) */}
              <div className="glass-panel space-y-4 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    <MapPin className="h-4 w-4" />
                    Catatan Lokasi (Opsional — Diatur di Tab Lokasi)
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                    Nama Lokasi Pemasangan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    placeholder="Biarkan kosong jika akan dipilih saat Tambah Lokasi"
                    className="glass-input"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                    Alamat atau Area Pemasangan (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Opsional — diisi otomatis saat dipasangkan ke Lokasi"
                    className="glass-input"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                      Latitude (Opsional)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      placeholder="-6.973316"
                      className="glass-input font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                      Longitude (Opsional)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      placeholder="107.630348"
                      className="glass-input font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Sensor & Status */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                    Status Perangkat
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as DeviceStatus)}
                    className="glass-select w-full"
                  >
                    <option value="online">Aktif / Online</option>
                    <option value="offline">Offline</option>
                    <option value="maintenance">Pemeliharaan</option>
                    <option value="inactive">Nonaktif (Riwayat tetap disimpan)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                    Keterangan Perangkat
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="ESP32 DevKit V1 + pelindung radiasi surya"
                    className="glass-input"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                  Jenis Sensor yang Digunakan *
                </label>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set([...DEFAULT_SENSORS, ...sensors])).map((sensor) => {
                    const active = sensors.includes(sensor);
                    return (
                      <button
                        key={sensor}
                        type="button"
                        onClick={() => toggleSensor(sensor)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                          active
                            ? 'border-indigo-500 bg-indigo-600 text-white shadow'
                            : 'border-white/70 bg-white/45 text-navy-800 hover:bg-white/75 dark:border-white/15 dark:bg-slate-800/50 dark:text-slate-300'
                        }`}
                      >
                        {sensor}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={customSensor}
                    onChange={(e) => setCustomSensor(e.target.value)}
                    placeholder="Tambah sensor lain (opsional)..."
                    className="glass-input !py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={addCustomSensor}
                    className="glass-btn-secondary shrink-0 !px-3.5 !py-2 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambah
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-white/50 pt-4 dark:border-white/10">
                <button type="button" onClick={onClose} disabled={submitting} className="glass-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="glass-btn-primary">
                  {submitting
                    ? 'Menyimpan...'
                    : mode === 'create'
                    ? 'Simpan Perangkat Baru'
                    : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

