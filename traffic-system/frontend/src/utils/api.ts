import type { LatLon, RiskPrediction, AnalyticsData, Incident, Hotspot, WeatherType, RoadType } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`API error ${res.status}: ${err}`);
  }
  return res.json();
}

export const api = {
  async getTraffic(lat: number, lon: number) {
    return fetchJSON('/traffic', {
      method: 'POST',
      body: JSON.stringify({ lat, lon, radius: 2000 }),
    });
  },

  async predictRisk(params: {
    lat: number;
    lon: number;
    weather: WeatherType;
    road_type: RoadType;
    speed_limit: number;
    traffic_density?: number;
  }): Promise<RiskPrediction> {
    return fetchJSON('/risk/predict', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async getIncidents(): Promise<{ incidents: Incident[]; count: number }> {
    return fetchJSON('/incidents');
  },

  async reportIncident(data: {
    lat: number;
    lon: number;
    type: string;
    severity: string;
    description: string;
  }) {
    return fetchJSON('/incidents/report', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getAnalytics(): Promise<AnalyticsData> {
    return fetchJSON('/analytics');
  },

  async getHotspots(lat: number, lon: number): Promise<{ hotspots: Hotspot[]; highRiskCount: number }> {
    return fetchJSON('/hotspots', {
      method: 'POST',
      body: JSON.stringify({ lat, lon }),
    });
  },

  async healthCheck() {
    return fetchJSON('/health');
  },
};
