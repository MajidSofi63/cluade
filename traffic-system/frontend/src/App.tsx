import { useState, useEffect, useCallback } from 'react';
import {
  Activity, AlertTriangle, MapPin, RefreshCw, TrendingUp,
  Navigation, Shield, Zap, Eye, BarChart2, Plus, Bell,
  ChevronRight, Wind, Cloud, CloudRain, CloudSnow, Car
} from 'lucide-react';
import TrafficMap from './components/TrafficMap';
import RiskGauge from './components/RiskGauge';
import AnalyticsCharts from './components/AnalyticsCharts';
import ReportIncidentModal from './components/ReportIncidentModal';
import { api } from './utils/api';
import type {
  LatLon, RiskPrediction, AnalyticsData, Incident,
  Hotspot, WeatherType, RoadType
} from './types';

type Tab = 'map' | 'analytics' | 'incidents';

const DEFAULT_CENTER: LatLon = { lat: 28.6139, lon: 77.2090 }; // New Delhi

const WEATHER_OPTS: { value: WeatherType; label: string; icon: JSX.Element }[] = [
  { value: 'clear', label: 'Clear', icon: <Wind className="w-3.5 h-3.5" /> },
  { value: 'rain', label: 'Rain', icon: <CloudRain className="w-3.5 h-3.5" /> },
  { value: 'fog', label: 'Fog', icon: <Cloud className="w-3.5 h-3.5" /> },
  { value: 'snow', label: 'Snow', icon: <CloudSnow className="w-3.5 h-3.5" /> },
];

