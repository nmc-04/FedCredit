import React from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Database,
  FileCheck2,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react';
import { usePartitionManifest } from '../hooks/usePartitionManifest';

const PROFILE_LABELS = {
  iid_baseline: 'IID baseline',
  label_skew_class_imbalance: 'Label skew + class imbalance',
  feature_distribution_skew: 'Feature-distribution skew',
  quantity_skew: 'Quantity skew',
  combined_label_feature_quantity_skew: 'Combined heterogeneity',
};

const formatProfile = (profile) => PROFILE_LABELS[profile] || profile?.replaceAll('_', ' ') || 'Not configured';
const formatPercent = (value) => (value === null || value === undefined ? '—' : `${(value * 100).toFixed(1)}%`);

const Check = ({ ok, children }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-mono ${
    ok
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
      : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
  }`}>
    {ok ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
    {children}
  </span>
);

export const DatasetPreparation = () => {
  const { manifest, preprocessing, compatibility, bankSummaries, source, loading, error } = usePartitionManifest();
  const clients = [...(manifest?.clients || [])].sort((left, right) => left.client_id.localeCompare(right.client_id, undefined, { numeric: true }));
  const ready = manifest?.status === 'ready';

  return (
    <div className="space-y-6 animate-fadeIn pb-8">
      <section className="rounded-2xl border border-slate-800 bg-gradient-to-r from-[#0B1326] via-[#0F172A] to-[#0B1326] p-6 shadow-lg">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-[#4cd7f6]">
              <Database className="h-4 w-4" />
              Phase 1 + 2 • Dataset Preparation
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-white">Five-client partition & preprocessing registry</h1>
            <p className="mt-1 max-w-3xl text-xs text-slate-300">
              Metadata from the reproducible offline preparation pipeline. Raw benchmark rows and provenance identifiers stay outside the React application.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0B1326] px-3.5 py-2 text-[11px] font-mono text-emerald-400">
            <LockKeyhole className="h-4 w-4" />
            <span>Metadata only</span>
          </div>
        </div>
      </section>

      {loading && (
        <div className="rounded-2xl border border-slate-800 bg-[#0F172A] p-8 text-sm text-slate-300">
          Loading the latest preparation manifest…
        </div>
      )}

      {!loading && !ready && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-sm text-amber-200">
          <div className="flex items-center gap-2 font-bold"><AlertTriangle className="h-4 w-4" /> Dataset partitions are not ready</div>
          <p className="mt-2 text-xs text-amber-100/80">{error || manifest?.message || 'Run the Phase 1 preparation command from the FL project directory.'}</p>
          <code className="mt-4 block rounded-lg border border-amber-500/20 bg-[#060B18] p-3 text-xs text-amber-100">python -m data_preparation.prepare</code>
        </div>
      )}

      {!loading && ready && error && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          {error}
        </div>
      )}

      {!loading && ready && (
        <>
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0F172A] p-5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Source dataset</div>
              <div className="mt-2 text-sm font-bold text-white">{Object.keys(manifest.source_datasets || {}).length} benchmark sources</div>
              <div className="mt-1 text-xs text-slate-400">German • Taiwan • Home Credit • Lending Club</div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0F172A] p-5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Reproducibility</div>
              <div className="mt-2 text-2xl font-bold text-[#4cd7f6]">Seed {manifest.seed}</div>
              <div className="mt-1 text-xs text-slate-400">Pipeline {manifest.pipeline_version}</div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0F172A] p-5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Global holdout</div>
              <div className="mt-2 text-2xl font-bold text-white">{manifest.split.global_holdout_test_records.toLocaleString()}</div>
              <div className="mt-1 text-xs text-slate-400">Never assigned to client training</div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0F172A] p-5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Assigned client rows</div>
              <div className="mt-2 text-2xl font-bold text-emerald-400">{manifest.integrity.source_records_assigned_to_clients.toLocaleString()}</div>
              <div className="mt-1 text-xs text-slate-400">{manifest.integrity.source_records_left_unused_in_training_pool.toLocaleString()} training-pool rows unused</div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-[#0F172A] p-5">
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white">Partition integrity</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <Check ok={manifest.integrity.cross_client_training_overlap_count === 0}>No training overlap</Check>
              <Check ok={manifest.integrity.cross_client_all_split_overlap_count === 0}>No cross-client overlap</Check>
              <Check ok={manifest.integrity.global_holdout_excluded_from_client_training}>Holdout excluded</Check>
              <Check ok={manifest.integrity.all_client_training_validation_disjoint}>Train/validation disjoint</Check>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {clients.map((client) => {
              const target = client.target_distribution;
              const checks = client.quality_checks;
              const primaryFeature = client.difference_from_training_population?.selected_feature_mean_comparison?.LIMIT_BAL;
              return (
                <article key={client.client_id} className="rounded-2xl border border-slate-800 bg-[#0F172A] p-5 shadow-md">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg border border-[#4cd7f6]/30 bg-[#4cd7f6]/10 px-2 py-1 text-xs font-mono font-bold text-[#4cd7f6]">{client.client_id.toUpperCase()}</span>
                        <span className="text-xs font-mono text-emerald-400">Prepared</span>
                      </div>
                      <h3 className="mt-3 text-lg font-bold text-white">{client.display_name}</h3>
                      <p className="mt-1 text-xs text-slate-400">{formatProfile(client.profile)}</p>
                    </div>
                    <FileCheck2 className="h-5 w-5 text-emerald-400" />
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3 text-xs font-mono">
                    <div className="rounded-xl border border-slate-800 bg-[#0B1326] p-3"><span className="block text-[10px] text-slate-400">Training rows</span><strong className="text-white">{client.training_records.toLocaleString()}</strong></div>
                    <div className="rounded-xl border border-slate-800 bg-[#0B1326] p-3"><span className="block text-[10px] text-slate-400">Validation rows</span><strong className="text-white">{client.validation_records.toLocaleString()}</strong></div>
                    <div className="rounded-xl border border-slate-800 bg-[#0B1326] p-3"><span className="block text-[10px] text-slate-400">Default rate</span><strong className="text-amber-300">{formatPercent(target.default_proportion)}</strong></div>
                    <div className="rounded-xl border border-slate-800 bg-[#0B1326] p-3"><span className="block text-[10px] text-slate-400">Non-default rate</span><strong className="text-emerald-300">{formatPercent(target.non_default_proportion)}</strong></div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Check ok={checks.duplicate_rows === 0 && checks.duplicate_source_ids === 0}>No local duplicates</Check>
                    <Check ok={!checks.global_holdout_test_in_training && !checks.global_holdout_test_in_validation}>No holdout leakage</Check>
                  </div>
                  {primaryFeature && (
                    <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-400">
                      <BarChart3 className="h-3.5 w-3.5 text-[#4cd7f6]" />
                      LIMIT_BAL mean delta vs training pool: <span className={primaryFeature.mean_delta >= 0 ? 'text-emerald-300' : 'text-amber-300'}>{primaryFeature.mean_delta > 0 ? '+' : ''}{primaryFeature.mean_delta.toLocaleString()}</span>
                    </div>
                  )}
                </article>
              );
            })}
          </section>

          <section className="rounded-2xl border border-slate-800 bg-[#0F172A] p-5 text-xs text-slate-400">
            <div className="flex items-center gap-2 font-bold text-white"><BarChart3 className="h-4 w-4 text-[#4cd7f6]" /> Phase 1 boundary</div>
            <p className="mt-2 leading-relaxed">The manifest confirms partitioning. Phase 2 preprocessing is fit independently on each bank’s training split and then applied to validation and the untouched global holdout. Model training, encryption, differential privacy, and server-side aggregation remain outside this phase.</p>
            <p className="mt-2 text-[11px] text-slate-500">Data source: {source === 'service' ? 'FastAPI Phase 2 service' : 'static fallback'}.</p>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-[#0F172A] p-5">
            <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-sm font-bold text-white">Phase 2 preprocessing readiness</h2>
                <p className="mt-1 text-xs text-slate-400">{preprocessing?.status === 'available' ? 'Artifacts shown below are created only by explicit bank-local jobs.' : 'No new bank-local artifacts have been created yet.'}</p>
              </div>
              <span className="text-xs font-mono text-[#4cd7f6]">{preprocessing?.model_training_performed ? 'Training detected' : 'No model training'}</span>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
              {bankSummaries.map((bankSummary) => (
                <div key={bankSummary.bank_id} className="rounded-xl border border-slate-800 bg-[#0B1326] p-3">
                  <div className="flex items-center justify-between"><span className="text-xs font-bold text-white">{bankSummary.bank_id.toUpperCase()}</span><span className="text-[10px] text-emerald-300">{bankSummary.status}</span></div>
                  <div className="mt-2 text-[10px] font-mono text-slate-400">Train-only fit • {bankSummary.feature_counts?.transformed || '—'} transformed features</div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
            <div className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-amber-300" /><h2 className="text-sm font-bold text-white">Loan-category compatibility matrix</h2></div>
            <p className="mt-2 text-xs leading-relaxed text-amber-100/80">`params.pdf` is the required source of truth for category parameters, but it is not present in the workspace. Therefore no loan category is marked available or derivable and no values were invented.</p>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {Object.entries(compatibility?.datasets || {}).map(([sourceKey, dataset]) => (
                <div key={sourceKey} className="rounded-xl border border-slate-800 bg-[#0B1326] p-3">
                  <div className="flex items-center justify-between"><span className="text-xs font-bold text-white">{sourceKey.replaceAll('_', ' ')}</span><span className="text-[10px] text-slate-500">{dataset.source_row_count.toLocaleString()} rows</span></div>
                  <div className="mt-2 grid grid-cols-2 gap-2">{dataset.loan_types.map((loan) => <div key={loan.loan_type} className="rounded-lg border border-amber-500/20 p-2"><div className="text-[10px] font-bold text-white">{loan.display_name}</div><div className="mt-1 text-[10px] font-mono text-amber-300">{loan.status}</div></div>)}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 hidden grid-cols-2 gap-2 md:grid-cols-5">
              {(compatibility?.loan_types || ['education', 'home', 'gold', 'personal', 'vehicle'].map((loan_type) => ({ loan_type, display_name: loan_type, status: 'UNRESOLVED' }))).map((loan) => (
                <div key={loan.loan_type} className="rounded-xl border border-amber-500/20 bg-[#0B1326] p-3"><div className="text-xs font-bold text-white">{loan.display_name}</div><div className="mt-1 text-[10px] font-mono text-amber-300">{loan.status}</div></div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
