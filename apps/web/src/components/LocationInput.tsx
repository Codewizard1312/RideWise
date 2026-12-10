'use client';

import { Crosshair, Loader2, Map as MapIcon, MapPin, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AutocompleteSuggestion, LocationPoint } from '@ridewise/shared-types';
import { MapPickerModal } from '@/components/MapPickerModal';
import { ridewiseApi } from '@/lib/api';

interface LocationInputProps {
  label: string;
  placeholder: string;
  value: LocationPoint | null;
  otherPoint?: LocationPoint | null;
  onChange: (point: LocationPoint) => void;
  showCurrentLocation?: boolean;
  accentColor?: 'purple' | 'green';
}

export function LocationInput({
  label,
  placeholder,
  value,
  otherPoint = null,
  onChange,
  showCurrentLocation = false,
  accentColor = 'purple',
}: LocationInputProps) {
  const [query, setQuery] = useState(value?.label ?? '');
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [mapModalOpen, setMapModalOpen] = useState(false);

  const target: 'pickup' | 'destination' =
    accentColor === 'green' ? 'destination' : 'pickup';

  useEffect(() => {
    setQuery(value?.label ?? '');
  }, [value]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await ridewiseApi.autocompleteLocations(query);
        if (!cancelled) {
          setSuggestions(res.suggestions);
        }
      } catch {
        if (!cancelled) setSuggestions([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open]);

  const handleUseCurrentLocation = () => {
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError('Browser geolocation is unavailable. Pick your location on the map.');
      setMapModalOpen(true);
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const resolved = await ridewiseApi.reverseGeocode(
            pos.coords.latitude,
            pos.coords.longitude,
          );
          onChange(resolved);
          setQuery(resolved.label);
          setOpen(false);
        } catch {
          onChange({
            label: 'Current GPS Location',
            address: `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`,
            coordinates: {
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
            },
            city: 'Delhi NCR',
          });
        } finally {
          setLoading(false);
        }
      },
      () => {
        setLoading(false);
        setGpsError(
          'Location permission denied. Search below or pick directly on the map.',
        );
        setMapModalOpen(true);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const dotClass =
    accentColor === 'green' ? 'bg-brand-green' : 'bg-brand-purpleLight';

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {label}
        </label>
        <div className="flex items-center gap-3">
          {showCurrentLocation && (
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-purple hover:text-brand-purpleLight dark:text-purple-400"
            >
              <Crosshair className="h-3.5 w-3.5" />
              Current GPS
            </button>
          )}
          <button
            type="button"
            onClick={() => setMapModalOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-brand-purple/10 px-2.5 py-1 text-xs font-semibold text-brand-purple transition hover:bg-brand-purple/20 dark:bg-purple-500/20 dark:text-purple-300"
          >
            <MapIcon className="h-3.5 w-3.5" />
            Pick on Map
          </button>
        </div>
      </div>

      <div className="relative mt-1.5 flex items-center">
        <span className={`absolute left-3.5 h-2.5 w-2.5 rounded-full ${dotClass}`} />
        <input
          type="text"
          value={query}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-brand-purpleLight focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:bg-slate-950"
        />
        <span className="absolute right-3 text-slate-400">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
        </span>
      </div>

      {value && (
        <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
          {value.address}
        </p>
      )}

      {gpsError && (
        <p className="mt-1 text-xs font-medium text-amber-600 dark:text-amber-400">
          {gpsError}
        </p>
      )}

      {open && suggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute z-30 mt-1.5 max-h-60 w-full overflow-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          {suggestions.map((item) => (
            <li key={item.placeId}>
              <button
                type="button"
                onClick={() => {
                  onChange({
                    label: item.label,
                    address: item.address,
                    coordinates: item.coordinates,
                    placeId: item.placeId,
                    city: item.city,
                  });
                  setQuery(item.label);
                  setOpen(false);
                }}
                className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-purpleLight" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {item.label}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {item.address}
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      <MapPickerModal
        open={mapModalOpen}
        target={target}
        initialPoint={value}
        otherPoint={otherPoint}
        onConfirm={(point) => {
          onChange(point);
          setQuery(point.label);
          setOpen(false);
          setGpsError(null);
        }}
        onClose={() => setMapModalOpen(false)}
      />
    </div>
  );
}
