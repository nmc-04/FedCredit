import React from 'react';
import { FL_CHALLENGES } from '../../data/flKnowledge';
import { Shield, Shuffle, Scale, Lock, ShieldCheck, Database, CheckCircle2 } from 'lucide-react';

const CHALLENGE_ICONS = {
  heterogeneity: Shuffle,
  imbalance: Scale,
  privacy: Lock,
  security: ShieldCheck
};

export const ChallengesGrid = () => {
  return (
    <div className="mt-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-bold font-display text-white flex items-center gap-2">
            Privacy, Security & Data Challenges
            <span className="text-xs px-2 py-0.5 rounded-full bg-[#131B2E] text-[#4cd7f6] font-mono border border-slate-700">
              Core Architecture
            </span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Decentralized credit risk modeling with cryptographic privacy guarantees.
          </p>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="font-semibold">“Raw customer data remains within the participating institution.”</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {FL_CHALLENGES.map((item) => {
          const Icon = CHALLENGE_ICONS[item.id] || Shield;

          return (
            <div
              key={item.id}
              className="bg-[#0F172A] rounded-xl p-4 border border-slate-800 hover:border-[#4cd7f6]/40 transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="p-2 rounded-lg bg-[#060B18] border border-slate-800 text-[#4cd7f6]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#131B2E] text-slate-300 border border-slate-700">
                    {item.tag}
                  </span>
                </div>

                <h4 className="text-xs font-bold text-white mb-1.5">
                  {item.title}
                </h4>

                <p className="text-[11px] text-slate-400 leading-relaxed mb-2.5">
                  <strong className="text-slate-300">Challenge:</strong> {item.problem}
                </p>

                <div className="p-2.5 rounded-lg bg-[#060B18] border border-slate-800/80 text-[11px] text-slate-300 leading-relaxed mb-3">
                  <strong className="text-[#4cd7f6] font-medium">Solution:</strong> {item.solution}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/80">
                <div className="text-[10px] font-mono text-emerald-400 flex items-center gap-1 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{item.statusBadge}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
