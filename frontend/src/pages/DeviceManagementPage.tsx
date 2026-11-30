import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Cpu,
  Edit3,
  Eye,
  LayoutGrid,
  MapPin,
  Plus,
  Power,
  Search,
  Table2,
  Trash2,
} from 'lucide-react';
import { deviceService, type CreateDevicePayload, type UpdateDevicePayload } from '../services/deviceService';
import { useToast } from '../context/ToastContext';
import {
  ConfirmModal,
  DeviceStatusBadge,
  ErrorState,
  GlassCard,
  LoadingState,
} from '../components/ui/GlassPrimitives';
import { DeviceFormModal } from '../components/devices/DeviceFormModal';
import { formatIntegerID, formatRelativeTimeID } from '../utils/formatters';
import type { Device } from '../types';

export const DeviceManagementPage: React.FC = () => {
  const { showToast } = useToast();
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  // Form modal
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formServerError, setFormServerError] = useState<string | null>(null);

  // Confirm status toggle / delete modal
  const [confirmAction, setConfirmAction] = useState<{
    type: 'deactivate' | 'activate' | 'delete';
    device: Device;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const fetchDevices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await deviceService.listAdmin();
      setDevices(res.devices);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar perangkat.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDevices();
  }, [fetchDevices]);

  const openCreateModal = () => {
    setFormMode('create');
    setEditingDevice(null);
    setFormServerError(null);
    setFormOpen(true);
  };

  const openEditModal = (device: Device) => {
    setFormMode('edit');
    setEditingDevice(device);
    setFormServerError(null);
    setFormOpen(true);
  };

  const handleCreate = async (payload: CreateDevicePayload) => {
    setFormSubmitting(true);
    setFormServerError(null);
    try {
      const res = await deviceService.create(payload);
      setDevices((prev) => [res.device, ...prev]);
      setFormOpen(false);
      showToast(
        'success',
        'Perangkat Ditambahkan',
        `${res.device.deviceCode} (${res.device.locationName}) berhasil didaftarkan.`
      );
    } catch (err) {
      setFormServerError(err instanceof Error ? err.message : 'Gagal menambahkan perangkat.');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleEdit = async (id: string, payload: UpdateDevicePayload) => {
    setFormSubmitting(true);
    setFormServerError(null);
    try {
      const res = await deviceService.update(id, payload);
      setDevices((prev) => prev.map((d) => (d.id === id ? res.device : d)));
      setFormOpen(false);
      showToast(
        'success',
        'Perangkat & Lokasi Diperbarui',
        `Lokasi "${res.device.locationName}" tersimpan. Seluruh data historis tetap aman.`
      );
    } catch (err) {
      setFormServerError(err instanceof Error ? err.message : 'Gagal memperbarui perangkat.');
    } finally {
      setFormSubmitting(false);
    }
  };

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    setConfirmLoading(true);
    try {
      if (confirmAction.type === 'deactivate' || confirmAction.type === 'activate') {
        const nextActive = confirmAction.type === 'activate';
        const res = await deviceService.setActiveStatus(confirmAction.device.id, nextActive);
        setDevices((prev) => prev.map((d) => (d.id === res.device.id ? res.device : d)));
        showToast(
          'success',
          nextActive ? 'Perangkat Diaktifkan' : 'Perangkat Dinonaktifkan',
          nextActive
            ? `${res.device.deviceCode} kembali aktif menerima data.`
            : `${res.device.deviceCode} dinonaktifkan. Seluruh riwayat pengukuran tetap terjaga.`
        );
      } else {
        await deviceService.remove(confirmAction.device.id);
        setDevices((prev) => prev.filter((d) => d.id !== confirmAction.device.id));
        showToast('success', 'Perangkat Dihapus', `${confirmAction.device.deviceCode} telah dihapus.`);
      }
      setConfirmAction(null);
    } catch (err) {
      showToast(
        'error',
        'Operasi Ditolak',
        err instanceof Error ? err.message : 'Gagal memperbarui status perangkat.'
      );
      setConfirmAction(null);
    } finally {
      setConfirmLoading(false);
    }
  };

  const filtered = devices.filter((d) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      d.deviceCode.toLowerCase().includes(q) ||
      d.name.toLowerCase().includes(q) ||
      d.locationName.toLowerCase().includes(q) ||
      d.address.toLowerCase().includes(q)
    );
  });

  const activeCount = devices.filter((d) => d.isActive).length;
  const inactiveCount = devices.filter((d) => !d.isActive).length;
  const totalReadings = devices.reduce((acc, d) => acc + (d.readingCount || 0), 0);

  if (loading) return <LoadingState message="Memuat manajemen perangkat IoT..." />;
  if (error) return <ErrorState message={error} onRetry={fetchDevices} />;

  return (
    <div className="space-y-5">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <GlassCard className="p-4">
          <p className="text-xs font-semibold text-muted-glass">Total Perangkat</p>
          <p className="heading-navy mt-1.5 text-2xl">{devices.length}</p>
        </GlassCard>
        <GlassCard className="p-4">
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Perangkat Aktif</p>
          <p className="heading-navy mt-1.5 text-2xl">{activeCount}</p>
        </GlassCard>
        <GlassCard className="p-4">
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">Nonaktif (Arsip)</p>
          <p className="heading-navy mt-1.5 text-2xl">{inactiveCount}</p>
        </GlassCard>
        <GlassCard className="p-4">
          <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">Total Riwayat Sensor</p>
          <p className="heading-navy mt-1.5 text-2xl">{formatIntegerID(totalReadings)}</p>
        </GlassCard>
      </div>

      {/* Action & Search Toolbar */}
      <GlassCard className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari Device ID, nama perangkat, atau lokasi pemasangan..."
              className="glass-input pl-10 !py-2.5 text-xs sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-2xl border border-white/60 bg-white/45 p-1 dark:border-white/10 dark:bg-slate-800/50">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                aria-label="Tampilan kartu"
                className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold ${
                  viewMode === 'cards' ? 'bg-indigo-600 text-white' : 'text-muted-glass'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Tampilan tabel"
                className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold ${
                  viewMode === 'table' ? 'bg-indigo-600 text-white' : 'text-muted-glass'
                }`}
              >
                <Table2 className="h-4 w-4" />
              </button>
            </div>

            <button type="button" onClick={openCreateModal} className="glass-btn-primary !py-2.5 text-xs sm:text-sm">
              <Plus className="h-4 w-4" />
              Tambah Perangkat
            </button>
          </div>
        </div>
      </GlassCard>

      {/* Devices List: Cards or Table */}
      {filtered.length === 0 ? (
        <GlassCard className="p-10 text-center text-sm text-muted-glass">
          Tidak ada perangkat yang sesuai dengan pencarian.
        </GlassCard>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filtered.map((device) => (
            <GlassCard key={device.id} className="flex flex-col justify-between p-5 sm:p-6">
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
                      <h3 className="heading-navy text-base sm:text-lg leading-tight">{device.name}</h3>
                    </div>
                  </div>
                  <DeviceStatusBadge status={device.status} />
                </div>

                {/* Location Highlight Box */}
                <div className="glass-panel mt-4 p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-navy-900 dark:text-white">
                    <MapPin className="h-4 w-4 shrink-0 text-indigo-500" />
                    <span>{device.locationName}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-glass pl-5">{device.address}</p>
                  {device.latitude !== null && device.longitude !== null && (
                    <p className="pl-5 font-mono text-[11px] text-indigo-600 dark:text-indigo-300">
                      Koordinat: {device.latitude.toFixed(6)}, {device.longitude.toFixed(6)}
                    </p>
                  )}
                </div>

                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {device.sensors.map((s) => (
                    <span
                      key={s}
                      className="rounded-xl border border-white/65 bg-white/55 px-2.5 py-1 text-[11px] font-medium text-navy-800 dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-200"
                    >
                      {s}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-glass">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    Komunikasi terakhir: {formatRelativeTimeID(device.lastSeenAt)}
                  </span>
                  <span>Riwayat: {formatIntegerID(device.readingCount || 0)} data</span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/50 pt-4 dark:border-white/10">
                <Link
                  to={`/devices/${device.id}`}
                  className="glass-btn-secondary !px-3 !py-2 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Detail
                </Link>
                <button
                  type="button"
                  onClick={() => openEditModal(device)}
                  className="glass-btn-primary !px-3.5 !py-2 text-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit & Ubah Lokasi
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmAction({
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
                    onClick={() => setConfirmAction({ type: 'delete', device })}
                    className="glass-btn-danger !px-3 !py-2 text-xs"
                    title="Hapus permanen (hanya tersedia untuk perangkat tanpa riwayat)"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      ) : (
        <GlassCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-xs sm:text-sm">
              <thead className="bg-white/40 text-[11px] uppercase tracking-wider text-navy-800/75 dark:bg-slate-900/40 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3 font-bold">Device ID & Nama</th>
                  <th className="px-4 py-3 font-bold">Lokasi Pemasangan</th>
                  <th className="px-4 py-3 font-bold">Sensor</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold">Komunikasi</th>
                  <th className="px-4 py-3 font-bold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/40 dark:divide-white/10">
                {filtered.map((device) => (
                  <tr key={device.id} className="hover:bg-white/40 dark:hover:bg-white/5">
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
                        {device.deviceCode}
                      </span>
                      <p className="font-semibold text-navy-900 dark:text-white">{device.name}</p>
                    </td>
                    <td className="px-4 py-3.5 max-w-xs">
                      <p className="font-semibold text-navy-900 dark:text-slate-100">
                        {device.locationName}
                      </p>
                      <p className="truncate text-xs text-muted-glass">{device.address}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-glass">
                      {device.sensors.join(', ')}
                    </td>
                    <td className="px-4 py-3.5">
                      <DeviceStatusBadge status={device.status} compact />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-glass">
                      {formatRelativeTimeID(device.lastSeenAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/devices/${device.id}`}
                          className="glass-btn-secondary !px-2.5 !py-1.5 text-xs"
                        >
                          Detail
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditModal(device)}
                          className="glass-btn-primary !px-2.5 !py-1.5 text-xs"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              type: device.isActive ? 'deactivate' : 'activate',
                              device,
                            })
                          }
                          className="glass-btn-secondary !px-2.5 !py-1.5 text-xs"
                        >
                          {device.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* Modal Tambah / Edit Perangkat */}
      <DeviceFormModal
        open={formOpen}
        mode={formMode}
        initialDevice={editingDevice}
        submitting={formSubmitting}
        serverError={formServerError}
        onClose={() => setFormOpen(false)}
        onSubmitCreate={handleCreate}
        onSubmitEdit={handleEdit}
      />

      {/* Modal Konfirmasi Nonaktifkan / Aktifkan / Hapus */}
      <ConfirmModal
        open={Boolean(confirmAction)}
        title={
          confirmAction?.type === 'deactivate'
            ? `Nonaktifkan Perangkat ${confirmAction.device.deviceCode}?`
            : confirmAction?.type === 'activate'
            ? `Aktifkan Kembali ${confirmAction.device.deviceCode}?`
            : `Hapus Permanen ${confirmAction?.device.deviceCode}?`
        }
        description={
          confirmAction?.type === 'deactivate'
            ? `Perangkat di lokasi "${confirmAction.device.locationName}" tidak akan ditampilkan pada daftar aktif publik dan tidak menerima data baru. Seluruh ${formatIntegerID(confirmAction.device.readingCount || 0)} riwayat pengukuran tetap disimpan aman di database.`
            : confirmAction?.type === 'activate'
            ? `Perangkat ${confirmAction.device.deviceCode} akan kembali aktif menerima data sensor dari ESP32 dan muncul pada dashboard pemantauan.`
            : `Perangkat ${confirmAction?.device.deviceCode} belum memiliki riwayat pengukuran dan akan dihapus secara permanen dari sistem.`
        }
        confirmLabel={
          confirmAction?.type === 'deactivate'
            ? 'Ya, Nonaktifkan'
            : confirmAction?.type === 'activate'
            ? 'Ya, Aktifkan'
            : 'Ya, Hapus Permanen'
        }
        danger={confirmAction?.type !== 'activate'}
        loading={confirmLoading}
        onConfirm={executeConfirmAction}
        onClose={() => setConfirmAction(null)}
      />
    </div>
  );
};

