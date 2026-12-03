import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useFL } from '../context/FLContext';
import { 
  LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend 
} from 'recharts';
import { 
  TrendingUp, 
  Activity, 
  Building2, 
  Layers, 
  ShieldCheck, 
  BarChart2,
  Lock
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';

export const Analytics = () => {
  const { currentUser, isAdmin } = useAuth();
  const { metricsHistory, globalAccuracy, globalLoss, banks, currentRound } = useFL();

  const currentBankId = currentUser?.bankId || 'bank-2';
  const myBank = banks.find(b => b.id === currentBankId) || banks[1];

  // Local vs Global accuracy data
  const localVsGlobalData = (isAdmin ? banks : [myBank]).map(b => ({
    name: b.code,
    fullName: b.name,
    localAccuracy: b.localAccuracy,
    globalAccuracy: globalAccuracy,
    delta: +(b.localAccuracy - globalAccuracy).toFixed(1)
  }));

  // Bank participation data
  const participationData = (isAdmin ? banks : [myBank]).map(b => ({
    name: b.code,
    fullName: b.name,
    dataSize: b.dataSize,
    contribution: Math.round(b.federatedContributionWeight * 100),
    trustScore: b.trustScore
  }));

  return (
    <div className="space-y-6 animate-fadeIn pb-8">
      {/* Top Banner */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 bg-gradient-to-r from-[#0B1326] via-[#0F172A] to-[#0B1326] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-semibold text-[#4cd7f6] uppercase tracking-wider">
              {isAdmin ? "Consortium-Wide Analytics" : `${myBank.name} Analytics Portal`}
            </span>
            <span className="text-xs font-mono text-slate-600">•</span>
            <span className="text-xs font-mono text-slate-400">Rounds 1 - {currentRound}</span>
          </div>
          <h1 className="text-2xl font-bold font-display text-white mt-1">
            {isAdmin ? "Federated Learning Convergence Analytics" : `${myBank.name} Performance & Convergence`}
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            {isAdmin
              ? "Backend Phase 2 and local-training evidence is available separately. Global model charts on this page are demonstration data because aggregation is not implemented."
              : `Private Phase 3 training evidence for ${myBank.name}. Global comparison charts are demonstration data because aggregation is not implemented.`
            }
          </p>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-400 bg-[#0B1326] px-3.5 py-2 rounded-xl border border-slate-800">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>{isAdmin ? "DEMONSTRATION DATA • Not synchronized" : "Local backend evidence only"}</span>
        </div>
      </div>

      {/* Key Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Global Model Accuracy (demo)"
          value={`${globalAccuracy}%`}
          subtitle="No backend global model"
          trend="Not a verified metric"
          trendType="positive"
          icon={TrendingUp}
          badge="SIMULATED"
          badgeColor="amber"
        />

        <StatCard
          title="Training Loss"
          value={`${globalLoss}`}
          subtitle="No backend aggregation loss"
          trend="Not a verified metric"
          trendType="positive"
          icon={Activity}
          badge="SIMULATED"
          badgeColor="amber"
        />

        <StatCard
          title={isAdmin ? "Participating Banks" : "Local Accuracy"}
          value={isAdmin ? `${banks.length} Banks` : `${myBank.localAccuracy}%`}
          subtitle={isAdmin ? "Indian Banking Network" : `Benchmark: ${globalAccuracy}%`}
          icon={Building2}
          badge={isAdmin ? "100% Active" : `${myBank.code} Model`}
          badgeColor="cyan"
        />

        <StatCard
          title={isAdmin ? "Total Sample Size" : "Bank Contribution"}
          value={isAdmin ? `${banks.reduce((acc, b) => acc + b.dataSize, 0).toLocaleString()}` : `${Math.round(myBank.federatedContributionWeight * 100)}%`}
          subtitle={isAdmin ? "Confidential Records" : `${myBank.dataSize.toLocaleString()} Local Samples`}
          icon={Layers}
          badge="DEMO / local scope"
          badgeColor="amber"
        />
      </div>

      {/* 4 Focused Core Charts as requested */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Global Model Accuracy */}
        <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#4cd7f6]" />
                Global Model Accuracy (demo)
              </h3>
              <span className="text-xs font-mono text-emerald-400 font-bold">
                {globalAccuracy}%
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Cross-institutional model accuracy convergence curve across consecutive federated training rounds.
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metricsHistory}>
                <defs>
                  <linearGradient id="analyticsAccGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4cd7f6" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#4cd7f6" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="round" stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <YAxis domain={[60, 95]} stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0B1326', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                />
                <Area type="monotone" dataKey="accuracy" stroke="#4cd7f6" strokeWidth={2.5} fillOpacity={1} fill="url(#analyticsAccGrad)" name="Global Accuracy (%)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Training Loss */}
        <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-400" />
                Training Loss Trajectory
              </h3>
              <span className="text-xs font-mono text-amber-400 font-bold">
                {globalLoss}
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Demonstration loss history; no backend FedAvg aggregation has produced these values.
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metricsHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="round" stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <YAxis domain={[0.1, 0.8]} stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0B1326', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                />
                <Line type="monotone" dataKey="loss" stroke="#F59E0B" strokeWidth={2.5} dot={false} name="Loss" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Local vs Global Accuracy */}
        <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-blue-400" />
                Local vs Global Accuracy
              </h3>
              <span className="text-xs font-mono text-cyan-400 font-bold">
                {isAdmin ? "All 5 Banks" : myBank.name}
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Comparison between local institutional credit accuracy and the shared global consensus model.
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={localVsGlobalData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="name" stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <YAxis domain={[80, 96]} stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0B1326', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                  formatter={(val, name, item) => [`${val}%`, `${name} (${item.payload.fullName})`]}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="localAccuracy" fill="#3B82F6" radius={[4, 4, 0, 0]} name="Local Accuracy (%)" />
                <Bar dataKey="globalAccuracy" fill="#4cd7f6" radius={[4, 4, 0, 0]} name="Global Model (%)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Bank Participation */}
        <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-400" />
                Bank Participation & Contribution
              </h3>
              <span className="text-xs font-mono text-emerald-400 font-bold">
                {isAdmin ? "Cohort Distribution" : `${Math.round(myBank.federatedContributionWeight * 100)}% Weight`}
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Relative contribution weight determined by sample size, gradient quality, and reputation score.
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={participationData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="name" stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <YAxis stroke="#64748B" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0B1326', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                  formatter={(val, name, item) => [`${val}% Weight (${item.payload.dataSize.toLocaleString()} samples)`, item.payload.fullName]}
                />
                <Bar dataKey="contribution" fill="#10B981" radius={[4, 4, 0, 0]} name="Aggregation Weight (%)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
