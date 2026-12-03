import React from 'react';

export const RiskGauge = ({ probability = 0.12, score = 780, riskLevel = "Low" }) => {
  // Probability is 0.0 to 1.0. Angle ranges from -90deg to +90deg (or 0 to 180).
  const clampedProb = Math.min(1, Math.max(0, probability));
  const angle = clampedProb * 180 - 90; // -90 (left: low risk) to +90 (right: high risk)

  const getRiskColor = () => {
    if (riskLevel === 'Low') return '#10B981'; // emerald
    if (riskLevel === 'Medium') return '#F59E0B'; // amber
    return '#EF4444'; // rose
  };

  return (
    <div className="flex flex-col items-center justify-center p-4">
      <div className="relative w-64 h-36 flex items-end justify-center">
        {/* SVG Arc */}
        <svg viewBox="0 0 200 110" className="w-full h-full overflow-visible">
          <defs>
            <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#EF4444" />
            </linearGradient>
            <filter id="gaugeShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="rgba(0,0,0,0.5)" />
            </filter>
          </defs>

          {/* Background Track */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="#131F4D"
            strokeWidth="16"
            strokeLinecap="round"
          />

          {/* Color Gradient Track */}
          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="url(#gaugeGradient)"
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray="251.2"
            strokeDashoffset="0"
            opacity="0.85"
            filter="url(#gaugeShadow)"
          />

          {/* Center Hub */}
          <circle cx="100" cy="100" r="10" fill="#0A1128" stroke="#1E64EB" strokeWidth="3" />
          <circle cx="100" cy="100" r="4" fill="#00D2FF" />

          {/* Needle */}
          <g
            style={{
              transformOrigin: '100px 100px',
              transform: `rotate(${angle}deg)`,
              transition: 'transform 1s cubic-bezier(0.34, 1.56, 0.64, 1)'
            }}
          >
            <polygon points="97,100 100,28 103,100" fill="#FFFFFF" opacity="0.9" />
            <polygon points="98,100 100,20 102,100" fill={getRiskColor()} />
          </g>
        </svg>

        {/* Labels at ends */}
        <div className="absolute left-2 bottom-0 text-[11px] font-mono font-semibold text-emerald-400">
          LOW RISK
        </div>
        <div className="absolute right-2 bottom-0 text-[11px] font-mono font-semibold text-rose-400">
          HIGH RISK
        </div>
      </div>

      {/* Numerical display below gauge */}
      <div className="text-center mt-3">
        <div className="flex items-center justify-center gap-2">
          <span className="text-xs uppercase font-mono text-slate-400">Probability of Default</span>
          <span className="text-xl font-bold font-mono" style={{ color: getRiskColor() }}>
            {(clampedProb * 100).toFixed(1)}%
          </span>
        </div>
        <div className="mt-1 flex items-center justify-center gap-4 text-xs font-mono text-slate-400">
          <span>Credit Score: <strong className="text-white">{score}</strong></span>
          <span>•</span>
          <span>Risk Tier: <strong style={{ color: getRiskColor() }}>{riskLevel.toUpperCase()}</strong></span>
        </div>
      </div>
    </div>
  );
};
