import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, MapPin, Search, X } from 'lucide-react';
import { useWeatherScene } from '../../context/WeatherSceneContext';
import type { Device } from '../../types';

export const LocationSearchBar: React.FC = () => {
  const { devices, selectedDeviceId, setSelectedDeviceId } = useWeatherScene();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredDevices = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return devices;
    return devices.filter(
      (d) =>
        d.locationName.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        d.address.toLowerCase().includes(q) ||
        d.deviceCode.toLowerCase().includes(q)
    );
  }, [devices, query]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query, open]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (device: Device) => {
    setSelectedDeviceId(device.id);
    setQuery('');
    setOpen(false);
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true);
      return;
    }
    if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (filteredDevices.length ? (prev + 1) % filteredDevices.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredDevices.length ? (prev - 1 + filteredDevices.length) % filteredDevices.length : 0
      );
    } else if (e.key === 'Enter' && filteredDevices[highlightedIndex]) {
      e.preventDefault();
      handleSelect(filteredDevices[highlightedIndex]);
    }
  };

  const activeDevice = devices.find((d) => d.id === selectedDeviceId);

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-white/75" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          aria-label="Cari lokasi stasiun cuaca"
          placeholder={
            activeDevice
              ? `Cari lokasi... (${activeDevice.locationName})`
              : devices.length === 0
              ? 'Belum ada lokasi terdaftar...'
              : 'Cari lokasi stasiun cuaca...'
          }
          className="w-full rounded-full border border-white/25 bg-white/15 py-2 pl-10 pr-9 text-xs sm:text-sm text-white placeholder:text-white/65 backdrop-blur-md transition-all focus:border-white/55 focus:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white/25"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Bersihkan pencarian"
            className="absolute right-2.5 rounded-full p-1 text-white/75 hover:bg-white/15 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Dropdown Hasil Pencarian Lokasi (Liquid Glass) */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-white/30 bg-slate-950/75 p-1.5 text-white shadow-2xl backdrop-blur-2xl"
          >
            <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/60">
              Lokasi Stasiun Terdaftar ({filteredDevices.length})
            </p>

            {filteredDevices.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-white/75">
                {devices.length === 0
                  ? 'Belum ada lokasi pemantauan yang ditambahkan oleh Admin.'
                  : `Lokasi "${query}" tidak ditemukan pada stasiun WeatherSense.`}
              </div>
            ) : (
              <ul role="listbox" className="max-h-64 space-y-0.5 overflow-y-auto">
                {filteredDevices.map((dev, idx) => {
                  const isSelected = dev.id === selectedDeviceId;
                  const isHighlighted = idx === highlightedIndex;
                  return (
                    <li key={dev.id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(dev)}
                        onMouseEnter={() => setHighlightedIndex(idx)}
                        className={`flex w-full items-start justify-between gap-2.5 rounded-xl px-3 py-2 text-left transition-colors ${
                          isHighlighted ? 'bg-white/20' : 'hover:bg-white/15'
                        }`}
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-white">
                              {dev.locationName}
                            </p>
                            <p className="truncate text-[11px] text-white/65">{dev.address}</p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              dev.status === 'online' ? 'bg-emerald-400' : 'bg-slate-400'
                            }`}
                          />
                          {isSelected && <Check className="h-3.5 w-3.5 text-sky-300" />}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
