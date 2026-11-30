import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Cpu, MapPin, Radio, WifiOff, X } from 'lucide-react';
import { formatRelativeTimeID } from '../../utils/formatters';
import type { Device, LocationItem } from '../../types';
import type { SaveLocationPayload } from '../../services/locationService';

interface LocationFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialLocation?: LocationItem | null;
  preselectedDeviceId?: string | null;
  devices: Device[];
  submitting: boolean;
  serverError?: string | null;
  onClose: () => void;
  onSubmit: (payload: SaveLocationPayload, editId?: string) => Promise<void>;
}

/**
 * Form Tambah / Edit Lokasi minimalis — hanya Nama Lokasi, Alamat singkat,
 * dan daftar ESP32 yang benar-benar sedang terhubung (live online).
 */
export const LocationFormModal: React.FC<LocationFormModalProps> = ({
  open,
  mode,
  initialLocation,
  preselectedDeviceId,
  devices,
  submitting,
  serverError,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [deviceId, setDeviceId] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Hanya tampilkan ESP32 yang sedang terhubung (isConnected) dan belum terpakai lokasi lain,
  // atau ESP32 yang saat ini sedang terpasang pada lokasi yang sedang diedit.
  const selectableDevices = devices.filter((d) => {
    if (!d.isActive) return false;
    const isCurrentOfLocation = Boolean(initialLocation?.id && d.locationId === initialLocation.id);
    if (isCurrentOfLocation) return true;
    return Boolean(d.isConnected) && !d.locationId;
  });

  useEffect(() => {
    if (!open) return;
    setValidationError(null);
    if (mode === 'edit' && initialLocation) {
      setName(initialLocation.name);
      setAddress(initialLocation.address);
      setDeviceId(initialLocation.deviceId || '');
    } else {
      setName('');
      setAddress('');
      setDeviceId(preselectedDeviceId || '');
    }
  }, [open, mode, initialLocation, preselectedDeviceId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (name.trim().length < 2) {
      setValidationError('Nama lokasi minimal 2 karakter.');
      return;
    }

    if (!deviceId) {
      setValidationError('Pilih perangkat ESP32 yang sedang terhubung untuk lokasi ini.');
      return;
    }

    await onSubmit(
      {
        name: name.trim(),
        address: address.trim() || name.trim(),
        latitude: initialLocation?.latitude ?? null,
        longitude: initialLocation?.longitude ?? null,
        description: initialLocation?.description ?? '',
        deviceId,
        isActive: true,
      },
      initialLocation?.id
    );
  };

  const displayError = validationError || serverError;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className="relative z-10 my-auto w-full max-w-md rounded-[28px] border border-white/30 bg-slate-950/80 p-6 text-white shadow-2xl backdrop-blur-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-sky-200">
                  <MapPin className="h-4 w-4" />
                </div>
                <h2 className="text-base font-semibold sf-display text-white">
                  {mode === 'create' ? 'Tambah Lokasi' : 'Ubah Lokasi'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup form"
                className="rounded-full p-1.5 text-white/70 hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {displayError && (
              <div className="mt-4 rounded-2xl border border-rose-400/40 bg-rose-500/20 px-3.5 py-2.5 text-xs font-medium text-rose-100">
                {displayError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-white/85">
                  Nama Lokasi
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Rooftop Gedung A"
                  className="w-full rounded-2xl border border-white/25 bg-white/15 px-4 py-2.5 text-sm text-white placeholder:text-white/45 focus:border-white/55 focus:bg-white/20 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-white/85">
                  Alamat / Area <span className="font-normal text-white/50">(opsional)</span>
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Contoh: Area Lab IoT Lantai 3"
                  className="w-full rounded-2xl border border-white/25 bg-white/15 px-4 py-2.5 text-sm text-white placeholder:text-white/45 focus:border-white/55 focus:bg-white/20 focus:outline-none"
                />
              </div>

              {/* Daftar ESP32 yang Sedang Terhubung */}
              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white/85">
                    <Cpu className="h-3.5 w-3.5 text-sky-200" />
                    Perangkat ESP32 Terhubung
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                    <Radio className="h-3 w-3 animate-pulse" />
                    {selectableDevices.filter((d) => d.isConnected).length} online
                  </span>
                </div>

                {selectableDevices.length === 0 ? (
                  <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/25 bg-white/5 px-4 py-6 text-center">
                    <WifiOff className="h-6 w-6 text-white/45" />
                    <p className="mt-2 text-xs font-semibold text-white/85">
                      Belum ada ESP32 yang terhubung
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-white/60">
                      Nyalakan ESP32 dan hubungkan ke server. Perangkat akan muncul otomatis di sini begitu mengirim sinyal.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
                    {selectableDevices.map((dev) => {
                      const selected = deviceId === dev.id;
                      return (
                        <button
                          key={dev.id}
                          type="button"
                          onClick={() => setDeviceId(dev.id)}
                          className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                            selected
                              ? 'border-sky-300/75 bg-sky-400/20 text-white shadow'
                              : 'border-white/20 bg-white/10 text-white/90 hover:border-white/40 hover:bg-white/15'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                                dev.isConnected
                                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                                  : 'bg-slate-400'
                              }`}
                            />
                            <div className="min-w-0">
                              <p className="truncate font-mono text-xs font-bold text-white">
                                {dev.deviceCode}
                              </p>
                              <p className="truncate text-[11px] text-white/65">
                                {dev.isConnected
                                  ? `Terhubung • ${formatRelativeTimeID(dev.lastSeenAt)}`
                                  : 'Terpasang (saat ini offline)'}
                              </p>
                            </div>
                          </div>
                          {selected ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-300" />
                          ) : (
                            <span className="shrink-0 rounded-full border border-white/25 px-2.5 py-0.5 text-[10px] font-semibold">
                              Pilih
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-white/15 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting || selectableDevices.length === 0}
                  className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-navy-900 shadow-lg hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
