import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Database,
  KeyRound,
  Moon,
  Save,
  Server,
  Sliders,
  Sun,
  User,
} from 'lucide-react';
import { settingsService } from '../services/settingsService';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { ErrorState, GlassCard, LoadingState } from '../components/ui/GlassPrimitives';
import { formatIntegerID, formatUptimeID } from '../utils/formatters';
import type { SystemInfo, SystemSettings } from '../types';

export const SettingsPage: React.FC = () => {
  const { user, setUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Admin Profile state
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Admin Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // System settings save state
  const [savingSystem, setSavingSystem] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await settingsService.getSettings();
      setSettings(res.settings);
      setSystemInfo(res.systemInfo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat pengaturan sistem.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setEmail(user.email);
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      showToast('error', 'Validasi Profil', 'Nama lengkap minimal 2 karakter.');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile({
        fullName: fullName.trim(),
        email: email.trim(),
      });
      setUser(res.user);
      showToast('success', 'Profil Diperbarui', 'Informasi akun Administrator berhasil disimpan.');
    } catch (err) {
      showToast(
        'error',
        'Gagal Memperbarui Profil',
        err instanceof Error ? err.message : 'Terjadi kesalahan.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast('error', 'Kata Sandi Terlalu Pendek', 'Kata sandi baru minimal 8 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('error', 'Konfirmasi Tidak Cocok', 'Konfirmasi kata sandi baru harus sama.');
      return;
    }
    setSavingPassword(true);
    try {
      await authService.updatePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('success', 'Kata Sandi Diperbarui', 'Kata sandi baru telah dienkripsi dengan bcrypt.');
    } catch (err) {
      showToast(
        'error',
        'Gagal Mengubah Kata Sandi',
        err instanceof Error ? err.message : 'Kata sandi saat ini salah.'
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSaveSystemSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    if (settings.tempMinThreshold >= settings.tempMaxThreshold) {
      showToast('error', 'Ambang Suhu Tidak Valid', 'Suhu minimum harus lebih kecil dari suhu maksimum.');
      return;
    }
    if (settings.humidityMinThreshold >= settings.humidityMaxThreshold) {
      showToast(
        'error',
        'Ambang Kelembapan Tidak Valid',
        'Kelembapan minimum harus lebih kecil dari kelembapan maksimum.'
      );
      return;
    }
    if (settings.lightDarkThreshold >= settings.lightBrightThreshold) {
      showToast(
        'error',
        'Ambang Cahaya Tidak Valid',
        'Batas cahaya gelap (ADC) harus lebih kecil dari batas cahaya terang.'
      );
      return;
    }

    setSavingSystem(true);
    try {
      const res = await settingsService.updateSettings(settings);
      setSettings(res.settings);
      showToast(
        'success',
        'Pengaturan Disimpan',
        'Konfigurasi interval, ambang batas sensor, dan notifikasi telah diterapkan.'
      );
      await loadSettings();
    } catch (err) {
      showToast(
        'error',
        'Gagal Menyimpan Pengaturan',
        err instanceof Error ? err.message : 'Periksa kembali nilai masukan.'
      );
    } finally {
      setSavingSystem(false);
    }
  };

  if (loading) return <LoadingState message="Memuat pengaturan Admin WeatherSense..." />;
  if (error) return <ErrorState message={error} onRetry={loadSettings} />;
  if (!settings || !systemInfo) return null;

  return (
    <div className="space-y-5">
      {/* Row 1: Profile + Password */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <GlassCard className="p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="heading-navy text-base">Profil Administrator</h2>
              <p className="text-xs text-muted-glass">Perbarui identitas dan email akun Admin.</p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                Nama Lengkap
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="glass-input"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                Alamat Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="glass-input"
                required
              />
            </div>
            <button type="submit" disabled={savingProfile} className="glass-btn-primary text-xs sm:text-sm">
              <Save className="h-4 w-4" />
              {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
            </button>
          </form>
        </GlassCard>

        <GlassCard className="p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-600 dark:text-violet-300">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="heading-navy text-base">Keamanan & Kata Sandi</h2>
              <p className="text-xs text-muted-glass">Kata sandi disimpan menggunakan hashing bcrypt.</p>
            </div>
          </div>

          <form onSubmit={handleSavePassword} className="mt-5 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                Kata Sandi Saat Ini
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="glass-input"
                required
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                  Kata Sandi Baru (Min. 8)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="glass-input"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                  Konfirmasi Kata Sandi
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="glass-input"
                  required
                />
              </div>
            </div>
            <button type="submit" disabled={savingPassword} className="glass-btn-primary text-xs sm:text-sm">
              <KeyRound className="h-4 w-4" />
              {savingPassword ? 'Memperbarui...' : 'Ubah Kata Sandi'}
            </button>
          </form>
        </GlassCard>
      </div>

      {/* Row 2: Sensor Thresholds, Interval, Theme & Notifications */}
      <form onSubmit={handleSaveSystemSettings} className="space-y-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Interval & Ambang Batas Sensor */}
          <GlassCard className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
                <Sliders className="h-5 w-5" />
              </div>
              <div>
                <h2 className="heading-navy text-base">Interval & Ambang Batas Sensor</h2>
                <p className="text-xs text-muted-glass">
                  Atur interval pengiriman data serta batas normal DHT11 dan LDR.
                </p>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                Interval Pengiriman Data (detik)
              </label>
              <input
                type="number"
                min={2}
                max={3600}
                value={settings.sendIntervalSeconds}
                onChange={(e) =>
                  setSettings({ ...settings, sendIntervalSeconds: Number(e.target.value) })
                }
                className="glass-input"
              />
              <p className="mt-1 text-[11px] text-muted-glass">
                Juga dikirim dalam respons API `/api/sensors/ingest` untuk sinkronisasi ESP32.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                  Suhu Min (°C)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={settings.tempMinThreshold}
                  onChange={(e) =>
                    setSettings({ ...settings, tempMinThreshold: Number(e.target.value) })
                  }
                  className="glass-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                  Suhu Maks (°C)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={settings.tempMaxThreshold}
                  onChange={(e) =>
                    setSettings({ ...settings, tempMaxThreshold: Number(e.target.value) })
                  }
                  className="glass-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                  Kelembapan Min (%)
                </label>
                <input
                  type="number"
                  step="1"
                  value={settings.humidityMinThreshold}
                  onChange={(e) =>
                    setSettings({ ...settings, humidityMinThreshold: Number(e.target.value) })
                  }
                  className="glass-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                  Kelembapan Maks (%)
                </label>
                <input
                  type="number"
                  step="1"
                  value={settings.humidityMaxThreshold}
                  onChange={(e) =>
                    setSettings({ ...settings, humidityMaxThreshold: Number(e.target.value) })
                  }
                  className="glass-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                  Batas Gelap LDR (ADC)
                </label>
                <input
                  type="number"
                  min={0}
                  max={4000}
                  value={settings.lightDarkThreshold}
                  onChange={(e) =>
                    setSettings({ ...settings, lightDarkThreshold: Number(e.target.value) })
                  }
                  className="glass-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                  Batas Terang LDR (ADC)
                </label>
                <input
                  type="number"
                  min={100}
                  max={4095}
                  value={settings.lightBrightThreshold}
                  onChange={(e) =>
                    setSettings({ ...settings, lightBrightThreshold: Number(e.target.value) })
                  }
                  className="glass-input"
                />
              </div>
            </div>
          </GlassCard>

          {/* Tema, Notifikasi & Mode Simulasi */}
          <GlassCard className="p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-300">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <h2 className="heading-navy text-base">Tema, Notifikasi & Simulasi</h2>
                <p className="text-xs text-muted-glass">
                  Atur tampilan antarmuka, peringatan ambang batas, dan generator dummy data.
                </p>
              </div>
            </div>

            {/* Theme Selection */}
            <div className="glass-panel p-4">
              <p className="text-xs font-bold text-navy-900 dark:text-white">Tema Tampilan</p>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setTheme('light');
                    setSettings({ ...settings, defaultTheme: 'light' });
                  }}
                  className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                    theme === 'light'
                      ? 'border-indigo-500 bg-indigo-600 text-white shadow'
                      : 'border-white/60 bg-white/40 text-navy-800 dark:border-white/15 dark:bg-slate-900/40 dark:text-slate-200'
                  }`}
                >
                  <Sun className="h-4 w-4" /> Light Mode
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTheme('dark');
                    setSettings({ ...settings, defaultTheme: 'dark' });
                  }}
                  className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                    theme === 'dark'
                      ? 'border-indigo-500 bg-indigo-600 text-white shadow'
                      : 'border-white/60 bg-white/40 text-navy-800 dark:border-white/15 dark:bg-slate-900/40 dark:text-slate-200'
                  }`}
                >
                  <Moon className="h-4 w-4" /> Dark Mode
                </button>
              </div>
            </div>

            {/* Notification & Simulator Switches */}
            <div className="space-y-3">
              <label className="glass-panel flex cursor-pointer items-center justify-between gap-3 p-3.5">
                <div>
                  <p className="text-xs font-bold text-navy-900 dark:text-white">
                    Aktifkan Notifikasi Ambang Batas
                  </p>
                  <p className="text-[11px] text-muted-glass">
                    Catat event otomatis ketika suhu atau kelembapan melewati batas normal.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notificationsEnabled}
                  onChange={(e) =>
                    setSettings({ ...settings, notificationsEnabled: e.target.checked })
                  }
                  className="h-5 w-5 rounded border-indigo-300 text-indigo-600"
                />
              </label>

              <label className="glass-panel flex cursor-pointer items-center justify-between gap-3 p-3.5">
                <div>
                  <p className="text-xs font-bold text-navy-900 dark:text-white">
                    Peringatan Email (Opsional)
                  </p>
                  <p className="text-[11px] text-muted-glass">
                    Simpan preferensi alamat email penerima notifikasi sistem.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.emailAlertsEnabled}
                  onChange={(e) =>
                    setSettings({ ...settings, emailAlertsEnabled: e.target.checked })
                  }
                  className="h-5 w-5 rounded border-indigo-300 text-indigo-600"
                />
              </label>

              {settings.emailAlertsEnabled && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                    Email Tujuan Peringatan
                  </label>
                  <input
                    type="email"
                    value={settings.alertEmail}
                    onChange={(e) => setSettings({ ...settings, alertEmail: e.target.value })}
                    placeholder="monitoring@instansi.ac.id"
                    className="glass-input"
                  />
                </div>
              )}

              <label className="glass-panel flex cursor-pointer items-center justify-between gap-3 p-3.5">
                <div>
                  <p className="text-xs font-bold text-navy-900 dark:text-white">
                    Generator Data Simulasi Pengembangan
                  </p>
                  <p className="text-[11px] text-muted-glass">
                    Menghasilkan data berlabel &quot;Data Simulasi&quot; saat ESP32 belum mengirim data.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.simulationEnabled}
                  onChange={(e) =>
                    setSettings({ ...settings, simulationEnabled: e.target.checked })
                  }
                  className="h-5 w-5 rounded border-indigo-300 text-indigo-600"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={savingSystem}
              className="glass-btn-primary w-full text-xs sm:text-sm"
            >
              <Save className="h-4 w-4" />
              {savingSystem ? 'Menyimpan Konfigurasi...' : 'Simpan Pengaturan Sistem'}
            </button>
          </GlassCard>
        </div>
      </form>

      {/* Row 3: System Information */}
      <GlassCard className="p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
            <Server className="h-5 w-5" />
          </div>
          <div>
            <h2 className="heading-navy text-base">Informasi Sistem WeatherSense</h2>
            <p className="text-xs text-muted-glass">
              Status runtime server, database PostgreSQL, dan ringkasan kapasitas data.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div className="glass-panel p-3.5">
            <p className="text-muted-glass">Aplikasi & Versi</p>
            <p className="mt-1 font-bold text-navy-900 dark:text-white">
              WeatherSense v{systemInfo.version}
            </p>
          </div>
          <div className="glass-panel p-3.5">
            <p className="flex items-center gap-1 text-muted-glass">
              <Database className="h-3.5 w-3.5" /> Penyimpanan Aktif
            </p>
            <p className="mt-1 font-bold text-navy-900 dark:text-white">
              {systemInfo.databaseConnected
                ? 'PostgreSQL (Terhubung)'
                : 'Simulasi Lokal (PostgreSQL belum dikonfigurasi)'}
            </p>
          </div>
          <div className="glass-panel p-3.5">
            <p className="text-muted-glass">Perangkat / Total Rekaman</p>
            <p className="mt-1 font-bold text-navy-900 dark:text-white">
              {systemInfo.activeDevices}/{systemInfo.totalDevices} Aktif •{' '}
              {formatIntegerID(systemInfo.totalReadings)} data
            </p>
          </div>
          <div className="glass-panel p-3.5">
            <p className="text-muted-glass">Uptime & Runtime</p>
            <p className="mt-1 font-bold text-navy-900 dark:text-white">
              {formatUptimeID(systemInfo.uptimeSeconds)} ({systemInfo.nodeVersion})
            </p>
          </div>
        </div>

        <p className="mt-3 text-xs text-muted-glass">
          Sumber data cuaca eksternal: <strong>{systemInfo.externalWeatherApi}</strong>
        </p>
      </GlassCard>
    </div>
  );
};

