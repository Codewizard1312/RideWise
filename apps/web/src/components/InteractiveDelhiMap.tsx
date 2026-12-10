'use client';

import { Loader2, MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type * as LeafletNS from 'leaflet';
import type { LocationPoint } from '@ridewise/shared-types';
import { ridewiseApi } from '@/lib/api';

interface InteractiveDelhiMapProps {
  pickup: LocationPoint | null;
  destination: LocationPoint | null;
  onSelectPickup?: (point: LocationPoint) => void;
  onSelectDestination?: (point: LocationPoint) => void;
  activeTarget?: 'pickup' | 'destination' | null;
  heightClass?: string;
  showModeControls?: boolean;
  onChangeActiveTarget?: (target: 'pickup' | 'destination') => void;
}

const DELHI_CENTER: [number, number] = [28.6139, 77.209];

export function InteractiveDelhiMap({
  pickup,
  destination,
  onSelectPickup,
  onSelectDestination,
  activeTarget = null,
  heightClass = 'h-72',
  showModeControls = false,
  onChangeActiveTarget,
}: InteractiveDelhiMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletNS.Map | null>(null);
  const pickupMarkerRef = useRef<LeafletNS.Marker | null>(null);
  const destMarkerRef = useRef<LeafletNS.Marker | null>(null);
  const routeLineRef = useRef<LeafletNS.Polyline | null>(null);
  const leafletRef = useRef<typeof LeafletNS | null>(null);

  const [resolving, setResolving] = useState(false);
  const activeTargetRef = useRef(activeTarget);
  const onSelectPickupRef = useRef(onSelectPickup);
  const onSelectDestinationRef = useRef(onSelectDestination);

  activeTargetRef.current = activeTarget;
  onSelectPickupRef.current = onSelectPickup;
  onSelectDestinationRef.current = onSelectDestination;

  const resolveAndEmit = async (
    target: 'pickup' | 'destination',
    lat: number,
    lng: number,
  ) => {
    setResolving(true);
    try {
      const point = await ridewiseApi.reverseGeocode(lat, lng);
      if (target === 'pickup') {
        onSelectPickupRef.current?.(point);
      } else {
        onSelectDestinationRef.current?.(point);
      }
    } catch {
      const fallback: LocationPoint = {
        label: target === 'pickup' ? 'Pinned Pickup' : 'Pinned Drop',
        address: `Delhi NCR (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
        coordinates: { latitude: lat, longitude: lng },
        city: 'Delhi NCR',
      };
      if (target === 'pickup') {
        onSelectPickupRef.current?.(fallback);
      } else {
        onSelectDestinationRef.current?.(fallback);
      }
    } finally {
      setResolving(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = await import('leaflet');
      if (!mounted || !containerRef.current) return;

      leafletRef.current = L;

      const map = L.map(containerRef.current, {
        center: pickup
          ? [pickup.coordinates.latitude, pickup.coordinates.longitude]
          : DELHI_CENTER,
        zoom: 12,
        zoomControl: true,
      });

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      map.on('click', (e: LeafletNS.LeafletMouseEvent) => {
        const currentTarget = activeTargetRef.current;
        if (!currentTarget) return;
        void resolveAndEmit(currentTarget, e.latlng.lat, e.latlng.lng);
      });

      mapRef.current = map;
      syncMarkersAndRoute();
    }

    function createPinIcon(L: typeof LeafletNS, kind: 'pickup' | 'destination') {
      const color = kind === 'pickup' ? '#4C1D95' : '#10B981';
      const ring = kind === 'pickup' ? 'rgba(109,40,217,0.28)' : 'rgba(16,185,129,0.28)';
      const label = kind === 'pickup' ? 'P' : 'D';
      return L.divIcon({
        className: 'ridewise-map-pin',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        html: `<div style="width:32px;height:32px;border-radius:9999px;background:${ring};display:flex;align-items:center;justify-content:center;"><div style="width:22px;height:22px;border-radius:9999px;background:${color};border:2px solid #fff;color:#fff;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 10px rgba(0,0,0,0.3);">${label}</div></div>`,
      });
    }

    function syncMarkersAndRoute() {
      const L = leafletRef.current;
      const map = mapRef.current;
      if (!L || !map) return;

      if (pickup) {
        const latLng: [number, number] = [
          pickup.coordinates.latitude,
          pickup.coordinates.longitude,
        ];
        if (!pickupMarkerRef.current) {
          const marker = L.marker(latLng, {
            icon: createPinIcon(L, 'pickup'),
            draggable: Boolean(onSelectPickupRef.current),
          }).addTo(map);
          marker.bindTooltip(`Pickup: ${pickup.label}`, { direction: 'top' });
          marker.on('dragend', () => {
            const pos = marker.getLatLng();
            void resolveAndEmit('pickup', pos.lat, pos.lng);
          });
          pickupMarkerRef.current = marker;
        } else {
          pickupMarkerRef.current.setLatLng(latLng);
          pickupMarkerRef.current.setTooltipContent(`Pickup: ${pickup.label}`);
        }
      }

      if (destination) {
        const latLng: [number, number] = [
          destination.coordinates.latitude,
          destination.coordinates.longitude,
        ];
        if (!destMarkerRef.current) {
          const marker = L.marker(latLng, {
            icon: createPinIcon(L, 'destination'),
            draggable: Boolean(onSelectDestinationRef.current),
          }).addTo(map);
          marker.bindTooltip(`Drop: ${destination.label}`, { direction: 'top' });
          marker.on('dragend', () => {
            const pos = marker.getLatLng();
            void resolveAndEmit('destination', pos.lat, pos.lng);
          });
          destMarkerRef.current = marker;
        } else {
          destMarkerRef.current.setLatLng(latLng);
          destMarkerRef.current.setTooltipContent(`Drop: ${destination.label}`);
        }
      }

      if (pickup && destination) {
        const coords: [number, number][] = [
          [pickup.coordinates.latitude, pickup.coordinates.longitude],
          [destination.coordinates.latitude, destination.coordinates.longitude],
        ];
        if (!routeLineRef.current) {
          routeLineRef.current = L.polyline(coords, {
            color: '#6D28D9',
            weight: 4,
            dashArray: '8 6',
            opacity: 0.9,
          }).addTo(map);
        } else {
          routeLineRef.current.setLatLngs(coords);
        }
        map.fitBounds(L.latLngBounds(coords), { padding: [42, 42], maxZoom: 14 });
      } else if (pickup) {
        map.setView([pickup.coordinates.latitude, pickup.coordinates.longitude], 13);
      } else if (destination) {
        map.setView(
          [destination.coordinates.latitude, destination.coordinates.longitude],
          13,
        );
      }
    }

    if (!mapRef.current) {
      void initMap();
    } else {
      syncMarkersAndRoute();
    }

    return () => {
      mounted = false;
    };
  }, [pickup, destination]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        pickupMarkerRef.current = null;
        destMarkerRef.current = null;
        routeLineRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative w-full">
      {showModeControls && onChangeActiveTarget && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/90">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeActiveTarget('pickup')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                activeTarget === 'pickup'
                  ? 'bg-brand-purple text-white shadow-sm'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700'
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
              Click Map: Set Pickup
            </button>
            <button
              type="button"
              onClick={() => onChangeActiveTarget('destination')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition ${
                activeTarget === 'destination'
                  ? 'bg-brand-green text-white shadow-sm'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700'
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
              Click Map: Set Drop
            </button>
          </div>
          {resolving && (
            <span className="inline-flex items-center gap-1 font-semibold text-brand-purpleLight">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Resolving address...
            </span>
          )}
        </div>
      )}

      <div
        ref={containerRef}
        className={`${heightClass} w-full bg-slate-200 dark:bg-slate-800`}
        aria-label="Interactive Delhi NCR map"
      />
    </div>
  );
}