const ROAD_OPTS: { value: RoadType; label: string }[] = [
  { value: 'urban', label: 'Urban' },
  { value: 'highway', label: 'Highway' },
  { value: 'rural', label: 'Rural' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('map');
  const [selectedPoint, setSelectedPoint] = useState<LatLon | null>(null);
  const [mapCenter, setMapCenter] = useState<LatLon>(DEFAULT_CENTER);

  // Form state
  const [weather, setWeather] = useState<WeatherType>('clear');
  const [roadType, setRoadType] = useState<RoadType>('urban');
  const [speedLimit, setSpeedLimit] = useState(60);

  // Data state
  const [riskData, setRiskData] = useState<RiskPrediction | null>(null);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [hotspots, setHotspots] = useState<Hotspot[]>([]);

  // UI state
  const [loadingRisk, setLoadingRisk] = useState(false);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [apiStatus, setApiStatus] = useState<'ok' | 'error' | 'loading'>('loading');
  const [lastUpdate, setLastUpdate] = useState<string>('');

  // Check API health
  useEffect(() => {
    api.healthCheck()
      .then(() => setApiStatus('ok'))
      .catch(() => setApiStatus('error'));
  }, []);

  // Load analytics + incidents on mount
  useEffect(() => {
    loadAnalytics();
    loadIncidents();
  }, []);

  const loadAnalytics = async () => {
    setLoadingAnalytics(true);
    try {
      const data = await api.getAnalytics();
      setAnalyticsData(data);
    } catch (e) {
      console.error('Analytics error:', e);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  const loadIncidents = async () => {
    try {
      const data = await api.getIncidents();
      setIncidents(data.incidents);
    } catch (e) {
      console.error('Incidents error:', e);
    }
  };

  const handleMapClick = useCallback(async (lat: number, lon: number) => {
    const point = { lat, lon };
    setSelectedPoint(point);
    setMapCenter(point);
    await analyzeLocation(point);
  }, [weather, roadType, speedLimit]);

  const analyzeLocation = async (point: LatLon) => {
    setLoadingRisk(true);
    try {
      const [risk, hs] = await Promise.all([
        api.predictRisk({
          lat: point.lat,
          lon: point.lon,
          weather,
          road_type: roadType,
          speed_limit: speedLimit,
        }),
        api.getHotspots(point.lat, point.lon),
      ]);
      setRiskData(risk);
      setHotspots(hs.hotspots);
      setLastUpdate(new Date().toLocaleTimeString());
    } catch (e) {
      console.error('Risk prediction error:', e);
    } finally {
      setLoadingRisk(false);
    }
  };

  const handleReanalyze = () => {
    if (selectedPoint) analyzeLocation(selectedPoint);
    else analyzeLocation(mapCenter);
  };

  const getRiskBg = (level?: string) => {
    if (level === 'CRITICAL') return 'border-red-500/40 bg-red-500/5';
    if (level === 'HIGH') return 'border-orange-500/40 bg-orange-500/5';
    if (level === 'MODERATE') return 'border-amber-500/40 bg-amber-500/5';
    return 'border-green-500/40 bg-green-500/5';
  };

  return (
    <div className="flex h-screen bg-surface overflow-hidden font-body">
      {/* ── Sidebar ── */}
      <aside className="w-72 flex-shrink-0 sidebar-backdrop flex flex-col h-full overflow-hidden">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-surface-border">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/25">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-display font-800 text-white text-base leading-none">TrafficAI</h1>
              <p className="text-xs text-slate-500 mt-0.5">Smart Traffic Management</p>
            </div>
          </div>

          {/* API Status */}
          <div className="mt-3 flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${
              apiStatus === 'ok' ? 'bg-green-400' :
              apiStatus === 'error' ? 'bg-red-400' : 'bg-amber-400 animate-pulse'
            }`} />
            <span className="text-xs font-mono text-slate-500">
              {apiStatus === 'ok' ? 'API Connected' :
               apiStatus === 'error' ? 'API Offline' : 'Connecting...'}
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="px-3 py-4 border-b border-surface-border">
          {([
            { id: 'map', label: 'Live Map', icon: <Navigation className="w-4 h-4" /> },
            { id: 'analytics', label: 'Analytics', icon: <BarChart2 className="w-4 h-4" /> },
            { id: 'incidents', label: 'Incidents', icon: <AlertTriangle className="w-4 h-4" /> },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1 text-sm transition-all ${
                activeTab === tab.id
                  ? 'bg-accent-blue/20 text-accent-blue border border-accent-blue/30'
                  : 'text-slate-400 hover:bg-surface-hover hover:text-slate-200'
              }`}
            >
              {tab.icon}
              <span className="font-display font-500">{tab.label}</span>
              {activeTab === tab.id && <ChevronRight className="w-3.5 h-3.5 ml-auto" />}
            </button>
          ))}
        </nav>

        {/* Conditions Panel */}
        <div className="px-4 py-4 border-b border-surface-border">
          <h3 className="text-xs text-slate-500 uppercase tracking-wider font-display mb-3">
            Analysis Conditions
          </h3>

          {/* Weather */}
          <div className="mb-3">
            <label className="text-xs text-slate-600 mb-1.5 block">Weather</label>
            <div className="grid grid-cols-2 gap-1.5">
              {WEATHER_OPTS.map((w) => (
                <button
                  key={w.value}
                  onClick={() => setWeather(w.value)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition-all ${
                    weather === w.value
                      ? 'border-accent-cyan/50 bg-accent-cyan/15 text-accent-cyan'
                      : 'border-surface-border text-slate-500 hover:border-slate-600'
                  }`}
                >
                  {w.icon} {w.label}
                </button>
              ))}
            </div>
          </div>

          {/* Road Type */}
          <div className="mb-3">
            <label className="text-xs text-slate-600 mb-1.5 block">Road Type</label>
            <div className="grid grid-cols-3 gap-1.5">
              {ROAD_OPTS.map((r) => (
                <button
                  key={r.value}
                  onClick={() => setRoadType(r.value)}
                  className={`py-1.5 rounded-lg text-xs border transition-all ${
                    roadType === r.value
                      ? 'border-accent-blue/50 bg-accent-blue/15 text-accent-blue'
                      : 'border-surface-border text-slate-500 hover:border-slate-600'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Speed Limit */}
          <div>
            <label className="text-xs text-slate-600 mb-1.5 block flex justify-between">
              <span>Speed Limit</span>
              <span className="font-mono text-accent-blue">{speedLimit} km/h</span>
            </label>
            <input
              type="range" min={20} max={130} step={10}
              value={speedLimit}
              onChange={(e) => setSpeedLimit(+e.target.value)}
              className="w-full accent-blue-500 cursor-pointer"
            />
            <div className="flex justify-between text-xs text-slate-600 font-mono mt-0.5">
              <span>20</span><span>75</span><span>130</span>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="px-4 py-4 space-y-2">
          <button
            onClick={handleReanalyze}
            disabled={loadingRisk}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-accent-blue/20 border border-accent-blue/30 text-accent-blue text-sm font-display font-600 hover:bg-accent-blue/30 disabled:opacity-50 transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${loadingRisk ? 'animate-spin' : ''}`} />
            {loadingRisk ? 'Analyzing...' : 'Re-analyze'}
          </button>
          <button
            onClick={() => setShowReportModal(true)}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-400 text-sm font-display font-600 hover:bg-orange-500/25 transition-all"
          >
            <Plus className="w-4 h-4" />
            Report Incident
          </button>
        </div>

        {/* Last update */}
        {lastUpdate && (
          <div className="px-4 pb-4 mt-auto">
            <p className="text-xs text-slate-600 font-mono">
              Last update: {lastUpdate}
            </p>
          </div>
        )}
      </aside>

      {/* ── Main Content ── */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-surface-border bg-surface/80 backdrop-blur-sm flex-shrink-0">
          <div>
            <h2 className="font-display font-700 text-white text-lg">
              {activeTab === 'map' && 'Live Traffic Map'}
              {activeTab === 'analytics' && 'Traffic Analytics'}
              {activeTab === 'incidents' && 'Incident Management'}
            </h2>
            <p className="text-xs text-slate-500">
              {activeTab === 'map' && 'Click anywhere on the map to analyze accident risk'}
              {activeTab === 'analytics' && 'Real-time traffic patterns and risk analysis'}
              {activeTab === 'incidents' && `${incidents.length} total incidents reported`}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Live stats pills */}
            {analyticsData && (
              <>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-card border border-surface-border">
                  <Eye className="w-3.5 h-3.5 text-accent-cyan" />
                  <span className="text-xs font-mono text-slate-400">
                    {analyticsData.summary.congestionLevel}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-card border border-surface-border">
                  <Shield className="w-3.5 h-3.5 text-accent-green" />
                  <span className="text-xs font-mono text-slate-400">
                    {analyticsData.summary.safeRoutes} safe routes
                  </span>
                </div>
              </>
            )}
            <button
              onClick={() => { loadAnalytics(); loadIncidents(); }}
              className="p-2 rounded-lg bg-surface-card border border-surface-border hover:border-accent-blue/50 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 text-slate-400 ${loadingAnalytics ? 'animate-spin' : ''}`} />
            </button>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-card border border-surface-border">
              <Bell className="w-4 h-4 text-slate-400" />
              {incidents.filter(i => i.active).length > 0 && (
                <span className="w-4 h-4 rounded-full bg-accent-red text-white text-xs flex items-center justify-center font-mono">
                  {incidents.filter(i => i.active).length}
                </span>
              )}
            </div>
          </div>
        </header>

        {/* ── MAP TAB ── */}
        {activeTab === 'map' && (
          <div className="flex-1 flex overflow-hidden">
            {/* Map */}
            <div className="flex-1 relative p-4">
              <TrafficMap
                center={mapCenter}
                onMapClick={handleMapClick}
                hotspots={hotspots}
                incidents={incidents}
                selectedPoint={selectedPoint}
                showTrafficLayer={true}
              />
              {/* Instruction overlay */}
              {!selectedPoint && (
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 px-4 py-2.5 bg-surface-card/90 backdrop-blur border border-surface-border rounded-full flex items-center gap-2 pointer-events-none">
                  <MapPin className="w-4 h-4 text-accent-blue" />
                  <span className="text-sm text-slate-300">Click on the map to analyze risk</span>
                </div>
              )}
            </div>

            {/* Right panel - Risk results */}
            <div className="w-80 flex-shrink-0 border-l border-surface-border overflow-y-auto p-4 space-y-4">
              {/* Loading state */}
              {loadingRisk && (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="relative w-16 h-16">
                    <div className="absolute inset-0 rounded-full border-2 border-accent-blue/20"></div>
                    <div className="absolute inset-0 rounded-full border-t-2 border-accent-blue animate-spin"></div>
                    <Zap className="absolute inset-0 m-auto w-6 h-6 text-accent-blue" />
                  </div>
                  <p className="text-sm text-slate-400 mt-4 font-display">Analyzing risk...</p>
                  <p className="text-xs text-slate-600 mt-1">Querying AI model</p>
                </div>
              )}

              {/* Risk data */}
              {!loadingRisk && riskData && (
                <>
                  {/* Risk gauge */}
                  <div className={`rounded-xl border p-5 ${getRiskBg(riskData.risk.level)} ${
                    riskData.risk.level === 'CRITICAL' ? 'critical-glow' : ''
                  }`}>
                    <div className="text-xs text-slate-500 uppercase tracking-wider font-display mb-3">
                      Accident Risk Assessment
                    </div>
                    <RiskGauge
                      score={riskData.risk.percentage}
                      level={riskData.risk.level}
                      color={riskData.risk.color}
                    />
                  </div>

                  {/* Traffic stats */}
                  <div className="bg-surface-card border border-surface-border rounded-xl p-4">
                    <h4 className="text-xs text-slate-500 uppercase tracking-wider font-display mb-3">
                      Traffic Conditions
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: 'Current Speed', value: `${riskData.traffic.currentSpeed} km/h`, icon: <Car className="w-3.5 h-3.5" /> },
                        { label: 'Free Flow', value: `${riskData.traffic.freeFlowSpeed} km/h`, icon: <Navigation className="w-3.5 h-3.5" /> },
                        { label: 'Congestion', value: `${(riskData.traffic.density * 100).toFixed(0)}%`, icon: <Activity className="w-3.5 h-3.5" /> },
                        { label: 'Data Source', value: riskData.traffic.source, icon: <Zap className="w-3.5 h-3.5" /> },
                      ].map((stat) => (
                        <div key={stat.label} className="bg-surface-hover rounded-lg p-3">
                          <div className="flex items-center gap-1 text-slate-500 text-xs mb-1">
                            {stat.icon} {stat.label}
                          </div>
                          <div className="font-mono text-sm text-white capitalize">{stat.value}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Risk factors */}
                  {riskData.risk.factors.length > 0 && (
                    <div className="bg-surface-card border border-surface-border rounded-xl p-4">
                      <h4 className="text-xs text-slate-500 uppercase tracking-wider font-display mb-3">
                        Risk Factors
                      </h4>
                      <div className="space-y-2">
                        {riskData.risk.factors.map((f, i) => (
                          <div key={i} className="flex items-start gap-2 text-sm">
                            <div className="w-1.5 h-1.5 rounded-full bg-orange-400 mt-1.5 flex-shrink-0" />
                            <span className="text-slate-300">{f}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recommendations */}
                  <div className="bg-surface-card border border-surface-border rounded-xl p-4">
                    <h4 className="text-xs text-slate-500 uppercase tracking-wider font-display mb-3 flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-accent-green" />
                      Safety Recommendations
                    </h4>
                    <div className="space-y-2">
                      {riskData.recommendations.map((rec, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs text-slate-400 bg-green-500/5 border border-green-500/20 rounded-lg px-3 py-2">
                          <span className="text-green-400 mt-0.5 flex-shrink-0">✓</span>
                          {rec}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Location info */}
                  <div className="bg-surface-card border border-surface-border rounded-xl p-4">
                    <h4 className="text-xs text-slate-500 uppercase tracking-wider font-display mb-2">
                      Analysis Point
                    </h4>
                    <p className="font-mono text-xs text-slate-400">
                      {riskData.location.lat.toFixed(5)}, {riskData.location.lon.toFixed(5)}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 capitalize">
                      {riskData.conditions.timePeriod.replace('_', ' ')} • {riskData.conditions.roadType}
                    </p>
                  </div>
                </>
              )}

              {/* Empty state */}
              {!loadingRisk && !riskData && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-accent-blue/10 border border-accent-blue/20 flex items-center justify-center mb-4">
                    <MapPin className="w-8 h-8 text-accent-blue/50" />
                  </div>
                  <p className="text-sm text-slate-400 font-display">Select a Location</p>
                  <p className="text-xs text-slate-600 mt-2 max-w-48">
                    Click anywhere on the map to get AI-powered accident risk analysis
                  </p>
                </div>
              )}

              {/* Hotspot summary */}
              {hotspots.length > 0 && !loadingRisk && (
                <div className="bg-surface-card border border-surface-border rounded-xl p-4">
                  <h4 className="text-xs text-slate-500 uppercase tracking-wider font-display mb-3">
                    Nearby Hotspots ({hotspots.length})
                  </h4>
                  <div className="space-y-1.5">
                    {hotspots.slice(0, 4).map((hs) => (
                      <div key={hs.id} className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-surface-hover">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ background: hs.riskLevel === 'HIGH' ? '#f97316' : hs.riskLevel === 'MODERATE' ? '#f59e0b' : '#22c55e' }}
                          />
                          <span className="text-xs text-slate-400">{hs.riskLevel}</span>
                        </div>
                        <span className="font-mono text-xs text-slate-500">{(hs.riskScore * 100).toFixed(0)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── ANALYTICS TAB ── */}
        {activeTab === 'analytics' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {analyticsData ? (
              <>
                {/* Summary cards */}
                <div className="grid grid-cols-4 gap-4">
                  {[
                    {
                      label: 'Total Incidents',
                      value: analyticsData.summary.totalIncidents,
                      icon: <AlertTriangle className="w-5 h-5" />,
                      color: 'text-orange-400',
                      bg: 'bg-orange-500/10 border-orange-500/20'
                    },
                    {
                      label: 'Active Incidents',
                      value: analyticsData.summary.activeIncidents,
                      icon: <Activity className="w-5 h-5" />,
                      color: 'text-red-400',
                      bg: 'bg-red-500/10 border-red-500/20'
                    },
                    {
                      label: 'Avg Risk Score',
                      value: `${(analyticsData.summary.avgRiskScore * 100).toFixed(0)}%`,
                      icon: <TrendingUp className="w-5 h-5" />,
                      color: 'text-amber-400',
                      bg: 'bg-amber-500/10 border-amber-500/20'
                    },
                    {
                      label: 'Safe Routes',
                      value: analyticsData.summary.safeRoutes,
                      icon: <Shield className="w-5 h-5" />,
                      color: 'text-green-400',
                      bg: 'bg-green-500/10 border-green-500/20'
                    },
                  ].map((card) => (
                    <div key={card.label} className={`stat-card rounded-xl p-5 ${card.bg}`}>
                      <div className={`${card.color} mb-3`}>{card.icon}</div>
                      <div className={`font-display font-800 text-3xl ${card.color} mb-1`}>
                        {card.value}
                      </div>
                      <div className="text-xs text-slate-500 uppercase tracking-wider">{card.label}</div>
                    </div>
                  ))}
                </div>

                <AnalyticsCharts data={analyticsData} />
              </>
            ) : (
              <div className="flex items-center justify-center h-64">
                <div className="text-center">
                  <RefreshCw className="w-8 h-8 text-slate-600 animate-spin mx-auto mb-3" />
                  <p className="text-slate-500">Loading analytics...</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── INCIDENTS TAB ── */}
        {activeTab === 'incidents' && (
          <div className="flex-1 overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display font-700 text-white">Reported Incidents</h3>
              <button
                onClick={() => setShowReportModal(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-accent-blue/20 border border-accent-blue/30 text-accent-blue text-sm font-display hover:bg-accent-blue/30 transition-all"
              >
                <Plus className="w-4 h-4" />
                Report New
              </button>
            </div>

            {incidents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24">
                <div className="w-16 h-16 rounded-2xl bg-surface-card border border-surface-border flex items-center justify-center mb-4">
                  <AlertTriangle className="w-8 h-8 text-slate-600" />
                </div>
                <p className="text-slate-400 font-display">No incidents reported</p>
                <p className="text-xs text-slate-600 mt-2">Use the button above to report a traffic incident</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {incidents.map((inc) => {
                  const severityColor = { low: '#22c55e', medium: '#f59e0b', high: '#ef4444' }[inc.severity];
                  const typeIcon = { accident: '💥', congestion: '🚗', roadwork: '🚧', hazard: '⚠️' }[inc.type] || '📍';

                  return (
                    <div
                      key={inc.id}
                      className="bg-surface-card border border-surface-border rounded-xl p-4 hover:border-slate-600 transition-all"
                      style={{ borderLeft: `3px solid ${severityColor}` }}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{typeIcon}</span>
                          <div>
                            <p className="font-display font-600 text-white text-sm capitalize">{inc.type}</p>
                            <p className="text-xs capitalize" style={{ color: severityColor }}>{inc.severity} severity</p>
                          </div>
                        </div>
                        {inc.active && (
                          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-500/15 border border-green-500/30">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                            <span className="text-xs text-green-400 font-mono">LIVE</span>
                          </div>
                        )}
                      </div>

                      {inc.description && (
                        <p className="text-sm text-slate-400 mb-3 line-clamp-2">{inc.description}</p>
                      )}

                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <MapPin className="w-3 h-3" />
                        <span className="font-mono">{inc.lat.toFixed(4)}, {inc.lon.toFixed(4)}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        {new Date(inc.reportedAt).toLocaleString()}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Report Incident Modal */}
      {showReportModal && (
        <ReportIncidentModal
          location={selectedPoint || mapCenter}
          onClose={() => setShowReportModal(false)}
          onSuccess={loadIncidents}
        />
      )}
    </div>
  );
}
