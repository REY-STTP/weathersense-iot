import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Clock,
  CloudSun,
  Cpu,
  Droplets,
  MapPin,
  Radio,
  RefreshCw,
  Settings2,
  Sun,
  Thermometer,
} from 'lucide-react';
import { sensorService } from '../services/sensorService';
import { useWeatherScene } from '../context/WeatherSceneContext';
import { useSocket, type SensorUpdateEvent } from '../hooks/useSocket';
import {
  DataSourceBadge,
  DeviceStatusBadge,
  ErrorState,
  GlassCard,
  LoadingState,
} from '../components/ui/GlassPrimitives';
import { CombinedSensorChart, SingleSensorChart } from '../components/charts/SensorChart';
import { UserWeatherView } from '../components/dashboard/UserWeatherView';
import {
  formatDateTimeID,
  formatIntegerID,
  formatNumberID,
  formatRelativeTimeID,
} from '../utils/formatters';
import type { DashboardPayload } from '../types';

type ChartTab = 'combined' | 'temperature' | 'humidity' | 'lightRaw';

export const DashboardPage: React.FC<{ mode?: 'public' | 'admin' }> = ({ mode = 'public' }) => {
  const { syncFromSensor, selectedDeviceId, setSelectedDeviceId, setDevices } = useWeatherScene();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chartTab, setChartTab] = useState<ChartTab>('combined');

  const fetchDashboard = useCallback(
    async (devId?: string) => {
      try {
        setError(null);
        const res = await sensorService.getDashboard(devId || undefined);
        setData(res);
        setDevices(res.devices || []);
        syncFromSensor(res.latestReading, res.analysis);
        if (!res.activeDevice) {
          setSelectedDeviceId('');
        } else if (!devId) {
          setSelectedDeviceId(res.activeDevice.id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat ringkasan dashboard.');
      } finally {
        setLoading(false);
      }
    },
    [syncFromSensor, setDevices, setSelectedDeviceId]
  );

  useEffect(() => {
    fetchDashboard(selectedDeviceId);
  }, [fetchDashboard, selectedDeviceId]);

  const handleSocketSensorUpdate = useCallback(
    (payload: SensorUpdateEvent) => {
      setData((prev) => {
        if (!prev?.activeDevice) return prev;
        if (payload.reading.deviceId !== prev.activeDevice.id) return prev;

        const nextRecent = [...prev.recentReadings, payload.reading].slice(-45);
        syncFromSensor(payload.reading, payload.analysis);
        return {
          ...prev,
          activeDevice: payload.device || prev.activeDevice,
          latestReading: payload.reading,
          recentReadings: nextRecent,
          analysis: payload.analysis || prev.analysis,
          isSimulated: payload.reading.isSimulated,
        };
      });
    },
    [syncFromSensor]
  );

  const handleDeviceUpdated = useCallback(() => {
    fetchDashboard(selectedDeviceId);
  }, [fetchDashboard, selectedDeviceId]);

  const { connected } = useSocket({
    onSensorUpdate: handleSocketSensorUpdate,
    onDeviceUpdated: handleDeviceUpdated,
  });

  if (loading) return <LoadingState message="Memuat data lingkungan WeatherSense..." />;
  if (error) return <ErrorState message={error} onRetry={() => fetchDashboard(selectedDeviceId)} />;
  if (!data) return null;

  // Tampilan Khusus User / Publik (/): 1 halaman minimalis tanpa sidebar & tanpa tombol Admin
  if (mode === 'public') {
    return (
      <UserWeatherView
        data={data}
        selectedDeviceId={selectedDeviceId}
        socketConnected={connected}
      />
    );
  }

  // Tampilan Dashboard Lengkap Khusus Administrator
  const { activeDevice, devices, latestReading, recentReadings, analysis } = data;

  return (
    <div className="space-y-5">
      {/* Status & Device Filter Bar */}
      <GlassCard className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            {activeDevice && <DeviceStatusBadge status={activeDevice.status} />}
            <DataSourceBadge isSimulated={data.isSimulated} />
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                connected
                  ? 'border-indigo-400/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-200'
                  : 'border-slate-400/40 bg-slate-500/15 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Radio className={`h-3.5 w-3.5 ${connected ? 'animate-pulse text-indigo-500' : ''}`} />
              {connected ? 'Socket.IO Terhubung' : 'Menghubungkan ulang...'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {devices.length > 0 && (
              <select
                aria-label="Pilih perangkat pemantauan"
                value={selectedDeviceId}
                onChange={(e) => setSelectedDeviceId(e.target.value)}
                className="glass-select min-w-[220px] text-xs sm:text-sm font-medium"
              >
                {devices.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.deviceCode} — {d.locationName}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => fetchDashboard(selectedDeviceId)}
              className="glass-btn-secondary !px-3.5 !py-2.5 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Segarkan
            </button>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/50 pt-3 text-xs text-muted-glass dark:border-white/10">
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-indigo-500" />
            <span>
              Pembaruan sensor terakhir:{' '}
              <strong className="text-navy-900 dark:text-slate-100">
                {latestReading ? formatDateTimeID(latestReading.recordedAt) : 'Belum ada pembacaan'}
              </strong>{' '}
              {latestReading && `(${formatRelativeTimeID(latestReading.recordedAt)})`}
            </span>
          </div>
          {data.isSimulated && (
            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
              Mode simulasi aktif — data otomatis beralih ke aktual saat ESP32 mengirim payload.
            </span>
          )}
        </div>
      </GlassCard>

      {/* 4 Sensor & Environment Indication Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 }}>
          <GlassCard className="h-full p-5 hover:shadow-glass-lg">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-glass">
                  Suhu Udara
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Sensor DHT11</p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-400 to-rose-500 text-white shadow-md">
                <Thermometer className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-5 flex items-baseline gap-1.5">
              <span className="heading-navy text-4xl tabular-nums">
                {formatNumberID(latestReading?.temperature, 1)}
              </span>
              <span className="text-lg font-bold text-orange-500">°C</span>
            </div>
            <p className="mt-3 text-xs text-muted-glass">
              {analysis
                ? `Tren ${analysis.trends.temperature} (${analysis.deltas.temperature >= 0 ? '+' : ''}${analysis.deltas.temperature}°C / ${analysis.deltas.windowMinutes} mnt)`
                : 'Menunggu data sensor'}
            </p>
          </GlassCard>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.09 }}>
          <GlassCard className="h-full p-5 hover:shadow-glass-lg">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-glass">
                  Kelembapan Udara
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Sensor DHT11</p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-md">
                <Droplets className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-5 flex items-baseline gap-1.5">
              <span className="heading-navy text-4xl tabular-nums">
                {formatNumberID(latestReading?.humidity, 1)}
              </span>
              <span className="text-lg font-bold text-sky-500">%</span>
            </div>
            <p className="mt-3 text-xs text-muted-glass">
              {analysis
                ? `Titik embun ~${analysis.dewPointApprox}°C • Tren ${analysis.trends.humidity}`
                : 'Menunggu data sensor'}
            </p>
          </GlassCard>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }}>
          <GlassCard className="h-full p-5 hover:shadow-glass-lg">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-glass">
                  Intensitas Cahaya
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Sensor LDR (ADC Relatif)
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-md">
                <Sun className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-5 flex items-baseline gap-2">
              <span className="heading-navy text-3xl sm:text-4xl tabular-nums">
                {formatIntegerID(latestReading?.lightRaw)}
              </span>
              <span className="text-xs font-bold text-violet-600 dark:text-violet-300">
                ADC ({formatNumberID(latestReading?.lightPercent, 0)}%)
              </span>
            </div>
            <div className="mt-2.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-indigo-950/10 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-400 transition-all duration-500"
                  style={{ width: `${Math.min(100, latestReading?.lightPercent ?? 0)}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-muted-glass">
                {latestReading?.lightCategory || '—'} • Bukan satuan lux (belum dikalibrasi)
              </p>
            </div>
          </GlassCard>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.19 }}>
          <GlassCard className="h-full p-5 hover:shadow-glass-lg flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-glass">
                  Indikasi Lingkungan
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Algoritma Internal 3 Sensor
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-md">
                <CloudSun className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <p className="heading-navy text-lg leading-snug">
                {analysis?.condition || 'Belum teranalisis'}
              </p>
              {analysis && (
                <p className="mt-1.5 text-xs text-muted-glass">
                  Indeks kenyamanan lokal: <strong>{analysis.comfortIndex}/100</strong>
                </p>
              )}
            </div>
            <Link
              to="/admin/analysis"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-300"
            >
              Lihat detail analisis
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </GlassCard>
        </motion.div>
      </div>

      {/* Chart + Device Location Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <GlassCard className="p-5 sm:p-6 xl:col-span-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="heading-navy text-lg">Grafik Ringkasan Sensor (6 Jam Terakhir)</h2>
              <p className="text-xs text-muted-glass">
                Perubahan suhu, kelembapan, dan tingkat pencahayaan relatif secara berkala.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 rounded-2xl border border-white/60 bg-white/40 p-1 dark:border-white/10 dark:bg-slate-800/50">
              {(
                [
                  { id: 'combined', label: 'Gabungan' },
                  { id: 'temperature', label: 'Suhu' },
                  { id: 'humidity', label: 'Kelembapan' },
                  { id: 'lightRaw', label: 'Cahaya ADC' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChartTab(tab.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                    chartTab === tab.id
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-navy-800/75 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-white/10'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            {chartTab === 'combined' ? (
              <CombinedSensorChart readings={recentReadings} height={300} />
            ) : (
              <SingleSensorChart readings={recentReadings} metric={chartTab} height={300} />
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/50 pt-3.5 text-xs dark:border-white/10">
            <span className="text-muted-glass">
              Menampilkan {recentReadings.length} titik pembacaan terbaru.
            </span>
            <Link
              to="/admin/live"
              className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
            >
              <Activity className="h-3.5 w-3.5" />
              Buka Live Monitoring
            </Link>
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="heading-navy text-base">Informasi Lokasi Perangkat</h2>
                  <p className="text-[11px] text-muted-glass">Titik pemasangan sensor aktif</p>
                </div>
              </div>
              {activeDevice && (
                <span className="rounded-xl border border-indigo-400/35 bg-indigo-500/10 px-2.5 py-1 font-mono text-[11px] font-bold text-indigo-700 dark:text-indigo-200">
                  {activeDevice.deviceCode}
                </span>
              )}
            </div>

            {activeDevice ? (
              <div className="mt-5 space-y-3.5 text-sm">
                <div className="glass-panel p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-glass">
                    Nama Stasiun & Lokasi
                  </p>
                  <p className="mt-1 font-bold text-navy-900 dark:text-white">{activeDevice.name}</p>
                  <p className="mt-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                    {activeDevice.locationName}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-glass">
                    {activeDevice.address}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="glass-panel p-3">
                    <p className="text-[10px] font-semibold uppercase text-muted-glass">Koordinat</p>
                    <p className="mt-1 font-mono font-semibold text-navy-900 dark:text-slate-100">
                      {activeDevice.latitude !== null && activeDevice.longitude !== null
                        ? `${activeDevice.latitude.toFixed(4)}, ${activeDevice.longitude.toFixed(4)}`
                        : 'Tidak diatur'}
                    </p>
                  </div>
                  <div className="glass-panel p-3">
                    <p className="text-[10px] font-semibold uppercase text-muted-glass">Komunikasi</p>
                    <p className="mt-1 font-semibold text-navy-900 dark:text-slate-100">
                      {formatRelativeTimeID(activeDevice.lastSeenAt)}
                    </p>
                  </div>
                </div>

                <div className="glass-panel p-3.5">
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-glass">
                    <Cpu className="h-3.5 w-3.5 text-indigo-500" />
                    Sensor Terpasang (ESP32 DevKit V1)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeDevice.sensors.map((s) => (
                      <span
                        key={s}
                        className="rounded-xl border border-white/70 bg-white/60 px-2.5 py-1 text-[11px] font-medium text-navy-800 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-200"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                <p className="text-sm text-muted-glass">
                  Belum ada lokasi pemantauan aktif yang dipasangkan dengan ESP32.
                </p>
                <Link to="/admin/devices" className="glass-btn-primary w-full text-xs">
                  <Settings2 className="h-3.5 w-3.5" />
                  Tambah Lokasi &amp; Pilih ESP32
                </Link>
              </div>
            )}
          </div>

          {activeDevice && (
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                to={`/admin/devices/${activeDevice.id}`}
                className="glass-btn-secondary flex-1 text-xs"
              >
                Lihat Detail Perangkat
              </Link>
              <Link to="/admin/devices" className="glass-btn-primary flex-1 text-xs">
                <Settings2 className="h-3.5 w-3.5" />
                Kelola Lokasi
              </Link>
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
};
