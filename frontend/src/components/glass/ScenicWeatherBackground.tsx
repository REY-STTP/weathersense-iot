import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { useWeatherScene } from '../../context/WeatherSceneContext';

/**
 * Latar pemandangan foto resolusi tinggi yang berubah otomatis sesuai kondisi cuaca
 * dari pembacaan sensor internal (cerah, terik, mendung, lembap/berkabut, senja, malam).
 */
export const ScenicWeatherBackground: React.FC = () => {
  const { theme } = useTheme();
  const { scene } = useWeatherScene();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
      style={{ background: scene.fallbackGradient }}
    >
      <AnimatePresence mode="sync">
        <motion.div
          key={scene.key}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.05, ease: 'easeInOut' }}
          className="absolute inset-0"
        >
          <img
            src={scene.imageUrl}
            alt=""
            className="h-full w-full object-cover object-center animate-ken-burns"
          />
        </motion.div>
      </AnimatePresence>

      {/* Subtle atmospheric color glow */}
      <div
        className="absolute -top-24 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full blur-3xl transition-colors duration-1000"
        style={{ background: scene.accentGlow }}
      />

      {/* Optical readability scrim adaptive for Light & Dark modes */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{
          background: theme === 'dark' ? scene.scrimDark : scene.scrimLight,
        }}
      />
    </div>
  );
};
