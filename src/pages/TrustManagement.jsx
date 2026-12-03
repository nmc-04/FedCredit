import React from 'react';
import { useFL } from '../context/FLContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { StatCard } from '../components/common/StatCard';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Award, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Activity, 
  RotateCcw,
  Zap,
  Info
} from 'lucide-react';

export const TrustManagement = () => {
  const { banks, adversarialBankId, toggleAdversarialInjection, currentRound } = useFL();

  const avgTrust = (banks.reduce((acc, b) => acc + b.trustScore, 0) / banks.length).toFixed(1);
  const platinumBanks = banks.filter(b => b.reputationTier === 'Platinum').length;
  const suspiciousCount = adversarialBankId ? 1 : 0;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Banner */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800 bg-gradient-to-r from-navy-900 via-navy-850 to-navy-900 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-semibold text-cyan-400 uppercase tracking-wider">
              Consortium Reputation & Security
            </span>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/10 text-cyan-300 border border-blue-500/30">
              Multi-Krum Filter Active
            </span>
          </div>
          <h1 className="text-2xl font-bold font-display text-white mt-1">
            Bank Trust & Byzantine Defense Hub
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Continuous verification of model update quality, gradient Euclidean norms, and adversarial anomaly detection across all banking participants.
          </p>
        </div>

        {/* Adversarial Simulator Toggle */}
        <div className="p-3 rounded-xl bg-navy-950 border border-slate-700 flex items-center gap-3">
          <div className="text-right">
            <div className="text-[11px] font-mono text-slate-400">Byzantine Defense Demo:</div>
            <div className="text-xs font-bold text-white">Adversarial Injection</div>
          </div>
          <button
            onClick={() => toggleAdversarialInjection('bank-5')}
            className={`px-3.5 py-2 rounded-lg text-xs font-mono font-bold transition-all ${
              adversarialBankId === 'bank-5'
                ? 'bg-rose-600 text-white shadow-glow-rose/50 animate-pulse'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600'
            }`}
          >
            {adversarialBankId === 'bank-5' ? 'Simulating Attack on Bank 5' : 'Inject Poisoned Update'}
          </button>
        </div>
      </div>

      {/* Trust Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Consortium Avg Trust"
          value={`${avgTrust} / 100`}
          subtitle="Reputation Index"
          icon={Award}
          badge="Healthy"
          badgeColor="emerald"
        />

        <StatCard
          title="Platinum Tier Banks"
          value={`${platinumBanks} / ${banks.length}`}
          subtitle="Highest Weight Allocation"
          icon={ShieldCheck}
          badge="Verified"
          badgeColor="cyan"
        />

        <StatCard
          title="Suspicious Updates"
          value={suspiciousCount.toString()}
          subtitle={suspiciousCount > 0 ? "Adversarial gradient flagged" : "Zero anomalies detected"}
          icon={ShieldAlert}
          badge={suspiciousCount > 0 ? "Threat Isolated" : "All Clean"}
          badgeColor={suspiciousCount > 0 ? "rose" : "emerald"}
        />

        <StatCard
          title="Aggregation Defense"
          value="Multi-Krum"
          subtitle="Byzantine fault tolerance"
          icon={Activity}
          badge="Enabled"
          badgeColor="emerald"
        />
      </div>

      {/* Adversarial Attack Explanation Alert */}
      {adversarialBankId && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-start gap-3 animate-fadeIn">
          <ShieldAlert className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-400" />
          <div className="text-xs">
            <strong className="font-bold font-mono uppercase block text-sm mb-0.5">
              Adversarial Attack Simulation Engaged (Bank 5)
            </strong>
            <span>
              Simulated label-flipping gradient noise injected. When training runs, Multi-Krum evaluates pairwise Euclidean distances: <code className="bg-navy-950 px-1 py-0.5 rounded font-mono">||W_BANK5 - W_Cohort||₂ = 1.84 &gt; threshold 0.25</code>. The aggregator discards this update, safeguarding global model integrity!
            </span>
          </div>
        </div>
      )}

      {/* Bank Trust Table */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-bold font-display text-white flex items-center gap-2">
              Bank-Wise Trust Ratings & Update Quality
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                Evaluation Metric
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Historical participation consistency, gradient norm stability, and selection qualification.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono uppercase text-[11px]">
                <th className="pb-3 font-semibold">Bank Name</th>
                <th className="pb-3 font-semibold">Reputation Tier</th>
                <th className="pb-3 font-semibold">Trust Score</th>
                <th className="pb-3 font-semibold">Update Quality</th>
                <th className="pb-3 font-semibold">Participation</th>
                <th className="pb-3 font-semibold">Gradient Norm</th>
                <th className="pb-3 font-semibold">Failed/Suspicious</th>
                <th className="pb-3 font-semibold text-right">Selection Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {banks.map((bank) => {
                const isMalicious = adversarialBankId === bank.id;

                return (
                  <tr key={bank.id} className={`hover:bg-slate-800/40 transition-colors ${isMalicious ? 'bg-rose-950/20' : ''}`}>
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs bg-slate-800 border border-slate-700 text-white font-mono">
                          {bank.code}
                        </div>
                        <div>
                          <div className="font-semibold text-white flex items-center gap-1.5">
                            {bank.name}
                            {isMalicious && (
                              <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                                ATTACK TARGET
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400">{bank.location}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 pr-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold ${
                        bank.reputationTier === 'Platinum' ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/30' :
                        bank.reputationTier === 'Gold' ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30' :
                        'bg-slate-700 text-slate-300'
                      }`}>
                        {bank.reputationTier}
                      </span>
                    </td>

                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-2">
                        <div className="w-20 bg-slate-800 rounded-full h-2 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${bank.trustScore}%`,
                              backgroundColor: bank.trustScore > 90 ? '#10B981' : bank.trustScore > 75 ? '#F59E0B' : '#EF4444'
                            }}
                          />
                        </div>
                        <span className="font-mono font-bold text-slate-200">{bank.trustScore}</span>
                      </div>
                    </td>

                    <td className="py-3.5 pr-4">
                      <span className="text-xs font-mono text-emerald-400 font-semibold">
                        {isMalicious ? "Degraded (Anomaly)" : "98.4% Consistent"}
                      </span>
                    </td>

                    <td className="py-3.5 pr-4 font-mono text-slate-300">
                      {bank.code === 'BANK-5' ? "15 / 18 Rounds" : "18 / 18 Rounds"}
                    </td>

                    <td className="py-3.5 pr-4 font-mono">
                      <span className={isMalicious ? "text-rose-400 font-bold" : "text-slate-300"}>
                        {isMalicious ? "1.84 (Spike)" : bank.gradientNorm}
                      </span>
                    </td>

                    <td className="py-3.5 pr-4 font-mono">
                      {isMalicious ? (
                        <span className="text-rose-400 font-bold flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          1 Flagged
                        </span>
                      ) : (
                        <span className="text-slate-500">0</span>
                      )}
                    </td>

                    <td className="py-3.5 text-right">
                      <StatusBadge status={isMalicious ? "Excluded" : bank.selectionStatus} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
