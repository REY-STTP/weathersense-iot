import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Clock,
  Cpu,
  ExternalLink,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { FloatingBackground } from '../components/glass/FloatingBackground';
import { ScenicWeatherBackground } from '../components/glass/ScenicWeatherBackground';
import { WeatherSenseLogo } from '../components/ui/WeatherSenseLogo';
import { LocationSearchBar } from '../components/ui/LocationSearchBar';
import { ThemeToggleButton } from '../components/ui/GlassPrimitives';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useLiveClock } from '../hooks/useLiveClock';
import {
  formatCompactDateID,
  formatFullDateID,
  formatTimeSeconds,
  formatTimeShort,
} from '../utils/formatters';

interface AdminNavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  end?: boolean;
}

const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { to: '/admin', label: 'Dashboard Admin', shortLabel: 'Beranda', icon: LayoutDashboard, end: true },
  { to: '/admin/live', label: 'Live Monitoring', shortLabel: 'Live', icon: Activity },
  { to: '/admin/history', label: 'Historical Data', shortLabel: 'Riwayat', icon: History },
  { to: '/admin/analysis', label: 'Analisis Lingkungan', shortLabel: 'Analisis', icon: Sparkles },
  { to: '/admin/devices', label: 'Lokasi & ESP32', shortLabel: 'Perangkat', icon: Cpu },
  { to: '/admin/settings', label: 'Pengaturan Sistem', shortLabel: 'Setelan', icon: SlidersHorizontal },
];

const ADMIN_PAGE_TITLES: Record<string, string> = {
  '/admin': 'Dashboard Administrator',
  '/admin/live': 'Live Monitoring Real-Time',
  '/admin/history': 'Riwayat Data Sensor',
  '/admin/analysis': 'Analisis Kondisi Lingkungan',
  '/admin/devices': 'Manajemen Lokasi & Perangkat ESP32',
  '/admin/settings': 'Pengaturan Sistem Admin',
};

/**
 * Layout Halaman User Publik (/)
 * - Tanpa sidebar dan tanpa tombol Admin apa pun (akses Admin khusus melalui /admin)
 * - Latar foto pemandangan cuaca dinamis + navbar Liquid Glass minimalis
 */
export const PublicLayout: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const now = useLiveClock();

  return (
    <div className="scenic-shell relative min-h-screen w-full overflow-x-hidden">
      <ScenicWeatherBackground />

      <header className="sticky top-0 z-30 mx-auto w-full max-w-[1440px] px-4 pt-3 sm:px-6 lg:px-10">
        <div className="liquid-glass-nav px-4 py-2.5 sm:px-5">
          <div className="grid grid-cols-2 items-center gap-3 md:grid-cols-[1fr_minmax(260px,420px)_1fr]">
            {/* Kiri: Logo & Nama */}
            <div className="flex items-center justify-start">
              <Link to="/" className="shrink-0">
                <WeatherSenseLogo size="sm" variant="scenic" />
              </Link>
            </div>

            {/* Tengah: Search Bar Pencarian Lokasi */}
            <div className="hidden md:flex items-center justify-center">
              <LocationSearchBar />
            </div>

            {/* Kanan: Tanggal & Jam Minimalis + Tombol Ikon Tema */}
            <div className="flex items-center justify-end gap-3 shrink-0">
              <div className="flex items-center gap-2 text-xs tabular-nums text-white/95 select-none">
                <span className="hidden sm:inline font-medium text-white/75">
                  {formatCompactDateID(now)}
                </span>
                <span className="font-semibold tracking-tight text-sm text-white">
                  {formatTimeShort(now)}
                </span>
              </div>

              <span className="h-4 w-px bg-white/25" aria-hidden="true" />

              <button
                type="button"
                onClick={toggleTheme}
                title={theme === 'light' ? 'Mode Gelap' : 'Mode Terang'}
                aria-label={theme === 'light' ? 'Beralih ke Mode Gelap' : 'Beralih ke Mode Terang'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white transition-all hover:bg-white/25 active:scale-95"
              >
                {theme === 'light' ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4 text-amber-300" />
                )}
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex justify-center md:hidden">
            <LocationSearchBar />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] px-4 py-4 pb-8 sm:px-6 lg:px-10">
        <Outlet />
      </main>
    </div>
  );
};

/**
 * Layout Portal Khusus Administrator (/admin/*)
 */
