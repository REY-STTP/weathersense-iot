import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Cpu, Info, MapPin, X } from 'lucide-react';
import type { Device, LocationItem } from '../../types';
import type { SaveLocationPayload } from '../../services/locationService';

interface LocationFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialLocation?: LocationItem | null;
  devices: Device[];
  submitting: boolean;
  serverError?: string | null;
  onClose: () => void;
  onSubmit: (payload: SaveLocationPayload, editId?: string) => Promise<void>;
}

export const LocationFormModal: React.FC<LocationFormModalProps> = ({
  open,
  mode,
  initialLocation,
  devices,
  submitting,
  serverError,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [description, setDescription] = useState('');
  const [deviceId, setDeviceId] = useState<string>('');
  const [isActive, setIsActive] = useState<boolean>(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setValidationError(null);
    if (mode === 'edit' && initialLocation) {
      setName(initialLocation.name);
      setAddress(initialLocation.address);
      setLatitude(initialLocation.latitude !== null ? String(initialLocation.latitude) : '');
      setLongitude(initialLocation.longitude !== null ? String(initialLocation.longitude) : '');
      setDescription(initialLocation.description || '');
      setDeviceId(initialLocation.deviceId || '');
      setIsActive(initialLocation.isActive);
    } else {
      setName('');
      setAddress('');
      setLatitude('');
      setLongitude('');
      setDescription('');
      const firstAvailable = devices.find((d) => d.isActive && !d.locationId);
      setDeviceId(firstAvailable?.id || '');
      setIsActive(true);
    }
  }, [open, mode, initialLocation, devices]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (name.trim().length < 2) {
      setValidationError('Nama lokasi minimal 2 karakter.');
      return;
    }
    if (address.trim().length < 4) {
      setValidationError('Alamat atau area pemasangan wajib diisi.');
      return;
    }

    let parsedLat: number | null = null;
    let parsedLng: number | null = null;
    if (latitude.trim() !== '') {
      parsedLat = Number(latitude);
      if (Number.isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90) {
        setValidationError('Latitude harus antara -90 sampai 90.');
        return;
      }
    }
    if (longitude.trim() !== '') {
      parsedLng = Number(longitude);
      if (Number.isNaN(parsedLng) || parsedLng < -180 || parsedLng > 180) {
        setValidationError('Longitude harus antara -180 sampai 180.');
        return;
      }
    }

    await onSubmit(
      {
        name: name.trim(),
        address: address.trim(),
        latitude: parsedLat,
        longitude: parsedLng,
        description: description.trim(),
        deviceId: deviceId || null,
        isActive,
      },
      initialLocation?.id
    );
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
            className="glass-card-strong relative z-10 my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto p-5 sm:p-7"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/50 pb-4 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-md"
                  style={{ background: 'linear-gradient(135deg, #5c6cf6, #3b9ef6)' }}
                >
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="heading-navy text-lg sm:text-xl">
                    {mode === 'create' ? 'Tambah Lokasi Pemantauan Baru' : `Edit Lokasi: ${initialLocation?.name}`}
                  </h2>
                  <p className="text-xs text-muted-glass">
                    Tentukan lokasi pemasangan dan pilih perangkat ESP32 yang memantau lokasi ini.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup form lokasi"
                className="rounded-xl p-2 text-slate-400 hover:bg-white/50 hover:text-navy-900 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {displayError && (
              <div className="mt-4 rounded-2xl border border-rose-400/50 bg-rose-500/15 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-200">
                {displayError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                  Nama Lokasi Pemantauan *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Taman Riset Fakultas Teknik"
                  className="glass-input"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                  Alamat / Area Pemasangan *
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Jl. Telekomunikasi No. 1, Gedung Lab IoT Lantai Rooftop"
                  className="glass-input"
                  required
                />
              </div>

              {/* Pemilih Perangkat ESP32 untuk Lokasi Ini */}
              <div className="glass-panel space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    <Cpu className="h-4 w-4" />
                    Pilih Perangkat ESP32 untuk Lokasi Ini
                  </div>
                  <span className="text-[11px] text-muted-glass">
                    {devices.filter((d) => d.isActive && (!d.locationId || d.locationId === initialLocation?.id)).length}{' '}
                    unit tersedia
                  </span>
                </div>

                <select
                  aria-label="Pilih perangkat ESP32"
                  value={deviceId}
                  onChange={(e) => setDeviceId(e.target.value)}
                  className="glass-select w-full font-medium"
                >
                  <option value="">— Belum memilih ESP32 (Tersimpan sebagai draf lokasi) —</option>
                  {devices
                    .filter((d) => d.isActive)
                    .map((dev) => {
                      const usedElsewhere = Boolean(
                        dev.locationId && dev.locationId !== initialLocation?.id
                      );
                      return (
                        <option key={dev.id} value={dev.id} disabled={usedElsewhere}>
                          {dev.deviceCode} — {dev.name}
                          {usedElsewhere
                            ? ` (Terpasang di ${dev.locationName})`
                            : dev.locationId === initialLocation?.id
                            ? ' (Terpasang saat ini)'
                            : ' (Tersedia)'}
                        </option>
                      );
                    })}
                </select>

                {/* Kartu Ringkas ESP32 Terpilih */}
                {deviceId && (() => {
                  const chosen = devices.find((d) => d.id === deviceId);
                  if (!chosen) return null;
                  return (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-3 text-xs">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
                      <div className="min-w-0">
                        <p className="font-bold text-navy-900 dark:text-white">
                          {chosen.deviceCode} • {chosen.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-glass">
                          Sensor: {chosen.sensors.join(', ')}
                        </p>
                      </div>
                    </div>
                  );
                })()}

                <p className="flex items-start gap-1.5 text-[11px] text-muted-glass">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" />
                  <span>
                    Lokasi aktif yang sudah dipasangkan dengan ESP32 akan langsung muncul pada halaman pemantauan User. Mengganti ESP32 tidak menghapus riwayat data sensor.
                  </span>
                </p>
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

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                  Keterangan Lokasi (Opsional)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Area terbuka dengan pelindung radiasi surya"
                  className="glass-input"
                />
              </div>

              <label className="glass-panel flex cursor-pointer items-center justify-between gap-3 p-3.5">
                <div>
                  <p className="text-xs font-bold text-navy-900 dark:text-white">
                    Aktifkan Lokasi di Halaman User
                  </p>
                  <p className="text-[11px] text-muted-glass">
                    Jika nonaktif, lokasi ini disembunyikan dari pengunjung publik.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-5 w-5 rounded border-indigo-300 text-indigo-600"
                />
              </label>

              <div className="flex items-center justify-end gap-3 border-t border-white/50 pt-4 dark:border-white/10">
                <button type="button" onClick={onClose} disabled={submitting} className="glass-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={submitting} className="glass-btn-primary">
                  {submitting
                    ? 'Menyimpan...'
                    : mode === 'create'
                    ? 'Simpan Lokasi'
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
