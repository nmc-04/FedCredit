import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useFL } from '../context/FLContext';
import { Link } from 'react-router-dom';
import { useLocalTraining } from '../hooks/useLocalTraining';
import {
  Send,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Server,
  Download,
  RotateCw,
  ArrowRight,
  RefreshCw,
  Globe,
  Zap,
  Info
} from 'lucide-react';

export const ModelUpdate = () => {
  const { currentUser } = useAuth();
  const {
    banks,
    currentRound,
    globalModelVersion,
  } = useFL();

  const bankId = currentUser?.bankId || 'bank-2';
  const bank = banks.find(b => b.id === bankId) || banks[1];
  const datasetId = bank.benchmark === 'German Credit' ? 'german' : bank.benchmark === 'Taiwan Credit' ? 'taiwan' : bank.benchmark === 'Home Credit' ? 'home_credit' : 'lending_club';
  const profiles = { 'bank-1': 'german_benchmark', 'bank-2': 'taiwan_label_skew', 'bank-3': 'taiwan_feature_skew', 'bank-4': 'home_credit_benchmark', 'bank-5': 'lending_club_benchmark' };
  const { report: trainingReport, loading: trainingLoading, error: trainingError } = useLocalTraining(bankId, datasetId, profiles[bankId]);
  const localMetrics = trainingReport?.validation?.metrics || null;
  const hasVerifiedLocalArtifact = trainingReport?.artifact?.verified === true;
  const isSubmitted = false;
  const isSubmitting = false;
  const hasNewGlobal = false;
  const canSubmit = false;
  const syncedVersion = null;

  return (
    <div className="space-y-6 animate-fadeIn pb-8">

      {/* Header */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 bg-gradient-to-r from-[#0B1326] via-[#0F172A] to-[#0B1326] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`w-2.5 h-2.5 rounded-full ${isSubmitted ? 'bg-emerald-400' : isSubmitting ? 'bg-amber-400 animate-pulse' : canSubmit ? 'bg-[#4cd7f6] animate-pulse' : 'bg-slate-600'}`} />
            <span className="text-xs font-mono font-semibold text-[#4cd7f6] uppercase tracking-wider">
              {bank.code} — Model Update Submission
            </span>
            <span className="text-xs font-mono text-slate-500">• Round {currentRound + 1}</span>
          </div>
          <h1 className="text-2xl font-bold font-display text-white mt-0.5">
            Model Update
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Phase 3 stores {bank.name}'s verified local model artifact and validation report. Update submission is not implemented.
          </p>
        </div>

        {/* Sync card */}
        <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-mono text-amber-200">
          Phase 3 local artifact only
        </span>
      </div>

      {/* Two-column layout: Submit flow + Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LEFT: Update submission card */}
        <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 flex flex-col">
          <h3 className="text-sm font-bold font-display text-white mb-1">Model Update Submission</h3>
          <p className="text-xs text-slate-400 mb-5">
            No encrypted update has been generated or transmitted by the Phase 3 backend.
          </p>

          {/* Update metadata */}
          <div className="space-y-2.5 mb-5">
            {[
              { label: 'Current Round', value: `Round ${currentRound + 1}` },
              { label: 'Local Training', value: trainingLoading ? 'Checking backend…' : hasVerifiedLocalArtifact ? '✓ Completed' : trainingError ? 'Failed/unavailable' : 'Not verified', valueClass: hasVerifiedLocalArtifact ? 'text-emerald-400' : 'text-slate-400' },
              { label: 'Model Update', value: 'Not implemented in Phase 3', valueClass: 'text-amber-300' },
              { label: 'Status', value: 'Not submitted', valueClass: 'text-slate-500' },
            ].map(row => (
              <div key={row.label} className="flex items-center justify-between p-3 rounded-xl bg-[#0B1326] border border-slate-800">
                <span className="text-xs font-mono text-slate-400">{row.label}</span>
                <span className={`text-xs font-mono font-bold ${row.valueClass || 'text-white'}`}>{row.value}</span>
              </div>
            ))}
          </div>

          {/* Submit / status button */}
          {!canSubmit && !isSubmitting && !isSubmitted && (
            <div className="mt-auto p-4 rounded-xl bg-[#0B1326] border border-slate-800 text-center">
              <p className="text-xs text-slate-500">
                Complete local training first.{' '}
                <Link to="/local-training" className="text-[#4cd7f6] hover:underline">
                  Go to Local Training →
                </Link>
              </p>
            </div>
          )}

          <div className="mt-auto p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 text-center">
            <p className="text-xs text-amber-200">Update generation, encryption, and submission are not implemented in Phase 3. Nothing was sent to an aggregation server.</p>
          </div>
        </div>

        {/* RIGHT: Transmission animation */}
        <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 flex flex-col">
          <h3 className="text-sm font-bold font-display text-white mb-1">Secure Transmission</h3>
          <p className="text-xs text-slate-400 mb-5">
            No transmission channel is active. The backend has no update-receiving endpoint in Phase 3.
          </p>

          {/* Animated pipeline visual */}
          {false ? (
            <div className="space-y-3 mb-5">
              {SUBMIT_STEPS.map((step, idx) => {
                const isDone = submitStep > idx;
                const isActive = submitStep === idx + 1 && isSubmitting;
                return (
                  <div
                    key={step}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all ${
                      isDone
                        ? 'bg-emerald-500/5 border-emerald-500/20'
                        : isActive
                        ? 'bg-[#4cd7f6]/5 border-[#4cd7f6]/30'
                        : 'bg-[#0B1326] border-slate-800'
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      isDone ? 'bg-emerald-500/20' : isActive ? 'bg-[#4cd7f6]/20' : 'bg-[#131B2E]'
                    }`}>
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : isActive ? (
                        <RotateCw className="w-4 h-4 text-[#4cd7f6] animate-spin" />
                      ) : (
                        <span className="text-[10px] font-mono text-slate-600">{idx + 1}</span>
                      )}
                    </div>
                    <span className={`text-xs font-semibold ${
                      isDone ? 'text-emerald-300' : isActive ? 'text-white' : 'text-slate-600'
                    }`}>{step}</span>
                    {isDone && <span className="ml-auto text-[10px] font-mono text-emerald-400">✓</span>}
                  </div>
                );
              })}
            </div>
          ) : (
            /* Pre-submission info */
            <div className="space-y-3 mb-5">
              <div className="p-4 rounded-xl bg-[#0B1326] border border-slate-800">
                <div className="flex items-center gap-2 mb-2">
                  <Lock className="w-4 h-4 text-[#4cd7f6]" />
                  <span className="text-xs font-bold text-white">What is transmitted?</span>
                </div>
                <div className="space-y-1.5 text-[11px] font-mono text-slate-400">
                  <div className="flex items-center gap-1.5 text-amber-300"><Info className="w-3 h-3" /> No payload is transmitted in Phase 3.</div>
                  <div className="flex items-center gap-1.5 text-slate-400">Local model artifact remains on this backend.</div>
                </div>
              </div>
            </div>
          )}

          {/* Submitted success state */}
          {isSubmitted && (
            <div className="mt-auto p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <div className="text-sm font-bold text-white">Update Submitted ✓</div>
              <div className="text-xs text-slate-400 mt-1">
                Awaiting other banks to submit, then admin will aggregate.
              </div>
            </div>
          )}

          {/* Data security footer */}
          <div className="mt-4 flex items-center gap-2 text-[11px] font-mono text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            <span>0 customer records transmitted • No update submission performed</span>
          </div>
        </div>
      </div>

      {/* Global Model Sync Section */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#4cd7f6]" />
              Global Model Status
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              No global model is produced by the Phase 3 backend because submission and aggregation are not implemented.
            </p>
          </div>
          <span className="text-xs font-mono text-[#4cd7f6] bg-[#4cd7f6]/10 px-2.5 py-1 rounded-lg border border-[#4cd7f6]/30">
            Unavailable in Phase 3
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Your synced version */}
          <div className="p-4 rounded-xl bg-[#0B1326] border border-slate-800">
            <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Your Local Model</div>
            <div className="text-xl font-bold font-mono text-white">Local artifact</div>
            <div className="text-[11px] text-slate-400 mt-1">Verified: {hasVerifiedLocalArtifact ? 'yes' : 'no'}</div>
          </div>

          {/* Latest available */}
          <div className={`p-4 rounded-xl border ${hasNewGlobal && isSubmitted ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-[#0B1326] border-slate-800'}`}>
            <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Latest Available</div>
            <div className="text-xl font-bold font-mono text-white">Not available</div>
            <div className="text-[11px] text-slate-400 mt-1">
              No global model artifact exists
            </div>
          </div>

          {/* Sync action */}
          <div className="p-4 rounded-xl bg-[#0B1326] border border-slate-800 flex flex-col justify-between">
            <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2">Sync Action</div>
            <div className="text-[11px] text-amber-200">Synchronization is not implemented.</div>
          </div>
        </div>

        {/* FL round lifecycle */}
        <div className="mt-5 pt-4 border-t border-slate-800">
          <div className="flex items-center gap-3 overflow-x-auto pb-1">
            {[
              { label: 'Local Training', done: hasVerifiedLocalArtifact, icon: Zap },
              { label: 'Submit Update', done: false, icon: Send },
              { label: 'Admin Aggregates', done: false, icon: Server },
              { label: 'Sync Global Model', done: false, icon: RefreshCw },
            ].map((s, i, arr) => {
              const Icon = s.icon;
              return (
                <React.Fragment key={s.label}>
                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-mono font-semibold flex-shrink-0 border ${
                    s.done
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                      : 'bg-[#0B1326] text-slate-500 border-slate-800'
                  }`}>
                    <Icon className="w-3 h-3" />
                    {s.label}
                    {s.done && <CheckCircle2 className="w-3 h-3" />}
                  </div>
                  {i < arr.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-slate-700 flex-shrink-0" />}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
