import React from 'react';
import { CloudSun, Radio } from 'lucide-react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  variant?: 'default' | 'scenic';
}

export const WeatherSenseLogo: React.FC<LogoProps> = ({
  size = 'md',
  showTagline = false,
  variant = 'default',
}) => {
  const iconBox =
    size === 'lg'
      ? 'h-12 w-12 rounded-2xl'
      : size === 'sm'
      ? 'h-9 w-9 rounded-xl'
      : 'h-10 w-10 rounded-2xl';
  const iconSize = size === 'lg' ? 'h-6 w-6' : size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const titleSize = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg';
  const isScenic = variant === 'scenic';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`${iconBox} relative flex items-center justify-center text-white shadow-btn-glow shrink-0 ${
          isScenic ? 'border border-white/40 backdrop-blur-md' : ''
        }`}
        style={{
          background: isScenic
            ? 'linear-gradient(135deg, rgba(255,255,255,0.34) 0%, rgba(125,180,255,0.28) 100%)'
            : 'linear-gradient(135deg, #5c6cf6 0%, #745ce8 55%, #3b9ef6 100%)',
        }}
      >
        <CloudSun className={iconSize} />
        <Radio className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full bg-white p-0.5 text-indigo-600 shadow dark:bg-slate-900 dark:text-indigo-300" />
      </div>
      <div className="leading-tight">
        <div
          className={`${titleSize} font-bold sf-display ${
            isScenic ? 'text-white scenic-text-shadow' : 'text-navy-900 dark:text-white'
          }`}
        >
          Weather
          <span
            className={
              isScenic
                ? 'text-sky-100 font-semibold'
                : 'bg-gradient-to-r from-indigo-600 to-sky-500 bg-clip-text text-transparent dark:from-indigo-300 dark:to-sky-300'
            }
          >
            Sense
          </span>
        </div>
        {showTagline && (
          <p
            className={`text-[11px] font-medium ${
              isScenic ? 'text-white/75' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            IoT Mini Weather Station
          </p>
        )}
      </div>
    </div>
  );
};
