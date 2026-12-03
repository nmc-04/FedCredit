import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

export const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendType = 'positive', // 'positive' | 'negative' | 'neutral'
  badge,
  badgeColor = 'cyan',
  accentColor = 'border-cyan-500/30'
}) => {
  return (
    <div className={`glass-panel rounded-2xl p-5 border relative overflow-hidden transition-all duration-300 hover:border-cyan-500/50 hover:shadow-glow-cyan/20 group`}>
      {/* Subtle background glow */}
      <div className="absolute -right-10 -top-10 w-28 h-28 bg-blue-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-cyan-500/20 transition-all duration-500" />

      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400 font-mono">
            {title}
          </p>
          <div className="flex items-baseline gap-2 mt-2">
            <h3 className="text-2xl lg:text-3xl font-bold font-display tracking-tight text-white">
              {value}
            </h3>
            {trend && (
              <span className={`flex items-center text-xs font-semibold ${
                trendType === 'positive' ? 'text-emerald-400' :
                trendType === 'negative' ? 'text-rose-400' : 'text-slate-400'
              }`}>
                {trendType === 'positive' ? <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" /> :
                 trendType === 'negative' ? <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" /> :
                 <Minus className="w-3.5 h-3.5 mr-0.5" />}
                {trend}
              </span>
            )}
          </div>
        </div>

        {Icon && (
          <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/60 text-cyan-400 group-hover:text-cyan-300 group-hover:border-cyan-500/40 transition-colors">
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-800/80">
        <span className="text-xs text-slate-400 font-normal truncate max-w-[200px]">
          {subtitle}
        </span>
        {badge && (
          <span className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded-full font-medium ${
            badgeColor === 'cyan' ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/30' :
            badgeColor === 'emerald' ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30' :
            badgeColor === 'amber' ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30' :
            'bg-slate-700/50 text-slate-300 border border-slate-600'
          }`}>
            {badge}
          </span>
        )}
      </div>
    </div>
  );
};
