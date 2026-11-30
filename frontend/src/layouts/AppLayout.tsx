import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Clock,
  CloudSun,
  Cpu,
  History,
  LayoutDashboard,
  LogIn,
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
import { WeatherConditionIcon } from '../components/ui/WeatherIcons';
import { ThemeToggleButton } from '../components/ui/GlassPrimitives';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useWeatherScene } from '../context/WeatherSceneContext';
import { useLiveClock } from '../hooks/useLiveClock';
import { formatFullDateID, formatTimeSeconds } from '../utils/formatters';

interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Beranda Cuaca', shortLabel: 'Beranda', icon: CloudSun },
  { to: '/live', label: 'Live Monitoring', shortLabel: 'Live', icon: Activity },
  { to: '/history', label: 'Historical Data', shortLabel: 'Riwayat', icon: History },
  { to: '/analysis', label: 'Analisis Lingkungan', shortLabel: 'Analisis', icon: Sparkles },
  { to: '/devices', label: 'Manajemen Perangkat', shortLabel: 'Perangkat', icon: Cpu, adminOnly: true },
  { to: '/settings', label: 'Pengaturan Sistem', shortLabel: 'Setelan', icon: SlidersHorizontal, adminOnly: true },
];

const PAGE_TITLES: Record<string, string> = {
  '/': 'Dashboard Utama',
  '/live': 'Live Monitoring Real-Time',
  '/history': 'Riwayat Data Sensor',
  '/analysis': 'Analisis Kondisi Lingkungan',
  '/devices': 'Manajemen Perangkat IoT',
  '/settings': 'Pengaturan Sistem Admin',
};

export const AppLayout: React.FC = () => {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { scene, activeSceneKey } = useWeatherScene();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const now = useLiveClock();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);
  const isHomeRoute = location.pathname === '/';

  const currentTitle = location.pathname.startsWith('/devices/')
    ? 'Detail Perangkat IoT'
    : PAGE_TITLES[location.pathname] || 'WeatherSense';

  const handleLogout = () => {
    logout();
    setDrawerOpen(false);
    showToast('info', 'Keluar dari Sesi Admin', 'Anda sekarang berada dalam mode akses publik (hanya baca).');
    if (location.pathname.startsWith('/devices') || location.pathname.startsWith('/settings')) {
      navigate('/');
    }
  };

  /* ============================================================================
   * LAYOUT HALAMAN USER / PUBLIK (KONSISTEN DI SEMUA HALAMAN PUBLIK):
   * - Tanpa sidebar, latar foto pemandangan cuaca dinamis, kapsul Liquid Glass
   * ============================================================================ */
  if (!isAdmin) {
    return (
      <div className="scenic-shell relative min-h-screen w-full overflow-x-hidden">
        <ScenicWeatherBackground />

        {/* Floating Liquid Glass Top Header */}
        <header className="sticky top-0 z-30 px-3 pt-2.5 sm:px-5 sm:pt-3">
          <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-2.5 liquid-glass-nav px-3.5 py-2 sm:px-4">
            <Link to="/" className="shrink-0">
              <WeatherSenseLogo size="sm" variant="scenic" />
            </Link>

            {/* Navigasi Kapsul Publik */}
            <nav
              aria-label="Navigasi publik"
              className="hidden md:flex items-center gap-1 rounded-full border border-white/20 bg-white/10 p-1"
            >
              {visibleItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                        isActive
                          ? 'bg-white text-navy-900 shadow-md'
                          : 'text-white/90 hover:bg-white/15 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.shortLabel}</span>
                  </NavLink>
                );
              })}
            </nav>

            {/* Indikator Cuaca + Jam + Toggle Tema + Masuk Admin */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/90">
                <WeatherConditionIcon sceneKey={activeSceneKey} size="sm" withBadge={false} />
                {scene.shortLabel}
              </span>

              <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium tabular-nums text-white/90">
                <Clock className="h-3.5 w-3.5 text-sky-200" />
                {formatTimeSeconds(now)} WIB
              </span>

              <button
                type="button"
                onClick={toggleTheme}
                title={theme === 'light' ? 'Beralih ke Mode Gelap' : 'Beralih ke Mode Terang'}
                aria-label={theme === 'light' ? 'Beralih ke Mode Gelap' : 'Beralih ke Mode Terang'}
                className="liquid-glass-pill inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center text-white"
              >
                {theme === 'light' ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4 text-amber-300" />
                )}
              </button>

              <Link
                to="/login"
                className="liquid-glass-pill inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold text-white hover:bg-white/30"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Masuk Admin</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Konten Utama Publik — lebar & kepadatan konsisten di seluruh rute */}
        <main className="mx-auto w-full max-w-[1280px] px-3 py-3.5 pb-24 sm:px-5 sm:py-4 md:pb-8">
          {!isHomeRoute && (
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 px-1 text-white">
              <div>
                <h1 className="text-lg sm:text-xl font-bold sf-display scenic-text-shadow">
                  {currentTitle}
                </h1>
                <p className="text-xs text-white/80 scenic-text-shadow">
                  {formatFullDateID(now)} • {formatTimeSeconds(now)} WIB
                </p>
              </div>
            </div>
          )}
          <Outlet />
        </main>

        {/* Mobile Floating Liquid Glass Dock */}
        <nav aria-label="Navigasi cepat mobile" className="fixed bottom-2.5 left-3 right-3 z-30 md:hidden">
          <div className="liquid-glass-nav mx-auto flex max-w-md items-center justify-around px-1.5 py-1.5">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `flex flex-col items-center gap-0.5 rounded-2xl px-3.5 py-1.5 text-[10px] font-semibold transition-all ${
                      isActive ? 'bg-white text-navy-900 shadow-md' : 'text-white/85 hover:text-white'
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
  }

  /* ============================================================================
   * LAYOUT ADMINISTRATOR (Sidebar Lengkap + Liquid Glass + SF Pro)
   * ============================================================================ */
  const adminNavItems = NAV_ITEMS.map((item) =>
    item.to === '/' ? { ...item, label: 'Dashboard Admin', icon: LayoutDashboard } : item
  );

  const renderAdminNavLinks = (onNavigate?: () => void) => (
    <nav className="space-y-1" aria-label="Navigasi administrator">
      {adminNavItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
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

      <div className="mx-auto flex min-h-screen max-w-[1560px]">
        <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col p-3.5">
          <div className="glass-card-strong sticky top-3.5 flex h-[calc(100vh-1.75rem)] flex-col justify-between p-4">
            <div>
              <Link to="/" className="block px-1">
                <WeatherSenseLogo size="md" showTagline />
              </Link>
              <div className="mt-5">
                <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Menu Administrator
                </p>
                {renderAdminNavLinks()}
              </div>
            </div>

            {user && (
              <div className="pt-3.5 border-t border-white/50 dark:border-white/10">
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
              </div>
            )}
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

              {user && (
                <div className="border-t border-white/40 pt-4 dark:border-white/10 space-y-3">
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
                </div>
              )}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Admin Mobile Bottom Navigation */}
      <nav aria-label="Navigasi cepat mobile admin" className="fixed bottom-2.5 left-3 right-3 z-30 lg:hidden">
        <div className="glass-card-strong flex items-center justify-around px-1.5 py-1.5 rounded-2xl">
          {adminNavItems.slice(0, 5).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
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
