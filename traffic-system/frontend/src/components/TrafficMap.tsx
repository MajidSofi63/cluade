import { useEffect, useRef, useCallback } from 'react';
import type { LatLon, Hotspot, Incident } from '../types';

interface MapProps {
  center: LatLon;
  onMapClick?: (lat: number, lon: number) => void;
  hotspots?: Hotspot[];
  incidents?: Incident[];
  selectedPoint?: LatLon | null;
  showTrafficLayer?: boolean;
}

declare const tt: any;

const TOMTOM_KEY = import.meta.env.VITE_TOMTOM_KEY || '';

const RISK_COLORS: Record<string, string> = {
  LOW: '#22c55e',
  MODERATE: '#f59e0b',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
};

export default function TrafficMap({
  center,
  onMapClick,
  hotspots = [],
  incidents = [],
  selectedPoint,
  showTrafficLayer = true,
}: MapProps) {
  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<any[]>([]);
  const hotspotMarkersRef = useRef<any[]>([]);

  const clearMarkers = useCallback((markerList: React.MutableRefObject<any[]>) => {
    markerList.current.forEach((m) => m.remove());
    markerList.current = [];
  }, []);

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    if (!TOMTOM_KEY) {
      console.warn('TomTom API key not set. Map will not load.');
      return;
    }

    const map = tt.map({
      key: TOMTOM_KEY,
      container: mapContainerRef.current,
      center: [center.lon, center.lat],
      zoom: 13,
      style: 'https://api.tomtom.com/style/1/style/22.2.1-*?map=2/basic_street-dark&traffic_incidents=2/incidents_dark&traffic_flow=2/flow_absolute&poi=2/poi_dark',
    });

    mapRef.current = map;

    map.on('click', (e: any) => {
      const { lat, lng } = e.lngLat;
      onMapClick?.(lat, lng);
    });

    // Add traffic flow layer if enabled
    if (showTrafficLayer) {
      map.on('load', () => {
        try {
          const trafficFlowTilesUrl = `https://api.tomtom.com/traffic/map/4/tile/flow/relative0/{z}/{x}/{y}.png?key=${TOMTOM_KEY}&tileSize=256`;
          if (!map.getSource('traffic-flow')) {
            map.addSource('traffic-flow', {
              type: 'raster',
              tiles: [trafficFlowTilesUrl],
              tileSize: 256,
            });
            map.addLayer({
              id: 'traffic-flow-layer',
              type: 'raster',
              source: 'traffic-flow',
              paint: { 'raster-opacity': 0.7 },
            });
          }
        } catch (e) {
          console.warn('Traffic layer error:', e);
        }
      });
    }

    return () => {
      clearMarkers(markersRef);
      clearMarkers(hotspotMarkersRef);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Fly to center on change
  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.flyTo({ center: [center.lon, center.lat], zoom: 13, speed: 1.2 });
  }, [center]);

  // Render hotspot markers
  useEffect(() => {
    if (!mapRef.current) return;
    clearMarkers(hotspotMarkersRef);

    hotspots.forEach((hs) => {
      const el = document.createElement('div');
      const color = RISK_COLORS[hs.riskLevel] || '#3b82f6';
      el.innerHTML = `
        <div style="position:relative; width:28px; height:28px; cursor:pointer;">
          <div style="
            position:absolute; inset:0; border-radius:50%;
            background:${color}33; border:2px solid ${color};
            animation: hotspot-pulse 2s ease-in-out infinite;
          "></div>
          <div style="
            position:absolute; top:50%; left:50%; transform:translate(-50%,-50%);
            width:10px; height:10px; border-radius:50%; background:${color};
          "></div>
        </div>`;

      const popup = new tt.Popup({ offset: 15, closeButton: false }).setHTML(`
        <div style="background:#0f1629;color:#e2e8f0;padding:10px;border-radius:8px;font-family:'DM Sans',sans-serif;min-width:160px;border:1px solid #1a2540;">
          <div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">RISK HOTSPOT</div>
          <div style="font-size:14px;font-weight:600;color:${color};margin-bottom:8px;">${hs.riskLevel} RISK</div>
          <div style="font-size:12px;color:#94a3b8;">Score: <span style="color:#e2e8f0">${(hs.riskScore * 100).toFixed(0)}%</span></div>
          <div style="font-size:12px;color:#94a3b8;">Speed: <span style="color:#e2e8f0">${hs.speed} km/h</span></div>
          <div style="font-size:12px;color:#94a3b8;">Density: <span style="color:#e2e8f0">${(hs.trafficDensity * 100).toFixed(0)}%</span></div>
        </div>`);

      const marker = new tt.Marker({ element: el })
        .setLngLat([hs.lon, hs.lat])
        .setPopup(popup)
        .addTo(mapRef.current);

      hotspotMarkersRef.current.push(marker);
    });
  }, [hotspots]);

  // Render selected point marker
  useEffect(() => {
    if (!mapRef.current) return;
    clearMarkers(markersRef);

    if (selectedPoint) {
      const el = document.createElement('div');
      el.innerHTML = `
        <div style="position:relative;width:32px;height:32px;">
          <div style="position:absolute;inset:0;border-radius:50%;background:#3b82f633;border:2px solid #3b82f6;animation:ping 1.5s ease-in-out infinite;"></div>
          <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:12px;height:12px;border-radius:50%;background:#3b82f6;border:2px solid white;"></div>
        </div>`;

      const marker = new tt.Marker({ element: el })
        .setLngLat([selectedPoint.lon, selectedPoint.lat])
        .addTo(mapRef.current);

      markersRef.current.push(marker);
    }

    // Render incident markers
    incidents.forEach((inc) => {
      const colors: Record<string, string> = { low: '#22c55e', medium: '#f59e0b', high: '#ef4444' };
      const icons: Record<string, string> = { accident: '💥', congestion: '🚗', roadwork: '🚧', hazard: '⚠️' };
      const color = colors[inc.severity] || '#94a3b8';

      const el = document.createElement('div');
      el.innerHTML = `
        <div style="background:#0f1629;border:2px solid ${color};border-radius:8px;padding:4px 8px;font-size:14px;cursor:pointer;white-space:nowrap;">
          ${icons[inc.type] || '📍'}
        </div>`;

      const popup = new tt.Popup({ offset: 10, closeButton: false }).setHTML(`
        <div style="background:#0f1629;color:#e2e8f0;padding:10px;border-radius:8px;font-family:'DM Sans',sans-serif;border:1px solid #1a2540;">
          <div style="font-weight:600;margin-bottom:4px;">${icons[inc.type]} ${inc.type.toUpperCase()}</div>
          <div style="font-size:12px;color:${color};text-transform:uppercase;">${inc.severity} severity</div>
          ${inc.description ? `<div style="font-size:12px;color:#94a3b8;margin-top:4px;">${inc.description}</div>` : ''}
        </div>`);

      const marker = new tt.Marker({ element: el })
        .setLngLat([inc.lon, inc.lat])
        .setPopup(popup)
        .addTo(mapRef.current);

      markersRef.current.push(marker);
    });
  }, [selectedPoint, incidents]);

  if (!TOMTOM_KEY) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-surface-card rounded-xl border border-surface-border">
        <div className="text-center">
          <div className="text-4xl mb-4">🗺️</div>
          <p className="text-slate-400 font-body text-sm">TomTom API key required</p>
          <p className="text-slate-600 font-mono text-xs mt-2">Set VITE_TOMTOM_KEY in .env</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mapContainerRef}
      id="map-container"
      className="w-full h-full"
      style={{ minHeight: '400px' }}
    />
  );
}
