import React from 'react';
import { useFL } from '../context/FLContext';
import { StatCard } from '../components/common/StatCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { ChallengesGrid } from '../components/fl/ChallengesGrid';
import {
  LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar
} from 'recharts';
import {
  Building2,
  Workflow,
  TrendingUp,
  RotateCw,
  Server,
  Activity,
  ArrowRight,
  ShieldCheck,
  Cpu,
  Layers,
  CheckCircle2,
  Lock,
  Clock,
  AlertCircle,
  Zap
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useBankPhase3Status } from '../hooks/useBankPhase3Status';

export const AdminDashboard = () => {
  const {
    currentRound,
    maxRounds,
    isTraining,
    triggerNextRound,
    globalAccuracy,
    globalLoss,
    globalModelVersion,
    banks,
    metricsHistory,
    stepMessage,
    bankTrainingStates,
    aggregateModels,
    isAggregating,
    aggregationStep,
    aggregationComplete,
    allUpdatesReceived,
    submittedCount,
    selectedBanksCount,
    AGGREGATION_STEPS,
  } = useFL();
  const { statuses: backendStatuses, loading: backendStatusesLoading, error: backendStatusError } = useBankPhase3Status();

  const activeBanksCount = banks.filter(b => b.status === 'Active').length;
  const totalSamples = banks.reduce((acc, b) => acc + b.dataSize, 0).toLocaleString();
  const selectedBanks = banks.filter(b => b.selectionStatus === 'Selected');

  const participationData = banks.map(b => ({
    name: b.code,
    fullName: b.name,
    contribution: Math.round(b.federatedContributionWeight * 100),
    dataSize: b.dataSize,
    accuracy: b.localAccuracy
  }));

  const workflowSteps = [
    { title: "Local Training", desc: "Backend-verified bank-local models", icon: Cpu, badge: "Available" },
    { title: "Secure Updates", desc: "Not implemented in Phase 3", icon: Lock, badge: "Unavailable" },
    { title: "Aggregation", desc: "No backend aggregation function", icon: Layers, badge: "Unavailable" },
    { title: "Global Model", desc: "No global artifact persisted", icon: Server, badge: "Unavailable" },
    { title: "Model Sync", desc: "No synchronization endpoint", icon: ArrowRight, badge: "Unavailable" }
  ];

  const getBankState = (bankId) => bankTrainingStates?.[bankId] || {};

  return (
    <div className="space-y-6 animate-fadeIn pb-8">

      {/* Top Banner */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 bg-gradient-to-r from-[#0B1326] via-[#0F172A] to-[#0B1326] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[#4cd7f6]">
              Indian Banking Consortium • Aggregation Server
            </span>
            <span className="text-xs font-mono text-slate-600">•</span>
            <span className="text-xs font-mono text-amber-300">Phase 3 local training only</span>
          </div>
          <h1 className="text-2xl font-bold font-display text-white mt-1">
            Global FL Orchestration Command Center
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            {stepMessage}
          </p>
          <p className="mt-2 text-[11px] font-mono text-amber-300">DEMONSTRATION: federated submission, encryption, aggregation, and synchronization are not implemented.</p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/federated-training"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#131B2E] hover:bg-[#1E293B] text-xs font-semibold text-slate-200 border border-slate-700 transition-colors"
          >
            <Workflow className="w-4 h-4 text-[#4cd7f6]" />
            Training Monitor
          </Link>
        </div>
      </div>

      {/* Main 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Global Model Accuracy (demo)"
          value={`${globalAccuracy}%`}
          subtitle="Demonstration data — no backend aggregation"
          trend="Not a verified metric"
          trendType="positive"
          icon={TrendingUp}
          badge="SIMULATED"
          badgeColor="amber"
        />
        <StatCard
          title="Active Banks"
          value={`${activeBanksCount} / ${banks.length} Banks`}
          subtitle={`${totalSamples} isolated records`}
          icon={Building2}
          badge="Quorum Met"
          badgeColor="cyan"
        />
        <StatCard
          title="Current Training Round"
          value={`Round ${currentRound}`}
          subtitle={`Target Max: ${maxRounds} Rounds`}
          icon={Activity}
          badge={isAggregating ? "Aggregating" : isTraining ? "In Progress" : "Synchronized"}
          badgeColor={isAggregating ? "amber" : isTraining ? "amber" : "cyan"}
        />
        <StatCard
          title="Overall Model Status"
          value={isAggregating ? "Aggregating" : "Converged & Ready"}
          subtitle="No global model persisted by backend"
          icon={ShieldCheck}
          badge="Phase 3 only"
          badgeColor="amber"
        />
      </div>

      {/* ─────────────────────────────────────────────────── */}
      {/* AGGREGATION SECTION — The main new feature          */}
      {/* ─────────────────────────────────────────────────── */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-bold font-display text-white flex items-center gap-2">
              Federated Aggregation — Round {currentRound + 1}
              {allUpdatesReceived && !isAggregating && !aggregationComplete && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#4cd7f6]/10 text-[#4cd7f6] border border-[#4cd7f6]/30 animate-pulse">
                  All Updates Received
                </span>
              )}
              {aggregationComplete && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                  Global Model v{globalModelVersion} Ready ✓
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Backend-verified bank readiness is shown below. Update submission and aggregation are unavailable in Phase 3.
            </p>
            {backendStatusError && <p className="mt-2 text-[11px] font-mono text-rose-300">Unable to read backend bank status: {backendStatusError}</p>}
          </div>

          {/* AGGREGATE button */}
          <button
            onClick={aggregateModels}
            disabled
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold font-display text-xs transition-all active:scale-95 ${
              allUpdatesReceived && !isAggregating
                ? 'bg-gradient-to-r from-blue-600 to-[#4cd7f6] hover:from-blue-500 hover:to-cyan-400 text-[#060B18] shadow-[0_0_20px_rgba(76,215,246,0.3)]'
                : 'bg-[#131B2E] text-slate-500 border border-slate-800 cursor-not-allowed'
            }`}
          >
            {isAggregating ? (
              <>
                <RotateCw className="w-4 h-4 animate-spin" />
                Aggregating...
              </>
            ) : (
              <>
                <Layers className="w-4 h-4" />
                Aggregation unavailable
              </>
            )}
          </button>
        </div>

        {/* Bank update status grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
          {selectedBanks.map(bank => {
            const backend = backendStatuses[bank.id];
            const state = backend?.state || 'phase2_not_ready';
            const submitted = false;
            const training = state === 'training';
            const complete = state === 'completed';
            const submitting = false;

            let statusLabel = backendStatusesLoading ? 'Checking backend…' : (backend?.label || 'Backend status unavailable');
            let statusColor = 'text-slate-500';
            let dotColor = 'bg-slate-700';
            let borderColor = 'border-slate-800';
            let bgColor = 'bg-[#0B1326]';

            if (submitting) {
              statusLabel = '⟳ Transmitting...';
              statusColor = 'text-[#4cd7f6]';
              dotColor = 'bg-[#4cd7f6] animate-pulse';
              borderColor = 'border-[#4cd7f6]/30';
            } else if (complete) {
              statusLabel = 'Completed';
              statusColor = 'text-amber-400';
              dotColor = 'bg-amber-400';
              borderColor = 'border-amber-500/30';
            } else if (training) {
              statusLabel = 'Training';
              statusColor = 'text-amber-400';
              dotColor = 'bg-amber-400 animate-pulse';
            }

            return (
              <div key={bank.id} className={`p-4 rounded-xl border ${bgColor} ${borderColor} transition-all`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div>
                      <div className="text-xs font-bold text-white">{bank.name}</div>
                      <div className="text-[11px] font-mono text-slate-500">{bank.location}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                    <span className={`text-[11px] font-mono font-semibold ${statusColor}`}>{statusLabel}</span>
                  </div>
                </div>
                {submitted && (
              <div className="mt-2 text-[11px] font-mono text-slate-400">
                Backend training artifact verified. No update was submitted.
              </div>
                )}
              </div>
            );
          })}

          {/* Standby banks */}
          {banks.filter(b => b.selectionStatus !== 'Selected').map(bank => (
            <div key={bank.id} className="p-4 rounded-xl border border-slate-800/50 bg-[#0B1326]/50 opacity-60">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#131B2E] border border-slate-800 flex items-center justify-center font-bold text-xs text-slate-500">
                    {bank.code}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-500">{bank.name}</div>
                    <div className="text-[11px] font-mono text-slate-600">{bank.location}</div>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-slate-600">— Standby</span>
              </div>
            </div>
          ))}
        </div>

        {/* Progress counter */}
        <div className="flex items-center justify-between text-xs font-mono mb-2 text-slate-400">
          <span>Backend training completed: <strong className="text-white">{Object.values(backendStatuses).filter(item => item.state === 'completed').length} / {selectedBanksCount}</strong></span>
          {!allUpdatesReceived && (
            <span className="flex items-center gap-1.5 text-slate-500">
              <AlertCircle className="w-3.5 h-3.5" />
              Update submission is not implemented
            </span>
          )}
          {allUpdatesReceived && !isAggregating && (
            <span className="flex items-center gap-1.5 text-[#4cd7f6]">
              <Zap className="w-3.5 h-3.5" />
              Aggregation is not implemented
            </span>
          )}
        </div>
        <div className="w-full bg-[#060B18] rounded-full h-1.5 overflow-hidden border border-slate-800">
          <div
            className="bg-gradient-to-r from-blue-600 to-[#4cd7f6] h-full rounded-full transition-all duration-700"
            style={{ width: selectedBanksCount > 0 ? `${(Object.values(backendStatuses).filter(item => item.state === 'completed').length / selectedBanksCount) * 100}%` : '0%' }}
          />
        </div>
      </div>

      {/* Aggregation Animation */}
      {(isAggregating || (aggregationComplete && aggregationStep > 0)) && (
        <div className="bg-[#0F172A] rounded-2xl p-6 border border-[#4cd7f6]/20">
          <h3 className="text-sm font-bold font-display text-white mb-4 flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#4cd7f6]" />
            FedAvg Aggregation Pipeline
            {aggregationComplete && (
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                Complete ✓
              </span>
            )}
          </h3>
          <div className="space-y-2.5">
            {AGGREGATION_STEPS.map((step, idx) => {
              const isDone = aggregationStep > idx;
              const isActive = aggregationStep === idx + 1 && isAggregating;
              return (
                <div key={step} className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all ${
                  isDone ? 'bg-emerald-500/5 border-emerald-500/20'
                  : isActive ? 'bg-[#4cd7f6]/5 border-[#4cd7f6]/30'
                  : 'bg-[#0B1326] border-slate-800'
                }`}>
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    isDone ? 'bg-emerald-500/20' : isActive ? 'bg-[#4cd7f6]/20' : 'bg-[#131B2E]'
                  }`}>
                    {isDone ? <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      : isActive ? <RotateCw className="w-4 h-4 text-[#4cd7f6] animate-spin" />
                      : <span className="text-[10px] font-mono text-slate-600">{idx + 1}</span>}
                  </div>
                  <span className={`text-xs font-semibold ${isDone ? 'text-emerald-300' : isActive ? 'text-white' : 'text-slate-600'}`}>
                    {step}
                  </span>
                  {isDone && <CheckCircle2 className="ml-auto w-3.5 h-3.5 text-emerald-400" />}
                </div>
              );
            })}
          </div>
          {aggregationComplete && (
            <div className="mt-4 p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-center">
              <div className="text-base font-bold text-white">🎉 Global Model v{globalModelVersion} Generated</div>
              <div className="text-xs text-slate-400 mt-1">
                Accuracy: {globalAccuracy}% • Loss: {globalLoss} • Available for all banks to sync
              </div>
            </div>
          )}
        </div>
      )}

      {/* FL Workflow Strip */}
      <div className="bg-[#0F172A] rounded-2xl p-5 border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
              Federated Learning Core Workflow
              <span className="text-[11px] font-mono text-[#4cd7f6] bg-[#4cd7f6]/10 px-2 py-0.5 rounded border border-[#4cd7f6]/30">
                Active Cycle
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Continuous decentralized credit risk learning across Indian banking institutions.
            </p>
          </div>
          <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/30">
            ✓ Raw customer data remains within participating institution
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {workflowSteps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="p-3.5 rounded-xl bg-[#0B1326] border border-slate-800 relative flex flex-col justify-between hover:border-slate-700 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="w-5 h-5 rounded-full bg-[#131B2E] text-[#4cd7f6] text-[10px] font-mono font-bold flex items-center justify-center border border-slate-700">
                      {idx + 1}
                    </span>
                    <span className="text-[9px] font-mono text-cyan-400/80">{step.badge}</span>
                  </div>
                  <div className="flex items-center gap-2 mb-1">
                    <Icon className="w-4 h-4 text-[#4cd7f6]" />
                    <h4 className="text-xs font-semibold text-white">{step.title}</h4>
                  </div>
                  <p className="text-[11px] text-slate-400">{step.desc}</p>
                </div>
                {idx < workflowSteps.length - 1 && (
                  <div className="hidden lg:block absolute -right-2 top-1/2 -translate-y-1/2 z-10 text-slate-600">→</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold font-display text-white">Global Accuracy vs Rounds</h3>
              <span className="text-xs font-mono text-emerald-400 font-semibold">{globalAccuracy}%</span>
            </div>
            <p className="text-xs text-slate-400 mb-4">Model accuracy convergence across federated rounds.</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metricsHistory}>
                <defs>
                  <linearGradient id="accuracyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4cd7f6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#4cd7f6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="round" stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <YAxis domain={[60, 100]} stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Tooltip contentStyle={{ backgroundColor: '#0B1326', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                <Area type="monotone" dataKey="accuracy" stroke="#4cd7f6" strokeWidth={2.5} fillOpacity={1} fill="url(#accuracyGrad)" name="Accuracy (%)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold font-display text-white">Training Loss</h3>
              <span className="text-xs font-mono text-[#4cd7f6] font-semibold">{globalLoss}</span>
            </div>
            <p className="text-xs text-slate-400 mb-4">Cross-entropy loss with Focal Loss optimization.</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metricsHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="round" stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <YAxis domain={[0.1, 0.8]} stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Tooltip contentStyle={{ backgroundColor: '#0B1326', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                <Line type="monotone" dataKey="loss" stroke="#F59E0B" strokeWidth={2.5} dot={false} name="Loss" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold font-display text-white">Bank Participation</h3>
              <span className="text-xs font-mono text-cyan-400 font-semibold">5 Indian Banks</span>
            </div>
            <p className="text-xs text-slate-400 mb-4">Federated aggregation weight contribution per institution.</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={participationData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="name" stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <YAxis stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0B1326', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                  formatter={(val, name, item) => [`${val}% weight`, item.payload.fullName]}
                />
                <Bar dataKey="contribution" fill="#3B82F6" radius={[6, 6, 0, 0]} name="Contribution %" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Participating Banks Table */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold font-display text-white flex items-center gap-2">
              Participating Indian Financial Institutions
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/10 text-cyan-300 border border-blue-500/30">
                5 Nodes Registered
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              All client institutions collaboratively train credit models without moving raw confidential records.
            </p>
          </div>
          <Link to="/banks" className="text-xs font-semibold text-[#4cd7f6] hover:underline flex items-center gap-1">
            <span>View All Nodes</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">Bank Name</th>
                <th className="py-3 px-4">Training Status</th>
                <th className="py-3 px-4">Update Status</th>
                <th className="py-3 px-4">Local Accuracy</th>
                <th className="py-3 px-4">Contribution</th>
                <th className="py-3 px-4 text-right">Data Samples</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {banks.map((bank) => {
                const bs = getBankState(bank.id);
                return (
                  <tr key={bank.id} className="hover:bg-[#131B2E] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600/30 to-[#4cd7f6]/20 border border-[#4cd7f6]/40 flex items-center justify-center font-bold text-xs text-[#4cd7f6]">
                          {bank.code}
                        </div>
                        <div>
                          <div className="font-semibold text-white">{bank.name}</div>
                          <div className="text-[11px] font-mono text-slate-400">{bank.location}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={bank.status} />
                    </td>
                    <td className="py-3.5 px-4">
                      {bs.updateSubmitted ? (
                        <span className="flex items-center gap-1.5 text-emerald-400 font-mono text-[11px] font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Received
                        </span>
                      ) : bs.phase === 'training' ? (
                        <span className="flex items-center gap-1.5 text-amber-400 font-mono text-[11px]">
                          <RotateCw className="w-3.5 h-3.5 animate-spin" /> Training
                        </span>
                      ) : bank.selectionStatus === 'Standby' ? (
                        <span className="text-slate-600 font-mono text-[11px]">— Standby</span>
                      ) : (
                        <span className="text-slate-500 font-mono text-[11px]">Pending</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-white">{bank.localAccuracy}%</div>
                      <div className="text-[10px] text-slate-400">Loss: {bank.loss}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-20 bg-[#060B18] rounded-full h-1.5 overflow-hidden">
                          <div className="bg-[#4cd7f6] h-full rounded-full" style={{ width: `${bank.federatedContributionWeight * 100 * 3}%` }} />
                        </div>
                        <span className="font-mono text-slate-300 text-xs">{Math.round(bank.federatedContributionWeight * 100)}%</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-300">
                      {bank.dataSize.toLocaleString()} records
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Challenges */}
      <ChallengesGrid />
    </div>
  );
};
