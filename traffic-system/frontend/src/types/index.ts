export interface LatLon {
  lat: number;
  lon: number;
}

export type RiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
export type WeatherType = 'clear' | 'rain' | 'fog' | 'snow';
export type RoadType = 'urban' | 'highway' | 'rural';
export type IncidentType = 'accident' | 'congestion' | 'roadwork' | 'hazard';
export type SeverityType = 'low' | 'medium' | 'high';

export interface RiskData {
  score: number;
  percentage: number;
  level: RiskLevel;
  color: string;
  factors: string[];
  time_period: string;
}

export interface TrafficData {
  density: number;
  currentSpeed: number;
  freeFlowSpeed: number;
  source: string;
}

export interface RiskPrediction {
  location: LatLon;
  risk: RiskData;
  traffic: TrafficData;
  conditions: {
    weather: WeatherType;
    roadType: RoadType;
    speedLimit: number;
    timePeriod: string;
  };
  recommendations: string[];
  hf_analysis: any;
  timestamp: string;
}

export interface Hotspot {
  id: string;
  lat: number;
  lon: number;
  trafficDensity: number;
  riskScore: number;
  riskLevel: RiskLevel;
  speed: number;
  incidents: number;
}

export interface Incident {
  id: string;
  lat: number;
  lon: number;
  type: IncidentType;
  severity: SeverityType;
  description: string;
  reportedAt: string;
  active: boolean;
}

export interface AnalyticsData {
  summary: {
    totalIncidents: number;
    activeIncidents: number;
    avgRiskScore: number;
    congestionLevel: string;
    safeRoutes: number;
  };
  hourlyTrend: Array<{
    hour: number;
    label: string;
    trafficDensity: number;
    riskScore: number;
    incidents: number;
  }>;
  riskByRoadType: Record<string, number>;
  weatherImpact: Record<string, number>;
  timestamp: string;
}

export interface MapState {
  center: LatLon;
  zoom: number;
  selectedPoint: LatLon | null;
}
