import type { DeviceStatus } from '../types';

export function formatDateTimeID(iso: string | Date | null | undefined): string {
  if (!iso) return 'Belum tersedia';
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return 'Tidak valid';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(d);
}

export function formatFullDateID(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatCompactDateID(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function formatTimeShort(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return '--:--';
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatTimeSeconds(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}

export function formatRelativeTimeID(iso: string | null | undefined): string {
  if (!iso) return 'Belum pernah terhubung';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 10) return 'Baru saja';
  if (diffSec < 60) return `${diffSec} detik lalu`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay} hari lalu`;
}

export function formatNumberID(value: number | null | undefined, decimals = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatIntegerID(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('id-ID').format(Math.round(value));
}

export const DEVICE_STATUS_META: Record<
  DeviceStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  online: {
    label: 'Aktif / Online',
    dotClass: 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]',
    badgeClass:
      'bg-emerald-500/15 text-emerald-700 border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/30',
  },
  offline: {
    label: 'Offline',
    dotClass: 'bg-slate-400',
    badgeClass:
      'bg-slate-500/15 text-slate-700 border-slate-400/40 dark:bg-slate-500/25 dark:text-slate-300 dark:border-slate-500/30',
  },
  maintenance: {
    label: 'Pemeliharaan',
    dotClass: 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.7)]',
    badgeClass:
      'bg-amber-500/15 text-amber-800 border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/30',
  },
  inactive: {
    label: 'Nonaktif',
    dotClass: 'bg-rose-500',
    badgeClass:
      'bg-rose-500/15 text-rose-700 border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200 dark:border-rose-400/30',
  },
};

export function formatUptimeID(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h} jam ${m} menit`;
  if (m > 0) return `${m} menit ${s} detik`;
  return `${s} detik`;
}

