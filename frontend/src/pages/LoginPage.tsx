import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, Lock, Moon, Sun, User } from 'lucide-react';
import { ScenicWeatherBackground } from '../components/glass/ScenicWeatherBackground';
import { WeatherSenseLogo } from '../components/ui/WeatherSenseLogo';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../services/api';

/**
 * Halaman Login Khusus Admin (/admin) — Ultra-minimalis
 * Latar pemandangan cuaca dinamis + kartu Liquid Glass + hanya Username & Password
 */
export const LoginPage: React.FC = () => {
  const { login, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const targetPath = location.pathname.startsWith('/admin') ? location.pathname : '/admin';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  React.useEffect(() => {
    if (isAdmin) {
      navigate(targetPath, { replace: true });
    }
  }, [isAdmin, navigate, targetPath]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedUsername = username.trim();
    if (!trimmedUsername) {
      setFormError('Username wajib diisi.');
      return;
    }
    if (!password) {
      setFormError('Password wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ username: trimmedUsername, password, rememberMe: true });
      showToast('success', 'Login Berhasil', `Selamat datang, ${user.fullName}.`);
      navigate(targetPath, { replace: true });
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Username atau password tidak sesuai.';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="scenic-shell relative flex min-h-screen items-center justify-center px-4 py-8">
      <ScenicWeatherBackground />

      {/* Tombol Tema Minimalis */}
      <button
        type="button"
        onClick={toggleTheme}
        title={theme === 'light' ? 'Mode Gelap' : 'Mode Terang'}
        aria-label={theme === 'light' ? 'Beralih ke Mode Gelap' : 'Beralih ke Mode Terang'}
        className="fixed right-5 top-5 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-xl transition-all hover:bg-white/25 active:scale-95"
      >
        {theme === 'light' ? (
          <Moon className="h-4 w-4" />
        ) : (
          <Sun className="h-4 w-4 text-amber-300" />
        )}
      </button>

      {/* Kartu Login Liquid Glass Minimalis */}
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="liquid-glass-card w-full max-w-[380px] p-7 sm:p-8 text-white"
      >
        <div className="relative z-10 flex flex-col items-center text-center">
          <WeatherSenseLogo size="md" variant="scenic" />
          <h1 className="mt-5 text-xl font-semibold tracking-tight sf-display text-white scenic-text-shadow">
            Masuk Admin
          </h1>
        </div>

        <AnimatePresence>
          {formError && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="relative z-10 mt-4 overflow-hidden rounded-2xl border border-rose-300/40 bg-rose-500/25 px-3.5 py-2.5 text-center text-xs font-medium text-rose-100"
            >
              {formError}
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} noValidate className="relative z-10 mt-6 space-y-3.5">
          <div className="relative">
            <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/70" />
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-2xl border border-white/25 bg-white/15 py-3 pl-11 pr-4 text-sm text-white placeholder:text-white/60 backdrop-blur-md transition-all focus:border-white/55 focus:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/20"
              required
            />
          </div>

          <div className="relative">
            <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/70" />
            <input
              id="admin-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-2xl border border-white/25 bg-white/15 py-3 pl-11 pr-11 text-sm text-white placeholder:text-white/60 backdrop-blur-md transition-all focus:border-white/55 focus:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/20"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-1.5 text-white/70 transition-colors hover:bg-white/15 hover:text-white"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3 text-sm font-semibold text-navy-900 shadow-lg transition-all hover:bg-white/90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-navy-900/30 border-t-navy-900" />
                Memverifikasi...
              </>
            ) : (
              'Masuk'
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
};
