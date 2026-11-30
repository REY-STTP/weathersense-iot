import React from 'react';

interface FloatingBackgroundProps {
  variant?: 'default' | 'auth';
}

/**
 * Latar belakang khas WeatherSense:
 * Gradient lavender & biru muda + lingkaran gradient biru melayang lembut
 */
export const FloatingBackground: React.FC<FloatingBackgroundProps> = ({ variant = 'default' }) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Ambient soft blobs */}
      <div
        className="absolute -top-28 -left-24 h-[440px] w-[440px] rounded-full opacity-75 blur-3xl animate-float-slow dark:opacity-30"
        style={{
          background:
            'radial-gradient(circle at 35% 35%, rgba(124, 155, 255, 0.72), rgba(167, 139, 250, 0.35) 60%, transparent 80%)',
        }}
      />
      <div
        className="absolute top-[22%] -right-28 h-[480px] w-[480px] rounded-full opacity-70 blur-3xl animate-float-medium dark:opacity-25"
        style={{
          background:
            'radial-gradient(circle at 40% 40%, rgba(96, 165, 250, 0.65), rgba(139, 92, 246, 0.32) 60%, transparent 82%)',
        }}
      />
      <div
        className="absolute -bottom-36 left-[28%] h-[420px] w-[420px] rounded-full opacity-65 blur-3xl animate-float-slow dark:opacity-25"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(147, 197, 253, 0.68), rgba(196, 181, 253, 0.38) 60%, transparent 82%)',
        }}
      />

      {/* Crisp floating blue gradient circles — identitas utama halaman login & tema glassmorphism */}
      {variant === 'auth' ? (
        <>
          <div
            className="absolute top-[10%] left-[12%] h-36 w-36 rounded-full shadow-lg animate-float-slow opacity-85 dark:opacity-45"
            style={{
              background: 'linear-gradient(135deg, #60a5fa 0%, #6366f1 100%)',
            }}
          />
          <div
            className="absolute bottom-[12%] right-[13%] h-52 w-52 rounded-full shadow-xl animate-float-medium opacity-80 dark:opacity-40"
            style={{
              background: 'linear-gradient(135deg, #818cf8 0%, #38bdf8 100%)',
            }}
          />
          <div
            className="absolute top-[60%] left-[8%] h-20 w-20 rounded-full opacity-75 animate-float-medium dark:opacity-35"
            style={{
              background: 'linear-gradient(135deg, #a78bfa 0%, #60a5fa 100%)',
            }}
          />
          <div
            className="absolute top-[16%] right-[19%] h-14 w-14 rounded-full opacity-80 animate-float-slow dark:opacity-35"
            style={{
              background: 'linear-gradient(135deg, #38bdf8 0%, #818cf8 100%)',
            }}
          />
        </>
      ) : (
        <>
          <div
            className="absolute top-24 right-[10%] h-28 w-28 rounded-full opacity-35 blur-[2px] animate-float-slow dark:opacity-20"
            style={{
              background: 'linear-gradient(135deg, #60a5fa 0%, #6366f1 100%)',
            }}
          />
          <div
            className="absolute bottom-16 left-[18%] h-20 w-20 rounded-full opacity-30 blur-[1px] animate-float-medium dark:opacity-15"
            style={{
              background: 'linear-gradient(135deg, #a78bfa 0%, #38bdf8 100%)',
            }}
          />
        </>
      )}
    </div>
  );
};

