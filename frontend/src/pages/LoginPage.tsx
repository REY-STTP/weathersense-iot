import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck, X } from 'lucide-react';
import { FloatingBackground } from '../components/glass/FloatingBackground';
import { WeatherSenseLogo } from '../components/ui/WeatherSenseLogo';
import { ThemeToggleButton } from '../components/ui/GlassPrimitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { ApiError } from '../services/api';

export const LoginPage: React.FC = () => {
  const { login, isAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = (location.state as { from?: string } | null)?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Modal Lupa Kata Sandi
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotResponse, setForgotResponse] = useState<string | null>(null);
  const [forgotError, setForgotError] = useState<string | null>(null);

  React.useEffect(() => {
    if (isAdmin) {
      navigate(redirectPath, { replace: true });
    }
  }, [isAdmin, navigate, redirectPath]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setFormError('Alamat email Admin wajib diisi.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Format alamat email tidak valid.');
      return;
    }
    if (!password) {
      setFormError('Kata sandi wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: trimmedEmail, password, rememberMe });
      showToast('success', 'Login Berhasil', `Selamat datang kembali, ${user.fullName}.`);
      navigate(redirectPath, { replace: true });
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Gagal masuk ke sistem. Periksa kembali kredensial Anda.';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    setForgotResponse(null);
    if (!forgotEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail.trim())) {
      setForgotError('Masukkan alamat email Admin yang valid.');
      return;
    }
    setForgotLoading(true);
    try {
      const res = await authService.requestPasswordReset(forgotEmail.trim());
      setForgotResponse(res.message);
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : 'Gagal memproses permintaan.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <FloatingBackground variant="auth" />

      {/* Top Navigation & Theme Toggle */}
      <div className="fixed top-4 left-4 right-4 z-20 flex items-center justify-between max-w-6xl mx-auto">
        <Link
          to="/"
          className="glass-btn-secondary !px-3.5 !py-2 text-xs sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Dashboard Publik</span>
        </Link>
        <ThemeToggleButton />
      </div>

      {/* Main Glass Login Card */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="glass-card-strong w-full max-w-[440px] p-7 sm:p-10 mt-10 sm:mt-0"
      >
        {/* Brand Logo */}
        <div className="flex flex-col items-center text-center">
          <WeatherSenseLogo size="lg" />
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-indigo-400/35 bg-indigo-500/10 px-3 py-1 text-[11px] font-semibold text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/20 dark:text-indigo-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Portal Khusus Administrator
          </div>
          <h1 className="heading-navy mt-4 text-2xl sm:text-[28px] leading-tight">
            Selamat Datang Kembali
          </h1>
          <p className="mt-1.5 text-sm text-muted-glass">
            Masuk untuk mengelola perangkat ESP32, lokasi sensor, dan konfigurasi WeatherSense.
          </p>
        </div>

        {/* Form Error Alert */}
        <AnimatePresence>
          {formError && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-5 overflow-hidden rounded-2xl border border-rose-400/50 bg-rose-500/15 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-400/30 dark:bg-rose-500/20 dark:text-rose-200"
            >
              {formError}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Login Form */}
        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-navy-800/80 dark:text-slate-300"
            >
              Email Admin
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-500/80 dark:text-indigo-300" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="admin@weathersense.local"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="glass-input pl-11"
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-navy-800/80 dark:text-slate-300"
            >
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-500/80 dark:text-indigo-300" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Masukkan kata sandi Anda"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="glass-input pl-11 pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-1.5 text-slate-500 transition-colors hover:bg-white/50 hover:text-navy-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 text-xs sm:text-sm">
            <label className="inline-flex cursor-pointer items-center gap-2 select-none text-muted-glass">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Ingat saya</span>
            </label>
            <button
              type="button"
              onClick={() => {
                setForgotEmail(email);
                setForgotResponse(null);
                setForgotError(null);
                setForgotOpen(true);
              }}
              className="font-semibold text-indigo-600 transition-colors hover:text-indigo-800 dark:text-indigo-300 dark:hover:text-indigo-200"
            >
              Lupa kata sandi?
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="glass-btn-primary mt-2 w-full py-3.5 text-sm tracking-wide"
          >
            {submitting ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Memverifikasi...
              </>
            ) : (
              'Masuk'
            )}
          </button>
        </form>

        <div className="mt-6 border-t border-white/50 pt-5 text-center text-xs text-muted-glass dark:border-white/10">
          Pengunjung publik tidak perlu masuk untuk memantau data cuaca lokal.{' '}
          <Link
            to="/"
            className="font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
          >
            Lihat Dashboard Publik
          </Link>
        </div>
      </motion.div>

      {/* Modal Lupa Kata Sandi */}
      <AnimatePresence>
        {forgotOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setForgotOpen(false)}
              className="absolute inset-0 bg-navy-950/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 14 }}
              className="glass-card-strong relative z-10 w-full max-w-md p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-navy-900 dark:text-white">
                      Pemulihan Kata Sandi Admin
                    </h2>
                    <p className="text-xs text-muted-glass">Panduan reset akses administrator</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  aria-label="Tutup modal"
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-white/50 hover:text-navy-900 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleForgotSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy-800 dark:text-slate-300">
                    Alamat Email Terdaftar
                  </label>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="admin@weathersense.local"
                    className="glass-input"
                    required
                  />
                </div>

                {forgotError && (
                  <p className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-700 dark:text-rose-200">
                    {forgotError}
                  </p>
                )}

                {forgotResponse && (
                  <div className="rounded-2xl border border-indigo-400/30 bg-indigo-500/10 p-3.5 text-xs leading-relaxed text-navy-800 dark:text-indigo-100">
                    {forgotResponse}
                  </div>
                )}

                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setForgotOpen(false)}
                    className="glass-btn-secondary"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="glass-btn-primary"
                  >
                    {forgotLoading ? 'Memproses...' : 'Kirim Permintaan'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

