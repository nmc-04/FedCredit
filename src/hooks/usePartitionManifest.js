import { useEffect, useState } from 'react';
import { fetchPhase2AdminSnapshot } from '../api/phase2Api';

export const usePartitionManifest = () => {
  const [manifest, setManifest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [preprocessing, setPreprocessing] = useState(null);
  const [compatibility, setCompatibility] = useState(null);
  const [bankSummaries, setBankSummaries] = useState([]);
  const [source, setSource] = useState('service');

  useEffect(() => {
    let cancelled = false;

    fetchPhase2AdminSnapshot()
      .then((payload) => {
        if (!cancelled) {
          setManifest(payload.manifest);
          setPreprocessing(payload.preprocessing);
          setCompatibility(payload.compatibility);
          setBankSummaries(payload.bankSummaries);
          setSource('service');
          setError(null);
        }
      })
      .catch((requestError) => {
        if (!cancelled) {
          fetch('/data/partition_manifest.json', { cache: 'no-store' })
            .then((response) => {
              if (!response.ok) throw new Error(`Manifest fallback failed (${response.status})`);
              return response.json();
            })
            .then((payload) => {
              if (!cancelled) {
                setManifest(payload);
                setSource('static-fallback');
                setError(`Phase 2 service unavailable; showing static Phase 1 fallback. ${requestError.message}`);
              }
            })
            .catch(() => {
              if (!cancelled) setError(requestError.message || 'Unable to load preparation metadata');
            });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { manifest, preprocessing, compatibility, bankSummaries, source, loading, error };
};
