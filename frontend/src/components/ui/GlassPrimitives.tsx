import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, FlaskConical, Moon, Radio, RefreshCw, Sun, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { DEVICE_STATUS_META } from '../../utils/formatters';
import type { DeviceStatus } from '../../types';

export const GlassCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  strong?: boolean;
}> = ({ children, className = '', strong = false }) => (
  <div className={`${strong ? 'glass-card-strong' : 'glass-card'} ${className}`}>{children}</div>
);

export const DeviceStatusBadge: React.FC<{ status: DeviceStatus; compact?: boolean }> = ({
  status,
  compact = false,
}) => {
  const meta = DEVICE_STATUS_META[status] || DEVICE_STATUS_META.offline;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${
        compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      } ${meta.badgeClass}`}
    >
      <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  );
};

export const DataSourceBadge: React.FC<{ isSimulated: boolean; compact?: boolean }> = ({
  isSimulated,
  compact = false,
}) => {
  if (isSimulated) {
    return (
      <span
        title="Data ini dihasilkan oleh simulator pengembangan, bukan pembacaan aktual ESP32."
        className={`inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/20 font-semibold text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/20 dark:text-amber-200 ${
          compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
        }`}
      >
        <FlaskConical className="h-3.5 w-3.5" />
        Data Simulasi
      </span>
    );
  }
  return (
    <span
      title="Data berasal langsung dari pengiriman sensor ESP32 DevKit V1."
      className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-500/20 font-semibold text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-500/20 dark:text-emerald-200 ${
        compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      }`}
    >
      <Radio className="h-3.5 w-3.5 animate-pulse" />
      Data Sensor ESP32
    </span>
  );
};

export const ThemeToggleButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={theme === 'light' ? 'Beralih ke Mode Gelap' : 'Beralih ke Mode Terang'}
      aria-label={theme === 'light' ? 'Beralih ke Mode Gelap' : 'Beralih ke Mode Terang'}
      className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/75 bg-white/55 text-navy-800 backdrop-blur-md transition-all hover:bg-white/85 dark:border-white/15 dark:bg-slate-800/60 dark:text-amber-300 dark:hover:bg-slate-800/90 ${className}`}
    >
      {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
    </button>
  );
};

export const LoadingState: React.FC<{ message?: string }> = ({
  message = 'Memuat data lingkungan...',
}) => (
  <GlassCard className="flex flex-col items-center justify-center gap-3 p-12 text-center">
    <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500/25 border-t-indigo-600 dark:border-indigo-400/20 dark:border-t-indigo-400" />
    <p className="text-sm font-medium text-muted-glass">{message}</p>
  </GlassCard>
);

export const ErrorState: React.FC<{ message: string; onRetry?: () => void }> = ({
  message,
  onRetry,
}) => (
  <GlassCard className="flex flex-col items-center justify-center gap-4 p-10 text-center">
    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-300">
      <AlertCircle className="h-6 w-6" />
    </div>
    <div className="max-w-md">
      <h3 className="text-base font-bold text-navy-900 dark:text-white">Gagal Memuat Data</h3>
      <p className="mt-1 text-sm text-muted-glass">{message}</p>
    </div>
    {onRetry && (
      <button type="button" onClick={onRetry} className="glass-btn-primary">
        <RefreshCw className="h-4 w-4" />
        Coba Lagi
      </button>
    )}
  </GlassCard>
);

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}> = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Batal',
  danger = false,
  loading = false,
  onConfirm,
  onClose,
}) => (
  <AnimatePresence>
    {open && (
      <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-navy-950/45 backdrop-blur-sm"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          className="relative z-10 w-full max-w-md rounded-[28px] border border-white/30 bg-slate-950/80 p-6 text-white shadow-2xl backdrop-blur-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-lg font-bold text-white">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup dialog"
              className="rounded-xl p-1.5 text-white/70 hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-white/80">{description}</p>
          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className={
                danger
                  ? 'rounded-full border border-rose-300/40 bg-rose-500/80 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500'
                  : 'rounded-full bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-white/90'
              }
            >
              {loading ? 'Memproses...' : confirmLabel}
            </button>
          </div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