export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const now = useLiveClock();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const currentTitle = location.pathname.startsWith('/admin/devices/')
    ? 'Detail Perangkat ESP32'
    : ADMIN_PAGE_TITLES[location.pathname] || 'Panel Admin WeatherSense';

  const handleLogout = () => {
    logout();
    setDrawerOpen(false);
    showToast('info', 'Keluar dari Sesi Admin', 'Anda telah keluar dari panel Administrator.');
    navigate('/admin', { replace: true });
  };

  const renderAdminNavLinks = (onNavigate?: () => void) => (
    <nav className="space-y-1" aria-label="Navigasi administrator">
      {ADMIN_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 ${
                isActive
                  ? 'text-white shadow-btn-glow'
                  : 'text-navy-800/80 hover:bg-white/55 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
              }`
            }
            style={({ isActive }) =>
              isActive
                ? { background: 'linear-gradient(135deg, #5c6cf6 0%, #6d5ce8 55%, #4b7cf3 100%)' }
                : undefined
            }
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      <FloatingBackground />

      <div className="mx-auto flex min-h-screen w-full max-w-[1520px]">
        <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col p-3.5">
          <div className="glass-card-strong sticky top-3.5 flex h-[calc(100vh-1.75rem)] flex-col justify-between p-4">
            <div>
              <Link to="/admin" className="block px-1">
                <WeatherSenseLogo size="md" showTagline />
              </Link>
              <div className="mt-5">
                <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Menu Administrator
                </p>
                {renderAdminNavLinks()}
              </div>
            </div>

            <div className="space-y-2.5 pt-3.5 border-t border-white/50 dark:border-white/10">
              <Link to="/" className="glass-btn-secondary w-full !py-2 text-xs">
                <ExternalLink className="h-3.5 w-3.5" />
                Lihat Halaman User
              </Link>

              {user && (
                <div className="glass-panel p-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                      style={{ background: 'linear-gradient(135deg, #5c6cf6, #7c5ce7)' }}
                    >
                      {user.fullName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-navy-900 dark:text-white">
                        {user.fullName}
                      </p>
                      <p className="flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                        <Shield className="h-3 w-3" /> Administrator
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="glass-btn-secondary mt-2.5 w-full !py-1.5 text-xs"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Keluar Admin
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 px-3 pt-3 sm:px-5 sm:pt-3.5">
            <div className="glass-card-strong flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  aria-label="Buka menu navigasi"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/75 bg-white/55 text-navy-900 lg:hidden dark:border-white/15 dark:bg-slate-800/60 dark:text-white"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <h1 className="heading-navy truncate text-base sm:text-lg">{currentTitle}</h1>
                  <p className="hidden sm:flex items-center gap-1.5 text-xs text-muted-glass">
                    <Clock className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-300" />
                    <span>{formatFullDateID(now)}</span>
                    <span>•</span>
                    <span className="font-semibold tabular-nums text-navy-800 dark:text-slate-200">
                      {formatTimeSeconds(now)} WIB
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/20 dark:text-indigo-200">
                  <Shield className="h-3.5 w-3.5" /> Admin
                </span>
                <ThemeToggleButton />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="glass-btn-secondary !px-3 !py-2 text-xs lg:hidden"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              </div>
            </div>
          </header>

          <main className="flex-1 px-3 py-3.5 pb-24 sm:px-5 sm:py-4 lg:pb-6">
            <Outlet />
          </main>
        </div>
      </div>

      {/* Admin Mobile Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 bg-navy-950/50 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="glass-card-strong relative z-10 flex h-full w-72 max-w-[85vw] flex-col justify-between rounded-l-none p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <WeatherSenseLogo size="sm" showTagline />
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Tutup menu"
                    className="rounded-xl p-2 text-slate-500 hover:bg-white/50 dark:text-slate-300 dark:hover:bg-white/10"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="mt-5">{renderAdminNavLinks(() => setDrawerOpen(false))}</div>
              </div>

              <div className="border-t border-white/40 pt-4 dark:border-white/10 space-y-2.5">
                <Link
                  to="/"
                  onClick={() => setDrawerOpen(false)}
                  className="glass-btn-secondary w-full !py-2 text-xs"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Lihat Halaman User
                </Link>
                {user && (
                  <>
                    <div className="text-xs">
                      <p className="font-bold text-navy-900 dark:text-white">{user.fullName}</p>
                      <p className="text-muted-glass">{user.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="glass-btn-secondary w-full !py-2 text-xs"
                    >
                      <LogOut className="h-4 w-4" />
                      Keluar Admin
                    </button>
                  </>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Admin Mobile Bottom Navigation */}
      <nav aria-label="Navigasi cepat mobile admin" className="fixed bottom-2.5 left-3 right-3 z-30 lg:hidden">
        <div className="glass-card-strong flex items-center justify-around px-1.5 py-1.5 rounded-2xl">
          {ADMIN_NAV_ITEMS.slice(0, 5).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[10px] font-semibold transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'text-navy-800/75 dark:text-slate-300'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                <span>{item.shortLabel}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
