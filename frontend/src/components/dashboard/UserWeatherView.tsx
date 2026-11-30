import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Clock,
  Compass,
  Cpu,
  FlaskConical,
  Image as ImageIcon,
  MapPin,
  Radio,
  RefreshCw,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Minus,
} from 'lucide-react';
import { useWeatherScene } from '../../context/WeatherSceneContext';
import { WEATHER_SCENES, WEATHER_SCENE_LIST, type WeatherSceneKey } from '../../utils/weatherScene';
import { CombinedSensorChart, SingleSensorChart } from '../charts/SensorChart';
import { SensorIconBadge, WeatherConditionIcon } from '../ui/WeatherIcons';
import {
  formatIntegerID,
  formatNumberID,
  formatRelativeTimeID,
  formatTimeShort,
} from '../../utils/formatters';
import type { DashboardPayload } from '../../types';

interface UserWeatherViewProps {
  data: DashboardPayload;
  selectedDeviceId: string;
  onSelectDevice: (id: string) => void;
  onRefresh: () => void;
  socketConnected: boolean;
}

type ChartTab = 'combined' | 'temperature' | 'humidity' | 'lightRaw';

/**
 * Halaman User (Publik) bergaya Bento Grid Apple Weather × Liquid Glass:
 * - Tanpa sidebar, padat, informatif, konsisten dengan seluruh halaman publik
 * - Menampilkan Lokasi Cuaca, Suhu Utama SF Pro, 4 Kartu Sensor/Indikasi, Grafik Ringkas 6 Jam, & Info Stasiun
 */
