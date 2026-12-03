import { useCallback, useEffect, useState } from 'react';
import { fetchPreprocessingAdminBanks } from '../api/phase2Api';
import { fetchTrainingJobs } from '../api/phase3Api';

const STATUS_LABELS = {
  phase2_not_ready: 'Phase 2 not ready',
  ready_not_trained: 'Ready, not trained',
  training: 'Training',
  completed: 'Completed',
  failed: 'Failed',
};

const newestJob = (jobs) => [...jobs].sort((left, right) => {
  const leftTime = Date.parse(left.completed_at || left.started_at || left.created_at || '') || 0;
  const rightTime = Date.parse(right.completed_at || right.started_at || right.created_at || '') || 0;
  return rightTime - leftTime;
})[0] || null;

export const useBankPhase3Status = () => {
  const [statuses, setStatuses] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const [preprocessing, training] = await Promise.all([
        fetchPreprocessingAdminBanks(),
        fetchTrainingJobs(),
      ]);
      const preprocessingByBank = Object.fromEntries((preprocessing.banks || []).map(item => [item.bank_id, item]));
      const jobsByBank = {};
      (training.jobs || []).forEach(job => {
        jobsByBank[job.bank_id] = [...(jobsByBank[job.bank_id] || []), job];
      });

      const next = {};
      Object.keys(preprocessingByBank).forEach(bankId => {
        const phase2 = preprocessingByBank[bankId];
        const job = newestJob(jobsByBank[bankId] || []);
        let state = 'ready_not_trained';
        if (phase2.status !== 'completed' || phase2.phase3_ready !== true) state = 'phase2_not_ready';
        else if (job?.status === 'queued' || job?.status === 'running') state = 'training';
        else if (job?.status === 'failed' || job?.status === 'interrupted') state = 'failed';
        else if (job?.status === 'completed' && job.artifact_verified === true) state = 'completed';
        next[bankId] = { state, label: STATUS_LABELS[state], phase2, job };
      });
      setStatuses(next);
      setError(null);
    } catch (requestError) {
      setError(requestError.message || 'Unable to read backend training status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 3000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  return { statuses, loading, error, refresh };
};
