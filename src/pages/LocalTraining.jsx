import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useFL } from '../context/FLContext';
import { Link } from 'react-router-dom';
import {
  Play,
  RotateCw,
  CheckCircle2,
  Circle,
  Database,
  Cpu,
  Lock,
  ShieldCheck,
  ArrowRight,
  TrendingUp,
  BarChart3,
  Send,
  Info
} from 'lucide-react';
import { useOnDemandPreprocessing } from '../hooks/useOnDemandPreprocessing';
import { useLocalTraining } from '../hooks/useLocalTraining';

const STEP_ICONS = [Database, Database, BarChart3, Cpu, TrendingUp, Lock];

export const LocalTraining = () => {
  const { currentUser } = useAuth();
  const {
    banks,
    currentRound,
  } = useFL();

  const bankId = currentUser?.bankId || 'bank-2';
  const bank = banks.find(b => b.id === bankId) || banks[1];
  const datasetId = bank.benchmark === 'German Credit' ? 'german' : bank.benchmark === 'Taiwan Credit' ? 'taiwan' : bank.benchmark === 'Home Credit' ? 'home_credit' : 'lending_club';
  const { report: preprocessing, job: preprocessingJob, loading: preprocessingLoading, starting: preprocessingStarting, error: preprocessingError, prepare: prepareLocalDataset } = useOnDemandPreprocessing(bankId, datasetId, null);
  const { model, dependency, job: trainingJob, report: trainingReport, loading: trainingLoading, starting: trainingStarting, error: trainingError, start: startLocalTraining } = useLocalTraining(bankId, datasetId, null);
  const matchingCompletedResult = Boolean(
    trainingJob?.status === 'completed' &&
    trainingJob?.stage === 'completed' &&
    trainingJob?.bank_id === bankId &&
    trainingJob?.dataset_id === datasetId &&
    trainingJob?.report_available === true &&
    trainingJob?.artifact_verified === true &&
    trainingReport?.status === 'completed' &&
    trainingReport?.job_id === trainingJob.job_id &&
    trainingReport?.bank_id === bankId &&
    trainingReport?.dataset_id === datasetId &&
    trainingReport?.artifact?.verified === true
  );
  const phase = trainingJob?.status || (trainingReport ? 'unverified' : 'idle');
  const isTraining = trainingStarting || phase === 'queued' || phase === 'running';
  const isComplete = matchingCompletedResult;
  const isSubmitted = false;
  const localMetrics = trainingReport?.validation?.metrics || null;
  const trainingStage = trainingJob?.stage || (trainingReport ? 'unverified' : 'queued');
  const trainingSteps = [
    { label: 'Validating Phase 2 Artifacts', detail: 'Checking the authorized bank-local train and validation arrays...' },
    { label: 'Fitting Required Model', detail: model?.implementation_class || 'Resolving the dataset-specific estimator...' },
    { label: 'Evaluating Validation Set', detail: 'Computing metrics from held-out validation predictions...' },
    { label: 'Verifying Model Artifact', detail: 'Reloading the saved model and matching its predictions...' },
  ];
  const stageNumbers = { validating_phase2_artifacts: 1, fitting_model: 2, evaluating_validation: 3, verifying_artifact: 4, completed: 4 };
  const stageIndex = stageNumbers[trainingStage] || 1;
  const preprocessingReady = preprocessing?.phase3_ready === true;
  const configuredStrategy = datasetId === 'lending_club' ? 'ADAAR (unavailable)' : 'SMOTE';

  return (
    <div className="space-y-6 animate-fadeIn pb-8">

      {/* Header */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 bg-gradient-to-r from-[#0B1326] via-[#0F172A] to-[#0B1326] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`w-2.5 h-2.5 rounded-full ${isTraining ? 'bg-amber-400 animate-pulse' : isComplete ? 'bg-emerald-400' : 'bg-slate-600'}`} />
            <span className="text-xs font-mono font-semibold text-[#4cd7f6] uppercase tracking-wider">
              {bank.code} — Local Training Pipeline
            </span>
            <span className="text-xs font-mono text-slate-500">• Round {currentRound + 1}</span>
          </div>
          <h1 className="text-2xl font-bold font-display text-white mt-0.5">
            Local Model Training
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Train a credit risk model entirely on {bank.name}'s local data.
            Your {bank.dataSize.toLocaleString()} customer records <strong className="text-emerald-400">never leave your servers</strong>.
            Phase 3 keeps the trained model artifact local. No update submission or aggregator is implemented.
          </p>
        </div>

        {/* Action Button */}
        <div className="flex items-center gap-3 flex-shrink-0">
          {isComplete ? (
            <div className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4" />
              Model Artifact Verified
            </div>
          ) : isTraining ? (
            <div className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-300 text-xs font-bold">
              <RotateCw className="w-4 h-4 animate-spin" />
              Training in Progress...
            </div>
          ) : (
            <button
              onClick={startLocalTraining}
              disabled={trainingLoading || trainingStarting || !preprocessingReady || dependency?.available === false}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-[#4cd7f6] hover:from-blue-500 hover:to-cyan-400 text-[#060B18] font-bold font-display text-xs shadow-[0_0_20px_rgba(76,215,246,0.3)] transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Play className="w-4 h-4 fill-current" />
              {trainingLoading ? 'Checking…' : 'Start Local Training'}
            </button>
          )}
        </div>
      </div>

      {/* Privacy Notice */}
      <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
        <ShieldCheck className="w-5 h-5 text-emerald-400 flex-shrink-0" />
        <div className="text-xs text-slate-300">
          <strong className="text-emerald-300">Privacy Guarantee:</strong>{' '}
          {bank.dataSize.toLocaleString()} borrower records remain on {bank.code} servers at all times.
          Only Phase 3 local model metadata is displayed here; update encryption and aggregation are not implemented in this phase.
          Class imbalance ratio: <span className="font-mono text-slate-200">{bank.classImbalanceRatio}</span>.
          Required model: <span className="font-mono text-slate-200">{model?.implementation_class || 'Resolving…'}</span>.
        </div>
      </div>

      {(dependency?.available === false || trainingError) && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          <strong className="text-amber-100">Local training is not available:</strong>{' '}
          {trainingError || dependency?.error}
        </div>
      )}
      {trainingJob && <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-4 text-xs font-mono text-slate-300">Training job {trainingJob.job_id.slice(0, 8)} • {trainingJob.status} • {trainingJob.stage} • Phase 2 run {trainingJob.phase2_run_id}</div>}

      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-sm font-bold font-display text-white">Prepare Local Dataset</h3>
            <p className="mt-1 text-xs text-slate-400">Assigned dataset: <span className="text-[#4cd7f6]">{bank.benchmark}</span>. Preparation runs only when you request it and is restricted to {bank.code}.</p>
            <p className="mt-1 text-[11px] font-mono text-slate-500">Configured imbalance strategy: <span className={datasetId === 'lending_club' ? 'text-amber-300' : 'text-slate-300'}>{preprocessing?.imbalance_strategy?.configured?.strategy_name || configuredStrategy}</span></p>
          </div>
          <button onClick={prepareLocalDataset} disabled={preprocessingStarting || preprocessingLoading} className={`flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold ${preprocessingStarting ? 'cursor-not-allowed bg-amber-500/20 text-amber-300' : 'bg-gradient-to-r from-blue-600 to-[#4cd7f6] text-[#060B18]'}`}>
            <Database className="w-4 h-4" />
            {preprocessingStarting ? 'Preparing…' : 'Prepare Local Dataset'}
          </button>
        </div>
        {preprocessingJob && <div className="mt-4 text-xs font-mono text-[#4cd7f6]">Job {preprocessingJob.job_id.slice(0, 8)} • {preprocessingJob.status} • {preprocessingJob.stage}</div>}
        {preprocessingError && <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">{preprocessingError}</div>}
        {preprocessing && (
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs font-mono md:grid-cols-5">
            <div><span className="block text-[10px] text-slate-500">Strategy</span><strong className="text-white">{preprocessing.imbalance_strategy.configured.strategy_name}</strong></div>
            <div><span className="block text-[10px] text-slate-500">Train before</span><strong className="text-white">{JSON.stringify(preprocessing.class_distributions.training_before)}</strong></div>
            <div><span className="block text-[10px] text-slate-500">Train after</span><strong className="text-white">{JSON.stringify(preprocessing.class_distributions.training_after)}</strong></div>
            <div><span className="block text-[10px] text-slate-500">Synthetic</span><strong className="text-white">{preprocessing.imbalance_strategy.synthetic_samples}</strong></div>
            <div><span className="block text-[10px] text-slate-500">Phase 3</span><strong className={preprocessingReady ? 'text-emerald-300' : 'text-amber-300'}>{preprocessingReady ? 'Ready' : 'Not ready'}</strong></div>
          </div>
        )}
        {preprocessing && <div className="mt-3 grid grid-cols-2 gap-3 text-[11px] font-mono text-slate-400 md:grid-cols-4"><span>Validation: <strong className="text-slate-200">{JSON.stringify(preprocessing.class_distributions.validation_after)}</strong></span><span>Holdout: <strong className="text-slate-200">{JSON.stringify(preprocessing.class_distributions.holdout_after)}</strong></span><span>Features: <strong className="text-slate-200">{preprocessing.feature_counts.transformed}</strong></span><span>Run: <strong className="text-slate-200">{preprocessing.created_at}</strong></span></div>}
        {datasetId === 'lending_club' && !preprocessing && <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">ADAAR is configured for Lending Club but is unavailable because its algorithm specification and implementation are not present. This dataset cannot be marked Phase 3-ready.</div>}
        {!preprocessing && !preprocessingStarting && !preprocessingLoading && <div className="mt-3 text-xs text-slate-500">No new preprocessing run has been completed for this bank.</div>}
      </div>

      {/* Training Pipeline */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-sm font-bold font-display text-white">On-Premises Training Pipeline</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              The backend reports each real training stage; no simulated progress is shown.
            </p>
          </div>
          {(isTraining || isComplete) && (
            <div className="text-xs font-mono text-[#4cd7f6] font-bold">
              {isComplete ? '100%' : trainingStage}
            </div>
          )}
        </div>

        {/* Progress bar */}
          {(isTraining || isComplete) && (
          <div className="w-full bg-[#060B18] rounded-full h-1.5 mb-6 overflow-hidden border border-slate-800">
            <div
              className="bg-gradient-to-r from-blue-600 to-[#4cd7f6] h-full rounded-full transition-all duration-700 shadow-[0_0_10px_rgba(76,215,246,0.5)]"
              style={{ width: `${isComplete ? 100 : Math.round((stageIndex / trainingSteps.length) * 100)}%` }}
            />
          </div>
        )}

        {/* Steps */}
        <div className="space-y-3">
          {trainingSteps.map((step, idx) => {
            const stepNum = idx + 1;
            const Icon = STEP_ICONS[idx];
            const isDone = isComplete || (isTraining && stageIndex > stepNum);
            const isActive = isTraining && stageIndex === stepNum;

            return (
              <div
                key={step.label}
                className={`flex items-center gap-4 p-3.5 rounded-xl transition-all border ${
                  isDone
                    ? 'bg-emerald-500/5 border-emerald-500/20'
                    : isActive
                    ? 'bg-[#4cd7f6]/5 border-[#4cd7f6]/30 shadow-[0_0_15px_rgba(76,215,246,0.1)]'
                    : 'bg-[#0B1326] border-slate-800'
                }`}
              >
                {/* Step number/icon */}
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  isDone
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : isActive
                    ? 'bg-[#4cd7f6]/20 text-[#4cd7f6]'
                    : 'bg-[#131B2E] text-slate-600'
                }`}>
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : isActive ? (
                    <Icon className="w-4 h-4 animate-pulse" />
                  ) : (
                    <span className="text-xs font-mono font-bold">{stepNum}</span>
                  )}
                </div>

                {/* Step label */}
                <div className="flex-1 min-w-0">
                  <div className={`text-xs font-semibold ${isDone ? 'text-emerald-300' : isActive ? 'text-white' : 'text-slate-500'}`}>
                    {step.label}
                  </div>
                  {isActive && (
                    <div className="text-[11px] font-mono text-[#4cd7f6] mt-0.5 truncate">{step.detail}</div>
                  )}
                  {isDone && (
                    <div className="text-[11px] font-mono text-emerald-400/70 mt-0.5">Completed ✓</div>
                  )}
                </div>

                {/* Status indicator */}
                <div className="flex-shrink-0">
                  {isDone && <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">Done</span>}
                  {isActive && <span className="text-[10px] font-mono text-[#4cd7f6] bg-[#4cd7f6]/10 px-2 py-0.5 rounded border border-[#4cd7f6]/30 animate-pulse">Active</span>}
                  {!isDone && !isActive && <span className="text-[10px] font-mono text-slate-600 bg-[#0B1326] px-2 py-0.5 rounded border border-slate-800">Pending</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Local Metrics — shown after training */}
      {localMetrics && (
        <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
                Local Model Performance
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">Round {currentRound + 1}</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Metrics computed locally on {bank.name}'s private dataset.
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-500">Phase 3 validation only</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Accuracy', value: `${(localMetrics.accuracy * 100).toFixed(1)}%`, color: '#4cd7f6' },
              { label: 'Precision', value: `${(localMetrics.precision * 100).toFixed(1)}%`, color: '#3B82F6' },
              { label: 'Recall', value: `${(localMetrics.recall * 100).toFixed(1)}%`, color: '#10B981' },
              { label: 'F1 Score', value: `${(localMetrics.f1 * 100).toFixed(1)}%`, color: '#8B5CF6' },
            ].map(m => (
              <div key={m.label} className="p-4 rounded-xl bg-[#0B1326] border border-slate-800 text-center">
                <div className="text-[11px] font-mono text-slate-400 mb-1 uppercase tracking-wider">{m.label}</div>
                <div className="text-2xl font-bold font-display" style={{ color: m.color }}>{m.value}</div>
              </div>
            ))}
          </div>

          {/* What happens next */}
          <div className="mt-4 p-3.5 rounded-xl bg-[#0B1326] border border-slate-700 flex items-start gap-3">
            <Info className="w-4 h-4 text-[#4cd7f6] flex-shrink-0 mt-0.5" />
            <div className="text-[11px] text-slate-300 leading-relaxed">
              <strong className="text-white">What gets sent to the aggregation server?</strong>{' '}
              Validation metrics are calculated from actual predictions on the untouched local validation artifact. No encrypted update is produced in Phase 3.
            </div>
          </div>
        </div>
      )}

      {/* Idle state info */}
      {phase === 'idle' && (
        <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800">
          <h3 className="text-sm font-bold font-display text-white mb-4">What happens when you click "Start Training"?</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[#0B1326] border border-slate-800">
              <div className="flex items-center gap-2 mb-2">
                <Database className="w-4 h-4 text-[#4cd7f6]" />
                <span className="text-xs font-bold text-white">Your Data Stays Here</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {bank.dataSize.toLocaleString()} credit records remain on {bank.code}'s servers.
                No raw data is uploaded anywhere. Ever.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#0B1326] border border-slate-800">
              <div className="flex items-center gap-2 mb-2">
                <Cpu className="w-4 h-4 text-blue-400" />
                <span className="text-xs font-bold text-white">Local Compute Only</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                The assigned {model?.implementation_class || 'dataset-specific model'} runs against the already prepared bank-local training arrays.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#0B1326] border border-slate-800">
              <div className="flex items-center gap-2 mb-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-white">Local Artifact Only</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Phase 3 persists a verified local model artifact and validation report. No weights are transmitted; privacy and aggregation are later phases.
              </p>
            </div>
          </div>

          <div className="mt-4 flex justify-center">
            <button
              onClick={startLocalTraining}
              disabled={trainingLoading || trainingStarting || !preprocessingReady || dependency?.available === false}
              className="flex items-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-[#4cd7f6] hover:from-blue-500 hover:to-cyan-400 text-[#060B18] font-bold font-display text-sm shadow-[0_0_20px_rgba(76,215,246,0.3)] transition-all active:scale-95"
            >
              <Play className="w-5 h-5 fill-current" />
              Start Local Training — Round {currentRound + 1}
            </button>
          </div>
        </div>
      )}

      {/* Submitted state */}
      {isSubmitted && (
        <div className="bg-emerald-500/5 rounded-2xl p-6 border border-emerald-500/20 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white mb-1">Update Successfully Submitted</h3>
          <p className="text-xs text-slate-400 mb-4">
            {bank.name}'s model update has been securely transmitted to the aggregation server.
            Waiting for all banks to submit, then the admin will run aggregation.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link
              to="/model-update"
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#131B2E] border border-slate-700 hover:border-[#4cd7f6]/40 text-xs text-slate-200 transition-all"
            >
              View Submission Details
            </Link>
            <Link
              to="/bank-dashboard"
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#131B2E] border border-slate-700 hover:border-[#4cd7f6]/40 text-xs text-slate-200 transition-all"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
