import React from 'react';
import { useFL } from '../context/FLContext';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { useNavigate } from 'react-router-dom';
import { usePartitionManifest } from '../hooks/usePartitionManifest';
import { useBankPhase3Status } from '../hooks/useBankPhase3Status';
import { 
  Building2, 
  Database, 
  MapPin, 
  ShieldCheck, 
  ArrowRight, 
  CheckCircle2,
  Lock,
  Cpu
} from 'lucide-react';

export const BanksList = () => {
  const { banks } = useFL();
  const { login } = useAuth();
  const navigate = useNavigate();
  const { manifest, loading: manifestLoading } = usePartitionManifest();
  const { statuses: backendStatuses, error: backendStatusError } = useBankPhase3Status();
  const partitionById = new Map((manifest?.clients || []).map((client) => [client.client_id, client]));

  const handleInspectBank = (bankId) => {
    login('bank', bankId);
    navigate('/bank-dashboard');
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-8">
      {/* Top Banner */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 bg-gradient-to-r from-[#0B1326] via-[#0F172A] to-[#0B1326] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-semibold text-[#4cd7f6] uppercase tracking-wider">
              Consortium Registry
            </span>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/10 text-cyan-300 border border-blue-500/30">
              5 Bank Clients
            </span>
          </div>
          <h1 className="text-2xl font-bold font-display text-white mt-1">
            Participating Bank Clients
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Bank-local Phase 2 preprocessing and Phase 3 model readiness. Encryption, differential privacy, and secure aggregation are not implemented.
          </p>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-400 bg-[#0B1326] px-3.5 py-2 rounded-xl border border-slate-800">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Backend status evidence only</span>
        </div>
      </div>

      {backendStatusError && <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">Backend status unavailable: {backendStatusError}</div>}

      {/* Banks Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {banks.map((bank) => (
          (() => {
            const partition = partitionById.get(bank.id);
            const partitionReady = manifest?.status === 'ready' && partition;
            return (
          <div
            key={bank.id}
            className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 flex flex-col justify-between hover:border-[#4cd7f6]/40 transition-all duration-300 group shadow-md"
          >
            <div>
              {/* Card Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-600/30 to-[#4cd7f6]/20 border border-[#4cd7f6]/40 flex items-center justify-center font-display font-extrabold text-lg text-[#4cd7f6]">
                    {bank.code}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white leading-tight">
                      {bank.name}
                    </h3>
                    <p className="text-[10px] font-mono text-[#4cd7f6] mt-0.5">
                      {partitionReady ? partition.source_key.replaceAll('_', ' ') : bank.benchmark}
                    </p>
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5 font-mono">
                      <MapPin className="w-3 h-3 text-slate-500" />
                      {bank.location}
                    </p>
                  </div>
                </div>
                <StatusBadge status={backendStatuses[bank.id]?.label || 'Checking backend…'} />
              </div>

              {/* Data & Model Statistics */}
              <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#0B1326] border border-slate-800 mb-4 text-xs font-mono">
                <div>
                  <span className="text-[10px] text-slate-400 block">Local Accuracy</span>
                  <span className="font-bold text-white text-sm">{bank.localAccuracy}%</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Loss</span>
                  <span className="font-bold text-emerald-400 text-sm">{bank.loss}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Training rows</span>
                  <span className="text-slate-200">{partitionReady ? partition.training_records.toLocaleString() : manifestLoading ? 'Loading…' : 'Not prepared'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Validation rows</span>
                  <span className="text-emerald-400">{partitionReady ? partition.validation_records.toLocaleString() : '—'}</span>
                </div>
              </div>

              {/* Demographic Skew / Non-IID description */}
              <div className="text-xs text-slate-400 leading-relaxed mb-4">
                <strong className="text-slate-300">Partition Profile:</strong> {partitionReady ? partition.profile.replaceAll('_', ' ') : 'Phase 1 manifest unavailable'}
              </div>
              {partitionReady && (
                <div className="mb-4 flex items-center justify-between rounded-xl border border-slate-800 bg-[#0B1326] px-3 py-2 text-[10px] font-mono">
                  <span className="text-slate-400">Default rate</span>
                  <span className="text-amber-300">{(partition.target_distribution.default_proportion * 100).toFixed(1)}%</span>
                  <span className="text-slate-500">{partition.feature_count} features</span>
                </div>
              )}
            </div>

            {/* Inspect Node Action for presentation demo */}
            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-500">
                Cohort: {bank.selectionStatus}
              </span>
              <button
                onClick={() => handleInspectBank(bank.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#131B2E] hover:bg-slate-800 text-[#4cd7f6] hover:text-cyan-300 text-xs font-semibold transition-all border border-slate-700"
              >
                <span>View {bank.code} Portal</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
            );
          })()
        ))}
      </div>
    </div>
  );
};
