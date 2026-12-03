import React from 'react';
import { Database, Cpu, Lock, Layers, ShieldCheck, Send, CheckCircle2, ArrowRight } from 'lucide-react';
import { PIPELINE_STEPS } from '../../data/flKnowledge';

const ICONS = {
  Database,
  Cpu,
  Lock,
  Layers,
  ShieldCheck,
  Send
};

export const WorkflowPipeline = ({ activeStep = 0, isTraining = false }) => {
  return (
    <div className="glass-panel rounded-2xl p-6 border border-slate-800">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold font-display text-white">
              Federated Training Workflow Pipeline
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
              FedAvg Architecture
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Privacy-preserving iterative model optimization cycle without raw data sharing.
          </p>
        </div>

        {isTraining && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs font-mono animate-pulse">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            Active Step: {activeStep} / 6 in progress...
          </div>
        )}
      </div>

      {/* Steps Flow Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3 relative">
        {PIPELINE_STEPS.map((stepItem, index) => {
          const IconComponent = ICONS[stepItem.icon] || Cpu;
          const isActive = isTraining && activeStep === stepItem.step;
          const isCompleted = isTraining ? activeStep > stepItem.step : activeStep === 0;

          return (
            <div
              key={stepItem.id}
              className={`relative flex flex-col justify-between p-4 rounded-xl border transition-all duration-300 ${
                isActive
                  ? 'bg-blue-900/40 border-cyan-400 shadow-glow-cyan/40 scale-[1.03] z-10'
                  : isCompleted
                  ? 'bg-navy-900/80 border-slate-700/80 hover:border-slate-600'
                  : 'bg-navy-950/60 border-slate-800/80 opacity-60'
              }`}
            >
              {/* Step indicator header */}
              <div className="flex items-center justify-between mb-3">
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono font-bold ${
                  isActive
                    ? 'bg-cyan-500 text-navy-950 ring-4 ring-cyan-500/20'
                    : isCompleted
                    ? 'bg-slate-800 text-cyan-400 border border-slate-700'
                    : 'bg-slate-900 text-slate-500'
                }`}>
                  {isCompleted && !isActive ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : stepItem.step}
                </span>

                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                  {stepItem.actor}
                </span>
              </div>

              {/* Icon & Title */}
              <div className="my-2">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-2.5 transition-colors ${
                  isActive
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'bg-slate-800/80 text-slate-300 border border-slate-700/50'
                }`}>
                  <IconComponent className={`w-5 h-5 ${isActive ? 'animate-bounce' : ''}`} />
                </div>
                <h4 className="text-xs font-semibold text-white leading-tight mb-1">
                  {stepItem.title}
                </h4>
                <p className="text-[11px] text-slate-400 leading-snug line-clamp-3">
                  {stepItem.desc}
                </p>
              </div>

              {/* Security/Protocol Badge */}
              <div className="mt-3 pt-2 border-t border-slate-800/80">
                <span className="text-[9px] font-mono block truncate text-cyan-400/90 font-medium">
                  {stepItem.badge}
                </span>
              </div>

              {/* Step Connector Arrow for lg screens */}
              {index < PIPELINE_STEPS.length - 1 && (
                <div className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 z-20 text-slate-600">
                  <ArrowRight className="w-4 h-4 text-cyan-500/60" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
