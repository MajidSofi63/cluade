import { useState } from 'react';
import { X, MapPin, AlertTriangle } from 'lucide-react';
import type { LatLon, IncidentType, SeverityType } from '../types';
import { api } from '../utils/api';

interface Props {
  location: LatLon | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ReportIncidentModal({ location, onClose, onSuccess }: Props) {
  const [type, setType] = useState<IncidentType>('accident');
  const [severity, setSeverity] = useState<SeverityType>('medium');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!location) return;
    setLoading(true);
    setError('');
    try {
      await api.reportIncident({
        lat: location.lat,
        lon: location.lon,
        type,
        severity,
        description,
      });
      onSuccess();
      onClose();
    } catch (e: any) {
      setError(e.message || 'Failed to report incident');
    } finally {
      setLoading(false);
    }
  };

  const types: { value: IncidentType; label: string; icon: string }[] = [
    { value: 'accident', label: 'Accident', icon: '💥' },
    { value: 'congestion', label: 'Congestion', icon: '🚗' },
    { value: 'roadwork', label: 'Road Work', icon: '🚧' },
    { value: 'hazard', label: 'Hazard', icon: '⚠️' },
  ];

  const severities: { value: SeverityType; label: string; color: string }[] = [
    { value: 'low', label: 'Low', color: '#22c55e' },
    { value: 'medium', label: 'Medium', color: '#f59e0b' },
    { value: 'high', label: 'High', color: '#ef4444' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-surface-card border border-surface-border rounded-2xl p-6 w-full max-w-md animate-slide-up shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-orange-400" />
            </div>
            <div>
              <h2 className="font-display font-700 text-white">Report Incident</h2>
              <p className="text-xs text-slate-500">Contribute to real-time safety data</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-surface-hover transition-colors">
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        {/* Location */}
        {location && (
          <div className="flex items-center gap-2 bg-surface-hover rounded-lg px-3 py-2 mb-5">
            <MapPin className="w-4 h-4 text-accent-blue flex-shrink-0" />
            <span className="font-mono text-xs text-slate-400">
              {location.lat.toFixed(5)}, {location.lon.toFixed(5)}
            </span>
          </div>
        )}

        {/* Incident Type */}
        <div className="mb-5">
          <label className="text-xs text-slate-500 uppercase tracking-wider font-display mb-2 block">
            Incident Type
          </label>
          <div className="grid grid-cols-4 gap-2">
            {types.map((t) => (
              <button
                key={t.value}
                onClick={() => setType(t.value)}
                className={`flex flex-col items-center gap-1 p-3 rounded-xl border text-xs font-body transition-all ${
                  type === t.value
                    ? 'border-accent-blue bg-accent-blue/15 text-white'
                    : 'border-surface-border bg-surface-hover text-slate-400 hover:border-slate-600'
                }`}
              >
                <span className="text-xl">{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Severity */}
        <div className="mb-5">
          <label className="text-xs text-slate-500 uppercase tracking-wider font-display mb-2 block">
            Severity
          </label>
          <div className="grid grid-cols-3 gap-2">
            {severities.map((s) => (
              <button
                key={s.value}
                onClick={() => setSeverity(s.value)}
                className={`py-2.5 rounded-xl border text-xs font-display tracking-wide transition-all ${
                  severity === s.value
                    ? 'text-white'
                    : 'border-surface-border bg-surface-hover text-slate-400 hover:border-slate-600'
                }`}
                style={
                  severity === s.value
                    ? { background: `${s.color}22`, borderColor: `${s.color}55`, color: s.color }
                    : {}
                }
              >
                {s.label.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Description */}
        <div className="mb-6">
          <label className="text-xs text-slate-500 uppercase tracking-wider font-display mb-2 block">
            Description (optional)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the incident..."
            rows={3}
            className="w-full bg-surface-hover border border-surface-border rounded-xl px-4 py-3 text-sm text-slate-200 placeholder-slate-600 resize-none focus:outline-none focus:border-accent-blue transition-colors"
          />
        </div>

        {error && (
          <div className="mb-4 px-4 py-3 bg-red-500/15 border border-red-500/30 rounded-xl text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-surface-border text-slate-400 text-sm font-body hover:bg-surface-hover transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !location}
            className="flex-1 py-3 rounded-xl bg-accent-blue text-white text-sm font-display font-600 tracking-wide hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Reporting...' : 'Submit Report'}
          </button>
        </div>
      </div>
    </div>
  );
}
