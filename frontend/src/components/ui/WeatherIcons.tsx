import React from 'react';
import {
  Cloud,
  CloudFog,
  CloudRain,
  CloudSun,
  Droplets,
  Gauge,
  Moon,
  MoonStar,
  Sun,
  SunDim,
  SunMedium,
  Sunset,
  Thermometer,
} from 'lucide-react';
import type { WeatherSceneKey } from '../../utils/weatherScene';

interface WeatherIconProps {
  sceneKey: WeatherSceneKey;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  withBadge?: boolean;
}

const SCENE_ICON_META: Record<
  WeatherSceneKey,
  {
    Icon: React.FC<{ className?: string }>;
    badgeGradient: string;
    iconColor: string;
  }
> = {
  sunny: {
    Icon: Sun,
    badgeGradient: 'from-amber-400 via-yellow-400 to-orange-400',
    iconColor: 'text-amber-200',
  },
  hot: {
    Icon: SunMedium,
    badgeGradient: 'from-orange-400 via-amber-500 to-rose-500',
    iconColor: 'text-amber-200',
  },
  cloudy: {
    Icon: CloudSun,
    badgeGradient: 'from-sky-400 via-slate-400 to-indigo-400',
    iconColor: 'text-sky-100',
  },
  rainy: {
    Icon: CloudRain,
    badgeGradient: 'from-sky-500 via-blue-600 to-indigo-700',
    iconColor: 'text-sky-200',
  },
  misty: {
    Icon: CloudFog,
    badgeGradient: 'from-teal-400 via-cyan-500 to-slate-400',
    iconColor: 'text-teal-100',
  },
  dusk: {
    Icon: Sunset,
    badgeGradient: 'from-indigo-500 via-purple-500 to-amber-400',
    iconColor: 'text-amber-200',
  },
  night: {
    Icon: MoonStar,
    badgeGradient: 'from-indigo-600 via-blue-700 to-slate-800',
    iconColor: 'text-indigo-200',
  },
};

export const WeatherConditionIcon: React.FC<WeatherIconProps> = ({
  sceneKey,
  size = 'md',
  withBadge = true,
}) => {
  const meta = SCENE_ICON_META[sceneKey] || SCENE_ICON_META.sunny;
  const Icon = meta.Icon;

  const sizeMap = {
    sm: { box: 'h-8 w-8 rounded-xl', icon: 'h-4 w-4' },
    md: { box: 'h-10 w-10 rounded-2xl', icon: 'h-5 w-5' },
    lg: { box: 'h-12 w-12 rounded-2xl', icon: 'h-6 w-6' },
    xl: { box: 'h-16 w-16 rounded-3xl', icon: 'h-9 w-9' },
  }[size];

  if (!withBadge) {
    return <Icon className={`${sizeMap.icon} ${meta.iconColor}`} />;
  }

  return (
    <div
      className={`${sizeMap.box} relative flex shrink-0 items-center justify-center bg-gradient-to-br ${meta.badgeGradient} text-white shadow-lg ring-1 ring-white/40`}
    >
      <Icon className={sizeMap.icon} />
    </div>
  );
};

export const LightLevelIcon: React.FC<{ lightRaw?: number | null; className?: string }> = ({
  lightRaw,
  className = 'h-5 w-5',
}) => {
  const val = Number(lightRaw ?? 0);
  if (val < 600) return <Moon className={className} />;
  if (val < 1600) return <SunDim className={className} />;
  if (val < 2800) return <Cloud className={className} />;
  return <Sun className={className} />;
};

export const SensorIconBadge: React.FC<{
  kind: 'temperature' | 'humidity' | 'light' | 'rain' | 'comfort';
  lightRaw?: number | null;
  size?: 'sm' | 'md';
}> = ({ kind, lightRaw, size = 'md' }) => {
  const box = size === 'sm' ? 'h-9 w-9 rounded-xl' : 'h-10 w-10 rounded-2xl';
  const ic = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  if (kind === 'temperature') {
    return (
      <div
        className={`${box} flex shrink-0 items-center justify-center bg-gradient-to-br from-orange-400 to-rose-500 text-white shadow-md ring-1 ring-white/35`}
      >
        <Thermometer className={ic} />
      </div>
    );
  }
  if (kind === 'humidity') {
    return (
      <div
        className={`${box} flex shrink-0 items-center justify-center bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-md ring-1 ring-white/35`}
      >
        <Droplets className={ic} />
      </div>
    );
  }
  if (kind === 'light') {
    return (
      <div
        className={`${box} flex shrink-0 items-center justify-center bg-gradient-to-br from-amber-400 to-violet-500 text-white shadow-md ring-1 ring-white/35`}
      >
        <LightLevelIcon lightRaw={lightRaw} className={ic} />
      </div>
    );
  }
  if (kind === 'rain') {
    return (
      <div
        className={`${box} flex shrink-0 items-center justify-center bg-gradient-to-br from-cyan-400 via-sky-500 to-indigo-600 text-white shadow-md ring-1 ring-white/35`}
      >
        <CloudRain className={ic} />
      </div>
    );
  }
  return (
    <div
      className={`${box} flex shrink-0 items-center justify-center bg-gradient-to-br from-indigo-500 to-cyan-400 text-white shadow-md ring-1 ring-white/35`}
    >
      <Gauge className={ic} />
    </div>
  );
};
