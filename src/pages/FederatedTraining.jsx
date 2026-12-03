import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useFL } from '../context/FLContext';
import { WorkflowPipeline } from '../components/fl/WorkflowPipeline';
import { StatCard } from '../components/common/StatCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { useBankPhase3Status } from '../hooks/useBankPhase3Status';
import { 
  Play, 
  RotateCw, 
  CheckCircle2, 
  ShieldCheck, 
  Layers, 
  Server, 
  Clock, 
  TrendingUp,
  Cpu,
  Lock,
  Activity,
  Building2
} from 'lucide-react';

export const FederatedTraining = () => {
  const { currentUser, isAdmin, isBank } = useAuth();
  const { 
    currentRound, 
    maxRounds, 
    isTraining, 
    activeStep, 
    stepMessage, 
    banks, 
    globalAccuracy, 
    globalLoss, 
    triggerNextRound 
  } = useFL();

  // Find currently logged-in bank (if bank user)
  const currentBankId = currentUser?.bankId || 'bank-2';
  const myBank = banks.find(b => b.id === currentBankId) || banks[1];
  const { statuses: backendStatuses } = useBankPhase3Status();

  // For Admin: all selected banks. For Client: only their bank.
  const selectedBanks = banks.filter(b => b.selectionStatus === 'Selected');
  const progressPercent = isTraining ? Math.round((activeStep / 6) * 100) : 0;

  return (
    <div className="space-y-6 animate-fadeIn pb-8">
      {/* Top Header Card */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 bg-gradient-to-r from-[#0B1326] via-[#0F172A] to-[#0B1326] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#4cd7f6] animate-pulse" />
            <span className="text-xs font-mono font-semibold text-[#4cd7f6] uppercase tracking-wider">
              {isAdmin ? "Consortium Orchestration Pipeline" : `${myBank.name} Local Training Pipeline`}
            </span>
            <span className="text-xs font-mono text-slate-600">•</span>
            <span className="text-xs font-mono text-amber-300">Phase 3 local training only</span>
          </div>
          <h1 className="text-2xl font-bold font-display text-white mt-1">
            Federated Training Orchestration
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            {isAdmin 
              ? "Monitor backend-verified local training readiness. Submission, encryption, aggregation, and synchronization are not implemented."
              : `Monitor ${myBank.name}'s backend-verified local training. No encrypted transmission to an aggregator is implemented.`
            }
          </p>
          <p className="mt-2 text-[11px] font-mono text-amber-300">DEMONSTRATION: federated round values on this page are not backend results.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={triggerNextRound}
            disabled
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-[#4cd7f6] hover:from-blue-500 hover:to-cyan-400 text-[#060B18] font-bold font-display text-xs shadow-[0_0_20px_rgba(76,215,246,0.3)] transition-all active:scale-95 disabled:opacity-50"
          >
            {isTraining ? (
              <>
                <RotateCw className="w-4 h-4 animate-spin" />
                <span>Executing Stage {activeStep}/6...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Federated Round Unavailable</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Visual Workflow Pipeline with Active Step Highlights */}
      <WorkflowPipeline activeStep={activeStep} isTraining={isTraining} />

      {/* Real-time Status Card & Progress Bar */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-xl ${isTraining ? 'bg-cyan-500/20 text-[#4cd7f6] animate-pulse' : 'bg-[#131B2E] text-emerald-400'}`}>
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold font-display text-white">
                Live Orchestration Status
              </h3>
              <p className="text-xs font-mono text-[#4cd7f6] mt-0.5">
                {stepMessage}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
            <span>Cycle Completion:</span>
            <span className="text-white font-bold">{progressPercent}%</span>
          </div>
        </div>

        <div className="w-full bg-[#060B18] rounded-full h-2 overflow-hidden border border-slate-800">
          <div 
            className="bg-gradient-to-r from-blue-600 to-[#4cd7f6] h-full rounded-full transition-all duration-700 shadow-[0_0_10px_rgba(76,215,246,0.5)]" 
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Key Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Current Training Round"
          value={`Round ${currentRound}`}
          subtitle={`Target: ${maxRounds} Rounds`}
          icon={Clock}
          badge={isTraining ? "In Progress" : "Demo idle"}
          badgeColor="cyan"
        />

        <StatCard
          title="Training Progress"
          value={isTraining ? `Stage ${activeStep}/6` : "Ready / Idle"}
          subtitle={isTraining ? "Local SGD Active" : "Waiting for Next Round"}
          icon={Cpu}
          badge={isTraining ? "Training" : "Idle"}
          badgeColor={isTraining ? "amber" : "emerald"}
        />

        {isAdmin ? (
          <StatCard
            title="Participating Banks"
            value={`${selectedBanks.length} / ${banks.length} Banks`}
            subtitle="Indian Consortium Cohort"
            icon={Building2}
            badge="Quorum Active"
            badgeColor="emerald"
          />
        ) : (
          <StatCard
            title="Institution Node"
            value={myBank.code}
            subtitle={myBank.name}
            icon={Building2}
            badge="Isolated Node"
            badgeColor="cyan"
          />
        )}

        <StatCard
          title="Aggregation Status"
          value="Not implemented"
          subtitle="No aggregation endpoint"
          icon={Server}
          badge="Unavailable"
          badgeColor="amber"
        />

        <StatCard
          title="Global Model Accuracy (demo)"
          value={`${globalAccuracy}%`}
          subtitle="Demonstration data only"
          icon={TrendingUp}
          badge="SIMULATED"
          badgeColor="amber"
        />
      </div>

      {/* Participating Banks Status Grid: Role-based Visibility */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold font-display text-white flex items-center gap-2">
              {isAdmin ? "Participating Indian Banks in Current Round" : `${myBank.name} Node Training Telemetry`}
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#131B2E] text-slate-300 border border-slate-700">
                Round {currentRound}
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {isAdmin 
                ? "Backend Phase 2/training readiness only. No synchronization or privacy telemetry is produced."
                : `Private on-premise execution statistics for ${myBank.name}. Other institutions' raw data is inaccessible.`
              }
            </p>
          </div>
          <div className="text-[11px] font-mono text-emerald-400 flex items-center gap-1.5 bg-[#0B1326] px-3 py-1.5 rounded-xl border border-slate-800">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Raw customer data stays on-premise</span>
          </div>
        </div>

        {/* Display all 5 banks for Admin; Display ONLY logged-in bank for Client */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(isAdmin ? banks : [myBank]).map((bank) => (
            <div
              key={bank.id}
              className="p-4 rounded-xl border border-slate-800 bg-[#0B1326] hover:border-[#4cd7f6]/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600/30 to-[#4cd7f6]/20 border border-[#4cd7f6]/40 flex items-center justify-center font-bold text-sm text-[#4cd7f6]">
                      {bank.code}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white leading-tight">
                        {bank.name}
                      </h4>
                      <p className="text-[11px] font-mono text-slate-400">
                        {bank.location}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={backendStatuses[bank.id]?.label || 'Checking backend…'} />
                </div>

                <div className="grid grid-cols-2 gap-2 my-3 text-xs p-2.5 rounded-lg bg-[#060B18] border border-slate-800/80 font-mono">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Local Accuracy</span>
                    <span className="font-bold text-white text-sm">{bank.localAccuracy}%</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Local Loss</span>
                    <span className="font-bold text-emerald-400 text-sm">{bank.loss}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Differential Privacy</span>
                    <span className="text-amber-300 text-xs">Not implemented</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Dataset Size</span>
                    <span className="text-slate-300 text-xs">{bank.dataSize.toLocaleString()}</span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-snug">
                  <strong className="text-slate-300">Demographic Skew:</strong> {bank.heterogeneitySkew}
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-400">Trust Rating: <strong className="text-emerald-400">{bank.trustScore}</strong></span>
                <span className="text-cyan-400/90">{bank.selectionStatus}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
