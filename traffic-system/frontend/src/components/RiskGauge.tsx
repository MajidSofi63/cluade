interface RiskGaugeProps {
  score: number; // 0-100
  level: string;
  color: string;
  size?: number;
}

export default function RiskGauge({ score, level, color, size = 160 }: RiskGaugeProps) {
  const radius = 70;
  const stroke = 12;
  const circumference = Math.PI * radius; // semicircle
  const offset = circumference - (score / 100) * circumference;
  const cx = size / 2;
  const cy = size * 0.55;

  const getLevelEmoji = () => {
    if (level === 'CRITICAL') return '🔴';
    if (level === 'HIGH') return '🟠';
    if (level === 'MODERATE') return '🟡';
    return '🟢';
  };

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size * 0.6} viewBox={`0 0 ${size} ${size * 0.6}`}>
        {/* Background arc */}
        <path
          d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
          fill="none"
          stroke="#1a2540"
          strokeWidth={stroke}
          strokeLinecap="round"
        />
        {/* Risk arc */}
        <path
          d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)',
            filter: `drop-shadow(0 0 8px ${color}66)`,
          }}
        />
        {/* Score text */}
        <text
          x={cx}
          y={cy - 16}
          textAnchor="middle"
          fill={color}
          fontSize="28"
          fontFamily="Syne, sans-serif"
          fontWeight="700"
        >
          {score.toFixed(0)}%
        </text>
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="11"
          fontFamily="DM Sans, sans-serif"
        >
          RISK SCORE
        </text>
        {/* Min/max labels */}
        <text x={cx - radius} y={cy + 18} textAnchor="middle" fill="#475569" fontSize="10" fontFamily="JetBrains Mono">0</text>
        <text x={cx + radius} y={cy + 18} textAnchor="middle" fill="#475569" fontSize="10" fontFamily="JetBrains Mono">100</text>
      </svg>

      {/* Level badge */}
      <div
        className="mt-2 px-4 py-1.5 rounded-full text-sm font-display font-600 tracking-wider"
        style={{
          background: `${color}22`,
          border: `1px solid ${color}55`,
          color: color,
        }}
      >
        {getLevelEmoji()} {level} RISK
      </div>
    </div>
  );
}