export const UserWeatherView: React.FC<UserWeatherViewProps> = ({
  data,
  selectedDeviceId,
  onSelectDevice,
  onRefresh,
  socketConnected,
}) => {
  const { activeDevice, devices, latestReading, recentReadings, analysis } = data;
  const {
    autoSceneKey,
    activeSceneKey,
    scene,
    manualPreviewScene,
    setManualPreviewScene,
  } = useWeatherScene();
  const [chartTab, setChartTab] = useState<ChartTab>('combined');

  const renderDeltaBadge = (trend: string | undefined, text: string) => {
    const Icon =
      trend === 'naik' || trend === 'meningkat'
        ? TrendingUp
        : trend === 'turun' || trend === 'menurun'
        ? TrendingDown
        : Minus;
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white/90">
        <Icon className="h-3 w-3 text-sky-200" />
        {text}
      </span>
    );
  };

  return (
    <div className="space-y-3.5">
      {/* ===== BARIS 1: BENTO UTAMA (HERO LOKASI+SUHU + 4 KARTU SENSOR PADAT) ===== */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        {/* KIRI: Kartu Hero Lokasi Cuaca & Suhu Utama (5 Kolom) */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="liquid-glass-card flex flex-col justify-between p-5 text-white lg:col-span-5"
        >
          <div className="relative z-10">
            {/* Baris Atas: Pemilih Lokasi & Refresh */}
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-sky-200" />
                {devices.length > 1 ? (
                  <select
                    aria-label="Pilih lokasi stasiun cuaca"
                    value={selectedDeviceId}
                    onChange={(e) => onSelectDevice(e.target.value)}
                    className="max-w-[200px] truncate bg-transparent pr-1 font-semibold text-white outline-none cursor-pointer [&>option]:bg-navy-900 [&>option]:text-white"
                  >
                    {devices.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.locationName} ({d.deviceCode})
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="truncate">{activeDevice?.locationName || 'Lokasi Stasiun'}</span>
                )}
              </div>

              <button
                type="button"
                onClick={onRefresh}
                title="Segarkan data sensor"
                aria-label="Segarkan data sensor"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white/90 hover:bg-white/25 transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Judul Lokasi & Alamat */}
            <div className="mt-3.5">
              <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight sf-display scenic-text-shadow leading-tight">
                {activeDevice?.locationName || 'WeatherSense Station'}
              </h1>
              {activeDevice && (
                <p className="mt-0.5 text-xs text-white/75 line-clamp-1">
                  {activeDevice.name} • {activeDevice.address}
                </p>
              )}
            </div>

            {/* Suhu Besar SF Pro + Ikon Cuaca Proper */}
            <div className="mt-5 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-start leading-none">
                  <span className="sf-temp-hero text-[74px] sm:text-[84px] text-white">
                    {formatNumberID(latestReading?.temperature, 1)}
                  </span>
                  <span className="mt-1 text-3xl sm:text-4xl font-extralight text-white/85">°C</span>
                </div>
                <p className="mt-2 text-base sm:text-lg font-semibold text-white sf-display">
                  {analysis?.condition || latestReading?.environmentCondition || 'Kondisi Stabil'}
                </p>
              </div>
              <WeatherConditionIcon sceneKey={activeSceneKey} size="xl" />
            </div>

            {/* Status Ringkas (ESP32, Sumber Data Jujur, Pembaruan) */}
            <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1">
                <span
                  className={`h-2 w-2 rounded-full ${
                    activeDevice?.status === 'online'
                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                      : 'bg-slate-300'
                  }`}
                />
                ESP32 {activeDevice?.status === 'online' ? 'Online' : activeDevice?.status || 'Offline'}
              </span>

              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 ${
                  data.isSimulated
                    ? 'border-amber-300/35 bg-amber-400/15 text-amber-100'
                    : 'border-emerald-300/35 bg-emerald-400/15 text-emerald-100'
                }`}
              >
                {data.isSimulated ? (
                  <>
                    <FlaskConical className="h-3 w-3 text-amber-300" />
                    Data Simulasi
                  </>
                ) : (
                  <>
                    <Radio className="h-3 w-3 animate-pulse text-emerald-300" />
                    Data Sensor ESP32
                  </>
                )}
              </span>

              <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-white/85">
                <Clock className="h-3 w-3 text-sky-200" />
                {latestReading
                  ? `${formatTimeShort(latestReading.recordedAt)} (${formatRelativeTimeID(latestReading.recordedAt)})`
                  : '—'}
              </span>
            </div>
          </div>

          {/* Footer Hero: Switcher Latar Pemandangan (Otomatis sesuai sensor / Pratinjau) */}
          <div className="relative z-10 mt-5 border-t border-white/20 pt-3.5">
            <div className="flex items-center justify-between gap-2 text-[11px] text-white/80 mb-2">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <ImageIcon className="h-3.5 w-3.5 text-sky-200" />
                Suasana Latar: {manualPreviewScene ? `Pratinjau ${scene.label}` : `Otomatis (${scene.label})`}
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setManualPreviewScene(null)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  manualPreviewScene === null
                    ? 'bg-white text-navy-900 shadow'
                    : 'bg-white/10 text-white/85 hover:bg-white/20'
                }`}
              >
                Otomatis ({WEATHER_SCENES[autoSceneKey].shortLabel})
              </button>
              {WEATHER_SCENE_LIST.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setManualPreviewScene(item.key as WeatherSceneKey)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-all ${
                    manualPreviewScene === item.key
                      ? 'bg-white text-navy-900 shadow'
                      : 'bg-white/10 text-white/80 hover:bg-white/20'
                  }`}
                >
                  {item.shortLabel}
                </button>
              ))}
            </div>
          </div>
        </motion.section>

        {/* KANAN: 4 Kartu Liquid Glass Parameter Utama (7 Kolom, 2x2 Padat) */}
        <section
          aria-label="Empat parameter utama WeatherSense"
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-7"
        >
          {/* 1. Suhu Udara (DHT11) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.04 }}
            className="liquid-glass-card flex flex-col justify-between p-4 sm:p-5 text-white"
          >
            <div className="relative z-10 flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.11em] text-white/75">
                  Suhu Udara
                </p>
                <p className="text-[11px] text-white/60">Sensor DHT11</p>
              </div>
              <SensorIconBadge kind="temperature" />
            </div>

            <div className="relative z-10 mt-3.5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-4xl font-light tracking-tight tabular-nums sf-display">
                  {formatNumberID(latestReading?.temperature, 1)}
                </span>
                <span className="text-lg font-medium text-orange-200">°C</span>
              </div>
              <div className="mt-2">
                {renderDeltaBadge(
                  analysis?.trends.temperature,
                  analysis
                    ? `${analysis.deltas.temperature >= 0 ? '+' : ''}${analysis.deltas.temperature}°C / ${analysis.deltas.windowMinutes} mnt`
                    : 'Stabil'
                )}
              </div>
            </div>

            <div className="relative z-10 mt-4">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-300 via-amber-300 to-rose-400 transition-all duration-700"
                  style={{
                    width: `${Math.min(100, Math.max(8, ((latestReading?.temperature ?? 25) / 45) * 100))}%`,
                  }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-white/70">Rentang nyaman: 22°C – 28°C</p>
            </div>
          </motion.div>

          {/* 2. Kelembapan Udara (DHT11) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08 }}
            className="liquid-glass-card flex flex-col justify-between p-4 sm:p-5 text-white"
          >
            <div className="relative z-10 flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.11em] text-white/75">
                  Kelembapan Udara
                </p>
                <p className="text-[11px] text-white/60">Sensor DHT11</p>
              </div>
              <SensorIconBadge kind="humidity" />
            </div>

            <div className="relative z-10 mt-3.5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-4xl font-light tracking-tight tabular-nums sf-display">
                  {formatNumberID(latestReading?.humidity, 1)}
                </span>
                <span className="text-lg font-medium text-sky-200">%</span>
              </div>
              <div className="mt-2">
                {renderDeltaBadge(
                  analysis?.trends.humidity,
                  analysis ? `Titik embun ~${analysis.dewPointApprox}°C` : 'Menghitung...'
                )}
              </div>
            </div>

            <div className="relative z-10 mt-4">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-400 transition-all duration-700"
                  style={{ width: `${Math.min(100, Math.max(5, latestReading?.humidity ?? 0))}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-white/70">
                Tren {analysis?.trends.humidity || 'stabil'} • Rentang normal 40% – 85%
              </p>
            </div>
          </motion.div>

          {/* 3. Intensitas Cahaya (LDR ADC) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.12 }}
            className="liquid-glass-card flex flex-col justify-between p-4 sm:p-5 text-white"
          >
            <div className="relative z-10 flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.11em] text-white/75">
                  Intensitas Cahaya
                </p>
                <p className="text-[11px] text-white/60">Sensor LDR (ADC Relatif)</p>
              </div>
              <SensorIconBadge kind="light" lightRaw={latestReading?.lightRaw} />
            </div>

            <div className="relative z-10 mt-3.5">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-light tracking-tight tabular-nums sf-display">
                  {formatIntegerID(latestReading?.lightRaw)}
                </span>
                <span className="text-xs font-semibold text-amber-200">
                  ADC ({formatNumberID(latestReading?.lightPercent, 0)}%)
                </span>
              </div>
              <div className="mt-2">
                {renderDeltaBadge(
                  analysis?.trends.light,
                  latestReading?.lightCategory || 'Terang Sedang'
                )}
              </div>
            </div>

            <div className="relative z-10 mt-4">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-violet-300 to-amber-300 transition-all duration-700"
                  style={{ width: `${Math.min(100, Math.max(3, latestReading?.lightPercent ?? 0))}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-white/70">
                Skala 0–4.095 ADC relatif (bukan satuan lux)
              </p>
            </div>
          </motion.div>

          {/* 4. Indikasi Kondisi Lingkungan (Algoritma 3 Sensor) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.16 }}
            className="liquid-glass-card flex flex-col justify-between p-4 sm:p-5 text-white"
          >
            <div className="relative z-10 flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.11em] text-white/75">
                  Indikasi Lingkungan
                </p>
                <p className="text-[11px] text-white/60">Algoritma Internal 3 Sensor</p>
              </div>
              <WeatherConditionIcon sceneKey={activeSceneKey} size="md" />
            </div>

            <div className="relative z-10 mt-3.5">
              <p className="text-lg sm:text-xl font-semibold leading-snug sf-display text-white">
                {analysis?.condition || 'Kondisi Stabil'}
              </p>
              <p className="mt-1.5 text-xs text-white/80">
                Kenyamanan termal:{' '}
                <strong className="text-emerald-200">{analysis?.comfortIndex ?? 75}/100</strong>
              </p>
            </div>

            <div className="relative z-10 mt-4">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-300 via-teal-300 to-sky-300 transition-all duration-700"
                  style={{ width: `${analysis?.comfortIndex ?? 75}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-white/70">
                <span>Tanpa Weather API eksternal</span>
                <Link
                  to="/analysis"
                  className="inline-flex items-center gap-0.5 font-semibold text-white hover:underline"
                >
                  Analisis
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </section>
      </div>

      {/* ===== BARIS 2: GRAFIK TREN RINGKAS 6 JAM + INFO STASIUN & SENSOR ===== */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        {/* Grafik Ringkasan Sensor 6 Jam (8 Kolom) */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.18 }}
          className="liquid-glass-card p-4 sm:p-5 text-white lg:col-span-8"
        >
          <div className="relative z-10 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold sf-display text-white">
                Grafik Tren Sensor (6 Jam Terakhir)
              </h2>
              <p className="text-xs text-white/70">
                Pembaruan otomatis real-time via Socket.IO ({recentReadings.length} sampel)
              </p>
            </div>
            <div className="flex flex-wrap gap-1 rounded-full border border-white/20 bg-white/10 p-1">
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
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                    chartTab === tab.id
                      ? 'bg-white text-navy-900 shadow'
                      : 'text-white/80 hover:bg-white/15'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative z-10 mt-3.5">
            {chartTab === 'combined' ? (
              <CombinedSensorChart readings={recentReadings} height={215} scenic />
            ) : (
              <SingleSensorChart readings={recentReadings} metric={chartTab} height={215} scenic />
            )}
          </div>
        </motion.section>

        {/* Info Perangkat, Sensor Fisik & Akses Cepat (4 Kolom) */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.22 }}
          className="liquid-glass-card flex flex-col justify-between p-4 sm:p-5 text-white lg:col-span-4"
        >
          <div className="relative z-10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                  <Cpu className="h-4 w-4 text-sky-200" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold sf-display">Perangkat & Lokasi</h2>
                  <p className="text-[11px] text-white/70">
                    {socketConnected ? 'Aliran Socket.IO aktif' : 'Menghubungkan...'}
                  </p>
                </div>
              </div>
              {activeDevice && (
                <span className="rounded-lg border border-white/25 bg-white/15 px-2 py-0.5 font-mono text-[11px] font-bold">
                  {activeDevice.deviceCode}
                </span>
              )}
            </div>

            {activeDevice && (
              <>
                <div className="rounded-2xl border border-white/20 bg-white/10 p-3 text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <Compass className="h-3.5 w-3.5 text-sky-200 shrink-0" />
                    <span>
                      {activeDevice.latitude !== null && activeDevice.longitude !== null
                        ? `${activeDevice.latitude.toFixed(5)}, ${activeDevice.longitude.toFixed(5)}`
                        : 'Koordinat belum diatur'}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-white/75">
                    {activeDevice.address}
                  </p>
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/70">
                    Sensor Terpasang (ESP32 DevKit V1)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeDevice.sensors.map((s) => (
                      <span
                        key={s}
                        className="rounded-xl border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="relative z-10 mt-4 grid grid-cols-2 gap-2 border-t border-white/20 pt-3">
            <Link
              to="/live"
              className="liquid-glass-pill inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white"
            >
              <Activity className="h-3.5 w-3.5 text-sky-200" />
              Live
            </Link>
            <Link
              to="/history"
              className="liquid-glass-pill inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white"
            >
              <BarChart3 className="h-3.5 w-3.5 text-sky-200" />
              Riwayat
            </Link>
            <Link
              to="/analysis"
              className="liquid-glass-pill inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white"
            >
              <Sparkles className="h-3.5 w-3.5 text-sky-200" />
              Analisis
            </Link>
            {activeDevice && (
              <Link
                to={`/devices/${activeDevice.id}`}
                className="liquid-glass-pill inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white"
              >
                <MapPin className="h-3.5 w-3.5 text-sky-200" />
                Detail
              </Link>
            )}
          </div>
        </motion.section>
      </div>
    </div>
  );
};
