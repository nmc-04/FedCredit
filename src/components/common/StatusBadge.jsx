import React from 'react';

export const StatusBadge = ({ status, type = 'status' }) => {
  // Types: 'status', 'selection', 'risk', 'reputation'
  const normalized = String(status).toLowerCase();

  let colorClasses = "bg-slate-800 text-slate-300 border-slate-700";
  let dotColor = "bg-slate-400";

  if (normalized === 'active' || normalized === 'selected' || normalized === 'low' || normalized === 'success' || normalized === 'platinum') {
    colorClasses = "bg-emerald-500/10 text-emerald-300 border-emerald-500/30";
    dotColor = "bg-emerald-400";
  } else if (normalized === 'training' || normalized === 'standby' || normalized === 'medium' || normalized === 'gold' || normalized === 'info') {
    colorClasses = "bg-amber-500/10 text-amber-300 border-amber-500/30";
    dotColor = "bg-amber-400";
  } else if (normalized === 'offline' || normalized === 'excluded' || normalized === 'high' || normalized === 'security' || normalized === 'flagged & rejected') {
    colorClasses = "bg-rose-500/10 text-rose-300 border-rose-500/30";
    dotColor = "bg-rose-400";
  } else if (normalized === 'aggregated' || normalized === 'silver') {
    colorClasses = "bg-cyan-500/10 text-cyan-300 border-cyan-500/30";
    dotColor = "bg-cyan-400";
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border font-mono ${colorClasses}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor} animate-pulse`} />
      {status}
    </span>
  );
};
