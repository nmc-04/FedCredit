import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useFL } from '../context/FLContext';
import { StatCard } from '../components/common/StatCard';
import { StatusBadge } from '../components/common/StatusBadge';
import {
  Cpu,
  Database,
  Wifi,
  TrendingUp,
  Layers,
  Lock,
  ShieldCheck,
  ArrowRight,
  Activity,
  Workflow,
  Calculator,
  CheckCircle2,
  Play,
  Send,
  Download,
  Globe,
  RefreshCw
} from 'lucide-react';
import {
  LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { Link } from 'react-router-dom';
import { useBankPreprocessing } from '../hooks/useBankPreprocessing';

export const BankDashboard = () => {
  const { currentUser } = useAuth();
  const {
    banks,
    currentRound,
    isTraining,
    globalAccuracy,
    globalLoss,
    globalModelVersion,
    bankTrainingStates,
    startBankTraining,
    syncGlobalModel,
  } = useFL();

  const currentBankId = currentUser?.bankId || 'bank-2';
  const bank = banks.find(b => b.id === currentBankId) || banks[1];
  const state = bankTrainingStates[currentBankId] || {};
  const { summary: preprocessing, loading: preprocessingLoading, error: preprocessingError } = useBankPreprocessing(currentBankId);
  const { phase, localMetrics, updateSubmitted, syncedVersion } = state;

  const hasNewGlobal = (syncedVersion || 2) < globalModelVersion;
  const preprocessingReady = preprocessing?.status === 'completed' || preprocessing?.phase3_ready === true;
  const trainingRows = preprocessing?.provenance?.training_original_samples
    ?? preprocessing?.row_counts?.train
    ?? null;
  const validationRows = preprocessing?.class_distributions?.validation_after
    ? Object.values(preprocessing.class_distributions.validation_after).reduce((total, count) => total + Number(count || 0), 0)
    : preprocessing?.row_counts?.validation ?? null;

  const hardwareMetrics = [
    { metric: "Local CPU Compute", value: `${bank.cpuUsage}%`, icon: Cpu, progress: bank.cpuUsage, color: "#4cd7f6" },
    { metric: "RAM Allocation", value: `${bank.ramUsage}%`, icon: Database, progress: bank.ramUsage, color: "#10B981" },
    { metric: "Network telemetry (demo)", value: bank.networkUsage, icon: Wifi, progress: 35, color: "#3B82F6" },
    { metric: "Differential Privacy", value: "Not implemented", icon: Lock, progress: 0, color: "#F59E0B" },
  ];

  return (
    <div className="space-y-6 animate-fadeIn pb-8">

      {/* Top Header Card */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 bg-gradient-to-r from-[#0B1326] via-[#0F172A] to-[#0B1326] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg">
        <div className="flex-1">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-semibold text-[#4cd7f6] uppercase tracking-wider">
                Private Institution Portal
              </span>
              <StatusBadge status={bank.status} />
              <StatusBadge status={bank.selectionStatus} />
            </div>
            <h1 className="text-2xl font-bold font-display text-white mt-0.5">
              {bank.name}
            </h1>
            <p className="text-xs font-mono text-slate-400">
              Location: {bank.location} • Isolated Node ID: <span className="text-slate-300">{bank.id}</span>
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center gap-3 flex-wrap">
          <Link
            to="/credit-prediction"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-[#4cd7f6] hover:from-blue-500 hover:to-cyan-400 text-[#060B18] font-bold font-display text-xs shadow-[0_0_20px_rgba(76,215,246,0.3)] transition-all active:scale-95"
          >
            <Calculator className="w-4 h-4 text-[#060B18]" />
            Assess Credit Risk
          </Link>

          <Link
            to="/local-training"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#131B2E] hover:bg-[#1E293B] text-xs font-semibold text-slate-200 border border-slate-700 transition-colors"
          >
            <Play className="w-4 h-4 text-[#4cd7f6]" />
            Local Training
          </Link>

          {localMetrics && !updateSubmitted && (
            <Link
              to="/model-update"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-xs font-semibold text-amber-300 border border-amber-500/30 transition-colors"
            >
              <Send className="w-4 h-4" />
              Submit Update
            </Link>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
        <strong className="text-amber-100">Phase 3 status:</strong> local preprocessing and backend training are real. Update encryption, submission, federated aggregation, differential privacy, and global-model synchronization are not implemented. Values labelled demonstration are not backend evidence.
      </div>

      {/* Global Model Sync Banner — shown when new version available */}
      {hasNewGlobal && (
        <div className="bg-gradient-to-r from-emerald-900/30 to-[#0F172A] rounded-2xl p-5 border border-emerald-500/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">New Global Model Available — v{globalModelVersion}</div>
              <div className="text-xs text-slate-400 mt-0.5">
                The admin has completed aggregation. Sync to start participating in Round {currentRound + 1}.
              </div>
            </div>
          </div>
          <button
            onClick={() => syncGlobalModel(currentBankId)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-400 hover:from-emerald-500 hover:to-emerald-300 text-[#060B18] font-bold font-display text-xs shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all active:scale-95 flex-shrink-0"
          >
            <Download className="w-4 h-4" />
            Sync Model v{globalModelVersion}
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-slate-800 bg-[#0F172A] p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold font-display text-white">Bank-specific preprocessing</h3>
            <p className="mt-0.5 text-xs text-slate-400">Only this bank’s Phase 2 quality summary is available in the bank portal.</p>
          </div>
          <span className={`rounded-lg border px-2 py-1 text-[10px] font-mono ${preprocessingReady ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>
            {preprocessingLoading ? 'Loading…' : preprocessing?.status || 'Not run'}
          </span>
        </div>
        {preprocessingError && (
          <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">{preprocessingError}</div>
        )}
        {preprocessingReady && (
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs font-mono md:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-[#0B1326] p-3"><span className="block text-[10px] text-slate-400">Train rows</span><strong className="text-white">{trainingRows === null ? '—' : trainingRows.toLocaleString()}</strong></div>
            <div className="rounded-xl border border-slate-800 bg-[#0B1326] p-3"><span className="block text-[10px] text-slate-400">Validation</span><strong className="text-white">{validationRows === null ? '—' : validationRows.toLocaleString()}</strong></div>
            <div className="rounded-xl border border-slate-800 bg-[#0B1326] p-3"><span className="block text-[10px] text-slate-400">Transformed features</span><strong className="text-white">{preprocessing.feature_counts?.transformed ?? '—'}</strong></div>
            <div className="rounded-xl border border-slate-800 bg-[#0B1326] p-3"><span className="block text-[10px] text-slate-400">Fit scope</span><strong className="text-emerald-300">Train only</strong></div>
          </div>
        )}
      </div>

      {/* FL Workflow Status — the main new section */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold font-display text-white">Your Federated Learning Journey</h3>
            <p className="text-xs text-slate-400 mt-0.5">Track your participation in Round {currentRound + 1}</p>
          </div>
          <div className="text-xs font-mono text-amber-300">
            Global Model: <strong>Unavailable</strong> • Demo Round {currentRound}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Step 1: Local Data */}
          <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider">Step 1</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex items-center gap-2 mb-1">
              <Database className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold text-white">Local Data</span>
            </div>
            <p className="text-[11px] text-slate-400">{bank.dataSize.toLocaleString()} records secured locally</p>
            <div className="mt-2 text-[10px] font-mono text-emerald-400">🔒 Never leaves {bank.code}</div>
          </div>

          {/* Step 2: Local Training */}
          <Link to="/local-training" className={`p-4 rounded-xl border transition-all hover:border-[#4cd7f6]/40 ${
            localMetrics ? 'bg-emerald-500/5 border-emerald-500/20' : phase === 'training' ? 'bg-amber-500/5 border-amber-500/20' : 'bg-[#0B1326] border-slate-800'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Step 2</span>
              {localMetrics ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : phase === 'training' ? <RefreshCw className="w-4 h-4 text-amber-400 animate-spin" /> : null}
            </div>
            <div className="flex items-center gap-2 mb-1">
              <Cpu className={`w-4 h-4 ${localMetrics ? 'text-emerald-400' : phase === 'training' ? 'text-amber-400' : 'text-[#4cd7f6]'}`} />
              <span className="text-xs font-bold text-white">Local Training</span>
            </div>
            <p className="text-[11px] text-slate-400">
              {localMetrics ? `Acc: ${localMetrics.accuracy}% • F1: ${localMetrics.f1}%` : phase === 'training' ? 'In progress...' : 'Click to start training'}
            </p>
            <div className={`mt-2 text-[10px] font-mono ${localMetrics ? 'text-emerald-400' : 'text-[#4cd7f6]'}`}>
              {localMetrics ? '✓ Complete' : '→ Start Training'}
            </div>
          </Link>

          {/* Step 3: Submit Update */}
          <Link to="/model-update" className={`p-4 rounded-xl border transition-all hover:border-[#4cd7f6]/40 ${
            updateSubmitted ? 'bg-emerald-500/5 border-emerald-500/20' : localMetrics ? 'bg-[#4cd7f6]/5 border-[#4cd7f6]/30' : 'bg-[#0B1326] border-slate-800'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Step 3</span>
              {updateSubmitted && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
            </div>
            <div className="flex items-center gap-2 mb-1">
              <Send className={`w-4 h-4 ${updateSubmitted ? 'text-emerald-400' : localMetrics ? 'text-[#4cd7f6]' : 'text-slate-500'}`} />
              <span className="text-xs font-bold text-white">Submit Update</span>
            </div>
            <p className="text-[11px] text-slate-400">
              {'Update submission not implemented in Phase 3'}
            </p>
            <div className={`mt-2 text-[10px] font-mono ${updateSubmitted ? 'text-emerald-400' : localMetrics ? 'text-[#4cd7f6]' : 'text-slate-600'}`}>
              {'Unavailable'}
            </div>
          </Link>

          {/* Step 4: Sync Global Model */}
          <div className={`p-4 rounded-xl border ${
            (syncedVersion || 2) === globalModelVersion && globalModelVersion > 2 ? 'bg-emerald-500/5 border-emerald-500/20' : hasNewGlobal && updateSubmitted ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-[#0B1326] border-slate-800'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Step 4</span>
              <span className="text-[10px] font-mono text-amber-300">N/A</span>
            </div>
            <div className="flex items-center gap-2 mb-1">
              <Globe className={`w-4 h-4 ${hasNewGlobal && updateSubmitted ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span className="text-xs font-bold text-white">Global Model Sync</span>
            </div>
            <p className="text-[11px] text-slate-400">
              {'Global model synchronization not implemented'}
            </p>
            <div className={`mt-2 text-[10px] font-mono ${hasNewGlobal && updateSubmitted ? 'text-emerald-400' : 'text-slate-600'}`}>
              {'Unavailable'}
            </div>
          </div>
        </div>
      </div>

      {/* Main Bank Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Local Model Accuracy (demo)"
          value={`${bank.localAccuracy}%`}
          subtitle="Static dashboard demo value"
          trend="Not a backend metric"
          trendType="positive"
          icon={TrendingUp}
          badge="DEMO"
          badgeColor="amber"
        />
        <StatCard
          title="Current Training Round"
          value={`Round ${currentRound}`}
          subtitle="Federated Cycle Sync"
          icon={Activity}
          badge={isTraining ? "In Progress" : "Synchronized"}
          badgeColor={isTraining ? "amber" : "emerald"}
        />
        <StatCard
          title="Training Status"
          value={bank.status}
          subtitle={`Local Loss: ${bank.loss}`}
          icon={Cpu}
          badge={bank.selectionStatus}
          badgeColor={bank.selectionStatus === 'Selected' ? "cyan" : "neutral"}
        />
        <StatCard
          title="Dataset Contribution"
          value={`${Math.round(bank.federatedContributionWeight * 100)}% Weight`}
          subtitle={`${bank.dataSize.toLocaleString()} Local Samples`}
          icon={Layers}
          badge={`${bank.trustScore} Trust`}
          badgeColor="emerald"
        />
      </div>

      {/* Role in FL Section */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold font-display text-white flex items-center gap-2">
              {bank.name}'s Role in Federated Learning
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30">
                Phase 3 local-only scope
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {bank.name}'s local preprocessing and model-training scope. No shared global model is produced in Phase 3.
            </p>
          </div>
          <div className="text-[11px] font-mono text-emerald-400 flex items-center gap-1.5 bg-[#0B1326] px-3 py-1.5 rounded-xl border border-slate-800">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Raw customer records stay on {bank.code} servers</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#0B1326] border border-slate-800">
            <div className="flex items-center gap-2 text-xs font-bold text-white mb-2">
              <Database className="w-4 h-4 text-[#4cd7f6]" />
              Local Private Data Store
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Maintains {bank.dataSize.toLocaleString()} proprietary credit files under RBI banking secrecy norms.
              Features demographic skew: <strong className="text-slate-300">{bank.heterogeneitySkew}</strong>.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#0B1326] border border-slate-800">
            <div className="flex items-center gap-2 text-xs font-bold text-white mb-2">
              <Cpu className="w-4 h-4 text-blue-400" />
              On-Premise Model Training
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              The backend trains the required dataset-specific estimator on the prepared local arrays. Differential privacy noise is not implemented.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#0B1326] border border-slate-800">
            <div className="flex items-center gap-2 text-xs font-bold text-white mb-2">
              <Lock className="w-4 h-4 text-emerald-400" />
              Encrypted Parameter Upload
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              No parameter upload is performed. Encryption, secure multi-party computation, and aggregation are not implemented in Phase 3.
            </p>
          </div>
        </div>
      </div>

      {/* Model Performance Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold font-display text-white">{bank.name} Accuracy Trajectory</h3>
              <span className="text-xs font-mono text-[#4cd7f6] font-bold">{bank.localAccuracy}%</span>
            </div>
            <p className="text-xs text-slate-400 mb-4">Local credit evaluation accuracy across recent federated rounds.</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={bank.history}>
                <defs>
                  <linearGradient id="localBankGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="round" tickFormatter={(r) => `R${r}`} stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <YAxis domain={[80, 95]} stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Tooltip contentStyle={{ backgroundColor: '#0B1326', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                <Area type="monotone" dataKey="accuracy" stroke="#3B82F6" strokeWidth={2.5} fillOpacity={1} fill="url(#localBankGrad)" name="Accuracy (%)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold font-display text-white">{bank.name} Local Loss Trajectory</h3>
              <span className="text-xs font-mono text-emerald-400 font-bold">{bank.loss}</span>
            </div>
            <p className="text-xs text-slate-400 mb-4">Loss minimization during on-premise training iterations.</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={bank.history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="round" tickFormatter={(r) => `R${r}`} stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <YAxis domain={[0.1, 0.45]} stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Tooltip contentStyle={{ backgroundColor: '#0B1326', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }} />
                <Line type="monotone" dataKey="loss" stroke="#10B981" strokeWidth={2.5} dot={{ r: 4, fill: '#10B981' }} name="Local Loss" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Resource Telemetry */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800">
        <h3 className="text-sm font-bold font-display text-white mb-1">
          {bank.name} Local Compute & Resource Telemetry
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          Dedicated node resource allocation and differential privacy consumption for local training epochs.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {hardwareMetrics.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.metric} className="p-4 rounded-xl bg-[#0B1326] border border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-400">{item.metric}</span>
                  <Icon className="w-4 h-4 text-[#4cd7f6]" />
                </div>
                <div className="text-lg font-bold font-mono text-white mb-2">{item.value}</div>
                <div className="w-full bg-[#131B2E] rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${item.progress}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
