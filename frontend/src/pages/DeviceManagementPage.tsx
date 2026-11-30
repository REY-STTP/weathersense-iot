import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Cpu,
  Edit3,
  Eye,
  Link2,
  MapPin,
  Plus,
  Power,
  Search,
  Trash2,
  Unlink,
} from 'lucide-react';
import { deviceService, type CreateDevicePayload, type UpdateDevicePayload } from '../services/deviceService';
import { locationService, type SaveLocationPayload } from '../services/locationService';
import { useToast } from '../context/ToastContext';
import {
  ConfirmModal,
  DeviceStatusBadge,
  ErrorState,
  GlassCard,
  LoadingState,
} from '../components/ui/GlassPrimitives';
import { DeviceFormModal } from '../components/devices/DeviceFormModal';
import { LocationFormModal } from '../components/devices/LocationFormModal';
import { formatIntegerID, formatRelativeTimeID } from '../utils/formatters';
import type { Device, LocationItem } from '../types';

type ActiveTab = 'locations' | 'devices';

export const DeviceManagementPage: React.FC = () => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<ActiveTab>('locations');
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Location Form Modal
  const [locFormOpen, setLocFormOpen] = useState(false);
  const [locFormMode, setLocFormMode] = useState<'create' | 'edit'>('create');
  const [editingLocation, setEditingLocation] = useState<LocationItem | null>(null);
  const [locSubmitting, setLocSubmitting] = useState(false);
  const [locServerError, setLocServerError] = useState<string | null>(null);

  // ESP32 Device Form Modal
  const [devFormOpen, setDevFormOpen] = useState(false);
  const [devFormMode, setDevFormMode] = useState<'create' | 'edit'>('create');
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [devSubmitting, setDevSubmitting] = useState(false);
  const [devServerError, setDevServerError] = useState<string | null>(null);

  // Confirm Modal
  const [confirmAction, setConfirmAction] = useState<
    | { kind: 'device'; type: 'deactivate' | 'activate' | 'delete'; device: Device }
    | { kind: 'location'; type: 'delete'; location: LocationItem }
    | null
  >(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [locRes, devRes] = await Promise.all([
        locationService.listAdmin(),
        deviceService.listAdmin(),
      ]);
      setLocations(locRes.locations);
      setDevices(devRes.devices);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data lokasi dan perangkat.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // ===== Location Handlers =====
  const openCreateLocation = () => {
    setLocFormMode('create');
    setEditingLocation(null);
    setLocServerError(null);
    setLocFormOpen(true);
  };

  const openEditLocation = (loc: LocationItem) => {
    setLocFormMode('edit');
    setEditingLocation(loc);
    setLocServerError(null);
    setLocFormOpen(true);
  };

  const handleSaveLocation = async (payload: SaveLocationPayload, editId?: string) => {
    setLocSubmitting(true);
    setLocServerError(null);
    try {
      if (locFormMode === 'create') {
        const res = await locationService.create(payload);
        showToast(
          'success',
          'Lokasi Ditambahkan',
          res.location.deviceCode
            ? `"${res.location.name}" terhubung ke ${res.location.deviceCode} dan langsung aktif di halaman User.`
            : `"${res.location.name}" berhasil disimpan.`
        );
      } else if (editId) {
        const res = await locationService.update(editId, payload);
        showToast(
          'success',
          'Lokasi Diperbarui',
          `Pengaturan lokasi "${res.location.name}" dan perangkat ESP32 berhasil disimpan.`
        );
      }
      setLocFormOpen(false);
      await fetchAll();
    } catch (err) {
      setLocServerError(err instanceof Error ? err.message : 'Gagal menyimpan lokasi.');
    } finally {
      setLocSubmitting(false);
    }
  };

  // ===== ESP32 Device Handlers =====
  const openCreateDevice = () => {
    setDevFormMode('create');
    setEditingDevice(null);
    setDevServerError(null);
    setDevFormOpen(true);
  };

  const openEditDevice = (device: Device) => {
    setDevFormMode('edit');
    setEditingDevice(device);
    setDevServerError(null);
    setDevFormOpen(true);
  };

  const handleCreateDevice = async (payload: CreateDevicePayload) => {
    setDevSubmitting(true);
    setDevServerError(null);
    try {
      const res = await deviceService.create(payload);
      setDevFormOpen(false);
      showToast(
        'success',
        'Perangkat ESP32 Ditambahkan',
        `${res.device.deviceCode} sekarang tersedia untuk dipilih pada tab Lokasi Pemantauan.`
      );
      await fetchAll();
    } catch (err) {
      setDevServerError(err instanceof Error ? err.message : 'Gagal menambahkan perangkat.');
    } finally {
      setDevSubmitting(false);
    }
  };

  const handleEditDevice = async (id: string, payload: UpdateDevicePayload) => {
    setDevSubmitting(true);
    setDevServerError(null);
    try {
      await deviceService.update(id, payload);
      setDevFormOpen(false);
      showToast('success', 'Perangkat Diperbarui', 'Data perangkat ESP32 berhasil disimpan.');
      await fetchAll();
    } catch (err) {
      setDevServerError(err instanceof Error ? err.message : 'Gagal memperbarui perangkat.');
    } finally {
      setDevSubmitting(false);
    }
  };

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    setConfirmLoading(true);
    try {
      if (confirmAction.kind === 'location') {
        await locationService.remove(confirmAction.location.id);
        showToast(
          'success',
          'Lokasi Dihapus',
          `Lokasi "${confirmAction.location.name}" dihapus. Perangkat ESP32 dilepas dan riwayat sensor tetap aman.`
        );
      } else if (confirmAction.type === 'deactivate' || confirmAction.type === 'activate') {
        const nextActive = confirmAction.type === 'activate';
        await deviceService.setActiveStatus(confirmAction.device.id, nextActive);
        showToast(
          'success',
          nextActive ? 'Perangkat Diaktifkan' : 'Perangkat Dinonaktifkan',
          nextActive
            ? `${confirmAction.device.deviceCode} kembali aktif.`
            : `${confirmAction.device.deviceCode} dinonaktifkan. Riwayat pengukuran tetap terjaga.`
        );
      } else {
        await deviceService.remove(confirmAction.device.id);
        showToast('success', 'Perangkat Dihapus', `${confirmAction.device.deviceCode} telah dihapus.`);
      }
      setConfirmAction(null);
      await fetchAll();
    } catch (err) {
      showToast(
        'error',
        'Operasi Ditolak',
        err instanceof Error ? err.message : 'Gagal memproses tindakan.'
      );
      setConfirmAction(null);
    } finally {
      setConfirmLoading(false);
    }
  };

  const q = search.trim().toLowerCase();
  const filteredLocations = locations.filter(
    (l) =>
      !q ||
      l.name.toLowerCase().includes(q) ||
      l.address.toLowerCase().includes(q) ||
      (l.deviceCode || '').toLowerCase().includes(q)
  );
  const filteredDevices = devices.filter(
    (d) =>
      !q ||
      d.deviceCode.toLowerCase().includes(q) ||
      d.name.toLowerCase().includes(q) ||
      d.locationName.toLowerCase().includes(q)
  );

  const activeLocationsCount = locations.filter((l) => l.isActive && l.deviceId).length;
  const availableDevicesCount = devices.filter((d) => d.isActive && !d.locationId).length;

  if (loading) return <LoadingState message="Memuat manajemen lokasi dan perangkat ESP32..." />;
  if (error) return <ErrorState message={error} onRetry={fetchAll} />;

  return (
    <div className="space-y-4">
      {/* KPI Summary */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <GlassCard className="p-4">
          <p className="text-xs font-semibold text-muted-glass">Lokasi Aktif (Tampil di User)</p>
          <p className="heading-navy mt-1 text-2xl">{activeLocationsCount}</p>
        </GlassCard>
        <GlassCard className="p-4">
          <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">Total Lokasi</p>
          <p className="heading-navy mt-1 text-2xl">{locations.length}</p>
        </GlassCard>
        <GlassCard className="p-4">
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            ESP32 Siap Dipilih
          </p>
          <p className="heading-navy mt-1 text-2xl">{availableDevicesCount}</p>
        </GlassCard>
        <GlassCard className="p-4">
          <p className="text-xs font-semibold text-muted-glass">Total Inventaris ESP32</p>
          <p className="heading-navy mt-1 text-2xl">{devices.length}</p>
        </GlassCard>
      </div>

      {/* Tabs + Search + Primary Action */}
      <GlassCard className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-2xl border border-white/60 bg-white/45 p-1 dark:border-white/10 dark:bg-slate-800/50">
              <button
                type="button"
                onClick={() => setActiveTab('locations')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  activeTab === 'locations'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-navy-800/75 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-white/10'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                Lokasi Pemantauan ({locations.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('devices')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  activeTab === 'devices'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-navy-800/75 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-white/10'
                }`}
              >
                <Cpu className="h-3.5 w-3.5" />
                Perangkat ESP32 ({devices.length})
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 flex-1 lg:justify-end">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  activeTab === 'locations'
                    ? 'Cari nama lokasi, alamat, atau ESP32...'
                    : 'Cari Device ID atau nama ESP32...'
                }
                className="glass-input pl-10 !py-2 text-xs sm:text-sm"
              />
            </div>

            {activeTab === 'locations' ? (
              <button type="button" onClick={openCreateLocation} className="glass-btn-primary !py-2 text-xs sm:text-sm">
                <Plus className="h-4 w-4" />
                Tambah Lokasi
              </button>
            ) : (
              <button type="button" onClick={openCreateDevice} className="glass-btn-primary !py-2 text-xs sm:text-sm">
                <Plus className="h-4 w-4" />
                Tambah ESP32
              </button>
            )}
          </div>
        </div>
      </GlassCard>

      {/* TAB 1: LOKASI PEMANTAUAN (PILIH ESP32 PER LOKASI) */}
      {activeTab === 'locations' && (
        <>
          {filteredLocations.length === 0 ? (
            <GlassCard className="flex flex-col items-center justify-center p-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                <MapPin className="h-7 w-7" />
              </div>
              <h2 className="heading-navy mt-4 text-lg">
                {locations.length === 0
                  ? 'Belum Ada Lokasi Pemantauan'
                  : 'Lokasi Tidak Ditemukan'}
              </h2>
              <p className="mt-1.5 max-w-md text-xs sm:text-sm text-muted-glass">
                {locations.length === 0
                  ? 'Halaman User saat ini masih kosong karena belum ada lokasi yang ditambahkan. Tambahkan lokasi baru lalu pilih perangkat ESP32 untuk mulai memantau cuaca.'
                  : 'Coba kata kunci pencarian lain.'}
              </p>
              {locations.length === 0 && (
                <button
                  type="button"
                  onClick={openCreateLocation}
                  className="glass-btn-primary mt-5 text-xs sm:text-sm"
                >
                  <Plus className="h-4 w-4" />
                  Tambah Lokasi & Pilih ESP32
                </button>
              )}
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredLocations.map((loc) => (
                <GlassCard key={loc.id} className="flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                          <MapPin className="h-5 w-5" />
                        </div>
                        <div>
                          <h3 className="heading-navy text-base sm:text-lg leading-tight">
                            {loc.name}
                          </h3>
                          <p className="mt-0.5 text-xs text-muted-glass">{loc.address}</p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          loc.isActive
                            ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'border-slate-400/40 bg-slate-500/15 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {loc.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </div>

                    {/* Info ESP32 yang Dipilih untuk Lokasi Ini */}
                    <div className="glass-panel mt-4 p-3.5">
                      {loc.deviceId && loc.deviceCode ? (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <Link2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <div>
                              <p className="text-xs font-bold text-navy-900 dark:text-white">
                                <span className="font-mono text-indigo-600 dark:text-indigo-300">
                                  {loc.deviceCode}
                                </span>{' '}
                                — {loc.deviceName}
                              </p>
                              <p className="text-[11px] text-muted-glass">
                                {loc.deviceSensors.join(' • ')}
                              </p>
                            </div>
                          </div>
                          {loc.deviceStatus && <DeviceStatusBadge status={loc.deviceStatus} compact />}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
                          <Unlink className="h-4 w-4 shrink-0" />
                          <span>Belum ada perangkat ESP32 yang dipilih untuk lokasi ini.</span>
                        </div>
                      )}
                    </div>

                    {loc.latitude !== null && loc.longitude !== null && (
                      <p className="mt-3 font-mono text-[11px] text-muted-glass">
                        Koordinat: {loc.latitude.toFixed(6)}, {loc.longitude.toFixed(6)}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/50 pt-3.5 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => openEditLocation(loc)}
                      className="glass-btn-primary !px-3.5 !py-2 text-xs"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit & Pilih ESP32
                    </button>
                    {loc.deviceId && (
                      <Link
                        to={`/admin/devices/${loc.deviceId}`}
                        className="glass-btn-secondary !px-3 !py-2 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Detail ESP32
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ kind: 'location', type: 'delete', location: loc })}
                      className="glass-btn-danger !px-3 !py-2 text-xs ml-auto"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 2: INVENTARIS PERANGKAT ESP32 */}
      {activeTab === 'devices' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredDevices.map((device) => (
            <GlassCard key={device.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                      <Cpu className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
                        {device.deviceCode}
                      </span>
                      <h3 className="heading-navy text-base leading-tight">{device.name}</h3>
                    </div>
                  </div>
                  <DeviceStatusBadge status={device.status} compact />
                </div>

                <div className="glass-panel mt-3.5 p-3 text-xs">
                  {device.locationId && device.locationName ? (
                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold">
                      <MapPin className="h-4 w-4 shrink-0" />
                      <span>Terpasang di: {device.locationName}</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-muted-glass">
                      <Unlink className="h-4 w-4 shrink-0" />
                      <span>Tersedia — belum dipasangkan ke lokasi pemantauan</span>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {device.sensors.map((s) => (
                    <span
                      key={s}
                      className="rounded-xl border border-white/65 bg-white/55 px-2.5 py-1 text-[11px] font-medium text-navy-800 dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-200"
                    >
                      {s}
                    </span>
                  ))}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-glass">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    Komunikasi: {formatRelativeTimeID(device.lastSeenAt)}
                  </span>
                  <span>Riwayat: {formatIntegerID(device.readingCount || 0)} data</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/50 pt-3.5 dark:border-white/10">
                <Link to={`/admin/devices/${device.id}`} className="glass-btn-secondary !px-3 !py-2 text-xs">
                  <Eye className="h-3.5 w-3.5" />
                  Detail
                </Link>
                <button
                  type="button"
                  onClick={() => openEditDevice(device)}
                  className="glass-btn-primary !px-3 !py-2 text-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit ESP32
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmAction({
                      kind: 'device',
                      type: device.isActive ? 'deactivate' : 'activate',
                      device,
                    })
                  }
                  className="glass-btn-secondary !px-3 !py-2 text-xs"
                >
                  <Power className="h-3.5 w-3.5" />
                  {device.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
                {(device.readingCount || 0) === 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmAction({ kind: 'device', type: 'delete', device })
                    }
                    className="glass-btn-danger !px-3 !py-2 text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Modal Tambah / Edit Lokasi & Pilih ESP32 */}
      <LocationFormModal
        open={locFormOpen}
        mode={locFormMode}
        initialLocation={editingLocation}
        devices={devices}
        submitting={locSubmitting}
        serverError={locServerError}
        onClose={() => setLocFormOpen(false)}
        onSubmit={handleSaveLocation}
      />

      {/* Modal Tambah / Edit Perangkat ESP32 */}
      <DeviceFormModal
        open={devFormOpen}
        mode={devFormMode}
        initialDevice={editingDevice}
        submitting={devSubmitting}
        serverError={devServerError}
        onClose={() => setDevFormOpen(false)}
        onSubmitCreate={handleCreateDevice}
        onSubmitEdit={handleEditDevice}
      />

      {/* Modal Konfirmasi */}
      <ConfirmModal
        open={Boolean(confirmAction)}
        title={
          confirmAction?.kind === 'location'
            ? `Hapus Lokasi "${confirmAction.location.name}"?`
            : confirmAction?.type === 'deactivate'
            ? `Nonaktifkan Perangkat ${confirmAction.device.deviceCode}?`
            : confirmAction?.type === 'activate'
            ? `Aktifkan Kembali ${confirmAction.device.deviceCode}?`
            : `Hapus Permanen ${confirmAction?.device.deviceCode}?`
        }
        description={
          confirmAction?.kind === 'location'
            ? `Lokasi "${confirmAction.location.name}" akan dihapus dari daftar pemantauan User. Perangkat ESP32 yang terpasang akan dilepas kembali ke daftar tersedia, dan seluruh riwayat pengukuran tetap tersimpan di database.`
            : confirmAction?.type === 'deactivate'
            ? `Perangkat ${confirmAction.device.deviceCode} tidak akan menerima data baru. Seluruh ${formatIntegerID(confirmAction.device.readingCount || 0)} riwayat pengukuran tetap aman.`
            : confirmAction?.type === 'activate'
            ? `Perangkat ${confirmAction.device.deviceCode} akan diaktifkan kembali.`
            : `Perangkat ${confirmAction?.device.deviceCode} belum memiliki riwayat pengukuran dan akan dihapus permanen.`
        }
        confirmLabel={
          confirmAction?.kind === 'location'
            ? 'Ya, Hapus Lokasi'
            : confirmAction?.type === 'deactivate'
            ? 'Ya, Nonaktifkan'
            : confirmAction?.type === 'activate'
            ? 'Ya, Aktifkan'
            : 'Ya, Hapus Permanen'
        }
        danger={confirmAction?.kind === 'location' || confirmAction?.type !== 'activate'}
        loading={confirmLoading}
        onConfirm={executeConfirmAction}
        onClose={() => setConfirmAction(null)}
      />
    </div>
  );
};
