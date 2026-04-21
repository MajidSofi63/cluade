import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import type { AnalyticsData } from '../types';

interface Props {
  data: AnalyticsData;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface-card border border-surface-border rounded-lg p-3 text-xs font-body shadow-xl">
      <p className="text-slate-400 mb-2">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-slate-300">{p.name}:</span>
          <span className="font-mono" style={{ color: p.color }}>
            {typeof p.value === 'number' ? (p.value * 100).toFixed(0) + '%' : p.value}
          </span>
        </div>
      ))}
    </div>
  );
};

export default function AnalyticsCharts({ data }: Props) {
  const weatherData = Object.entries(data.weatherImpact).map(([key, val]) => ({
    name: key.charAt(0).toUpperCase() + key.slice(1),
    impact: val,
    fill: key === 'clear' ? '#22c55e' : key === 'rain' ? '#3b82f6' : key === 'fog' ? '#94a3b8' : '#e2e8f0',
  }));

  const roadData = Object.entries(data.riskByRoadType).map(([key, val]) => ({
    name: key.charAt(0).toUpperCase() + key.slice(1),
    risk: val,
  }));

  return (
    <div className="space-y-6">
      {/* 24h Traffic + Risk Trend */}
      <div className="bg-surface-card border border-surface-border rounded-xl p-5">
        <h3 className="font-display font-600 text-sm text-slate-300 mb-4 uppercase tracking-wider">
          24-Hour Traffic & Risk Trend
        </h3>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={data.hourlyTrend} margin={{ top: 5, right: 10, bottom: 0, left: -10 }}>
            <defs>
              <linearGradient id="densityGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1a2540" />
            <XAxis
              dataKey="label"
              tick={{ fill: '#475569', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              tickLine={false}
              interval={3}
            />
            <YAxis
              tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
              tick={{ fill: '#475569', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }}
              iconType="circle"
              iconSize={8}
            />
            <Area
              type="monotone"
              dataKey="trafficDensity"
              name="Traffic Density"
              stroke="#3b82f6"
              strokeWidth={2}
              fill="url(#densityGrad)"
            />
            <Area
              type="monotone"
              dataKey="riskScore"
              name="Risk Score"
              stroke="#ef4444"
              strokeWidth={2}
              fill="url(#riskGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Weather Impact */}
        <div className="bg-surface-card border border-surface-border rounded-xl p-5">
          <h3 className="font-display font-600 text-sm text-slate-300 mb-4 uppercase tracking-wider">
            Weather Impact
          </h3>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={weatherData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2540" />
              <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 10 }} tickLine={false} />
              <YAxis tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} tick={{ fill: '#475569', fontSize: 9 }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="impact" name="Risk Impact" radius={[4, 4, 0, 0]}>
                {weatherData.map((entry, i) => (
                  <rect key={i} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Risk by Road Type */}
        <div className="bg-surface-card border border-surface-border rounded-xl p-5">
          <h3 className="font-display font-600 text-sm text-slate-300 mb-4 uppercase tracking-wider">
            Risk by Road Type
          </h3>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={roadData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1a2540" />
              <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 10 }} tickLine={false} />
              <YAxis tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} tick={{ fill: '#475569', fontSize: 9 }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="risk" name="Risk Score" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
