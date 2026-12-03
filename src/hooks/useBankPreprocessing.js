import { useEffect, useState } from 'react';
import { fetchBankPreprocessing } from '../api/phase2Api';

export const useBankPreprocessing = (bankId) => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(Boolean(bankId));
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    if (!bankId) return undefined;
    setLoading(true);
    fetchBankPreprocessing(bankId)
      .then((payload) => {
        if (!cancelled) {
          setSummary(payload);
          setError(null);
        }
      })
      .catch((requestError) => {
        if (!cancelled) setError(requestError.message || 'Preprocessing service unavailable');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [bankId]);

  return { summary, loading, error };
};
