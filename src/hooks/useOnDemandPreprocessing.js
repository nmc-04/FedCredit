import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchBankPreprocessing, fetchPreprocessingJob, startBankPreprocessing } from '../api/phase2Api';

const TERMINAL = new Set(['completed', 'failed', 'interrupted']);

export const useOnDemandPreprocessing = (bankId, datasetId, profile) => {
  const [report, setReport] = useState(null);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(Boolean(bankId));
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(null);
  const timerRef = useRef(null);

  const refreshLatest = useCallback(async () => {
    if (!bankId) return;
    setLoading(true);
    try {
      const latest = await fetchBankPreprocessing(bankId);
      setReport(latest.status === 'not_run' ? null : latest);
      setError(null);
    } catch (requestError) {
      setError(requestError.message || 'Unable to reach preprocessing service');
    } finally {
      setLoading(false);
    }
  }, [bankId]);

  useEffect(() => {
    let cancelled = false;
    refreshLatest();
    return () => {
      cancelled = true;
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [refreshLatest]);

  const poll = useCallback((jobId) => {
    const check = async () => {
      try {
        const next = await fetchPreprocessingJob(jobId, bankId);
        setJob(next);
        if (TERMINAL.has(next.status)) {
          if (next.status === 'completed') setReport(next.report || null);
          else setError(next.error || `Preprocessing ${next.status}`);
          setStarting(false);
          return;
        }
        timerRef.current = window.setTimeout(check, 800);
      } catch (requestError) {
        setError(requestError.message || 'Unable to read preprocessing job status');
        setStarting(false);
      }
    };
    check();
  }, [bankId]);

  const prepare = useCallback(async () => {
    if (starting || !bankId || !datasetId) return;
    setStarting(true);
    setError(null);
    try {
      const created = await startBankPreprocessing(bankId, datasetId, profile);
      setJob(created);
      poll(created.job_id);
    } catch (requestError) {
      const existingJobId = requestError?.status === 409 ? requestError?.payload?.detail?.job_id : null;
      if (existingJobId) {
        try {
          const latest = await fetchBankPreprocessing(bankId);
          if (latest?.status === 'completed') {
            setReport(latest);
            setJob({ job_id: existingJobId, status: 'completed', stage: 'completed', report: latest });
            setStarting(false);
            return;
          }
        } catch {
          // Fall through to polling the existing job if the latest report cannot be read.
        }
        setJob({ job_id: existingJobId, status: 'queued', stage: 'queued' });
        poll(existingJobId);
        return;
      }
      setError(requestError.message || 'Unable to start preprocessing');
      setStarting(false);
    }
  }, [bankId, datasetId, poll, profile, starting]);

  return { report, job, loading, starting, error, prepare, refreshLatest };
};
