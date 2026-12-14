import React from 'react';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import type { Device } from '../../types';

interface StationMapCardProps {
  device: Device | null;
  height?: number;
}

/**
 * Peta lokasi stasiun sensor interaktif berbasis OpenStreetMap Embed
 * tanpa ketergantungan library peta eksternal berat.
 */
export const StationMapCard: React.FC<StationMapCardProps> = React.memo(
  ({ device, height = 220 }) => {
    if (!device || device.latitude === null || device.longitude === null) {
      return null;
    }

    const lat = Number(device.latitude);
    const lon = Number(device.longitude);
    const delta = 0.008;
    const bbox = `${(lon - delta).toFixed(5)},${(lat - delta).toFixed(5)},${(lon + delta).toFixed(5)},${(lat + delta).toFixed(5)}`;
    const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(
      bbox
    )}&layer=mapnik&marker=${lat.toFixed(6)},${lon.toFixed(6)}`;
    const gmapsUrl = `https://www.google.com/maps?q=${lat.toFixed(6)},${lon.toFixed(6)}`;

    return (
      <section className="liquid-glass-card p-4 sm:p-5 text-white">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-sky-500 text-white shadow-md ring-1 ring-white/35">
              <MapPin className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold sf-display text-white">
                Peta Lokasi Stasiun • {device.locationName}
              </h2>
              <p className="truncate text-[11px] text-white/75">
                {device.address || 'Koordinat titik pemasangan sensor ESP32'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 font-mono text-[11px] text-white/85">
              <Navigation className="h-3 w-3 text-emerald-300" />
              {lat.toFixed(5)}, {lon.toFixed(5)}
            </span>
            <a
              href={gmapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-white/25"
            >
              Buka Maps
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        <div
          className="relative z-10 mt-3 overflow-hidden rounded-2xl border border-white/25 bg-slate-900/40"
          style={{ height }}
        >
          <iframe
            title={`Peta lokasi ${device.locationName}`}
            src={embedUrl}
            className="h-full w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    );
  },
  (prev, next) =>
    prev.height === next.height &&
    prev.device?.id === next.device?.id &&
    prev.device?.latitude === next.device?.latitude &&
    prev.device?.longitude === next.device?.longitude &&
    prev.device?.locationName === next.device?.locationName &&
    prev.device?.address === next.device?.address
);
