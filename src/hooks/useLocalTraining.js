import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchLatestTraining,
  fetchTrainingDependencies,
  fetchTrainingJob,
  fetchTrainingRegistry,
  startBankTrainingJob,
} from '../api/phase3Api';

const TERMINAL = new Set(['completed', 'failed', 'interrupted']);

export const useLocalTraining = (bankId, datasetId, profile) => {
  const [registry, setRegistry] = useState(null);
  const [dependencies, setDependencies] = useState(null);
  const [job, setJob] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(Boolean(bankId));
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(null);
  const timerRef = useRef(null);

  const refresh = useCallback(async () => {
    if (!bankId) return;
    setLoading(true);
    try {
      const [nextRegistry, nextDependencies, latest] = await Promise.all([
        fetchTrainingRegistry(),
        fetchTrainingDependencies(),
        fetchLatestTraining(bankId),
      ]);
      setRegistry(nextRegistry);
      setDependencies(nextDependencies);
      const latestJob = latest.job || null;
      const matchingCompletedResult = Boolean(
        latest.report_available === true &&
        latest.artifact_verified === true &&
        latestJob?.job_id === latest.job_id &&
        latestJob?.status === 'completed' &&
        latestJob?.stage === 'completed' &&
        latestJob?.bank_id === bankId &&
        latestJob?.dataset_id === datasetId &&
        latestJob?.report_available === true &&
        latestJob?.artifact_verified === true &&
        latest.report?.status === 'completed' &&
        latest.report?.job_id === latestJob.job_id &&
        latest.report?.bank_id === bankId &&
        latest.report?.dataset_id === datasetId &&
        latest.report?.artifact?.verified === true
      );
      setJob(latestJob);
      setReport(matchingCompletedResult ? latest.report : null);
      setError(matchingCompletedResult ? null : (latest.error || null));
    } catch (requestError) {
      setError(requestError.message || 'Unable to reach the local training service');
    } finally {
      setLoading(false);
    }
  }, [bankId]);

  useEffect(() => {
    refresh();
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [refresh]);

  const poll = useCallback((jobId) => {
    const check = async () => {
      try {
        const next = await fetchTrainingJob(jobId, bankId);
        setJob(next);
        if (TERMINAL.has(next.status)) {
          if (next.status === 'completed') {
            const matchingCompletedResult = Boolean(
              next.report_available === true &&
              next.artifact_verified === true &&
              next.bank_id === bankId &&
              next.dataset_id === datasetId &&
              next.report?.status === 'completed' &&
              next.report?.job_id === next.job_id &&
              next.report?.bank_id === bankId &&
              next.report?.dataset_id === datasetId &&
              next.report?.artifact?.verified === true
            );
            setReport(matchingCompletedResult ? next.report : null);
            if (!matchingCompletedResult) setError('Training completed without a verified report for this bank and dataset.');
          }
          else setError(next.error || `Local training ${next.status}`);
          setStarting(false);
          return;
        }
        timerRef.current = window.setTimeout(check, 800);
      } catch (requestError) {
        setError(requestError.message || 'Unable to read local training job status');
        setStarting(false);
      }
    };
    check();
  }, [bankId]);

  const start = useCallback(async () => {
    if (starting || !bankId || !datasetId) return;
    setStarting(true);
    setError(null);
    try {
      const created = await startBankTrainingJob(bankId, datasetId, profile);
      setJob(created);
      poll(created.job_id);
    } catch (requestError) {
      const existingJobId = requestError?.status === 409 ? requestError?.payload?.detail?.job_id : null;
      if (existingJobId) {
        setJob({ job_id: existingJobId, status: 'queued', stage: 'queued' });
        poll(existingJobId);
        return;
      }
      setError(requestError.message || 'Unable to start local training');
      setStarting(false);
    }
  }, [bankId, datasetId, poll, profile, starting]);

  const model = registry?.models?.find(item => item.dataset_id === datasetId) || null;
  const dependency = dependencies?.dependencies?.[datasetId] || model?.dependency || null;
  return { registry, dependencies, model, dependency, job, report, loading, starting, error, start, refresh };
};
