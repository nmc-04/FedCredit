const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export class Phase2ApiError extends Error {
  constructor(path, response, payload, detail) {
    super(`${path} failed (${response.status})${detail ? `: ${detail}` : ''}`);
    this.name = 'Phase2ApiError';
    this.status = response.status;
    this.payload = payload;
  }
}

export const phase2Fetch = async (path, options = {}) => {
  const response = await fetch(`${API_BASE}${path}`, {
    cache: 'no-store',
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.headers || {}),
    },
  });
  if (!response.ok) {
    const detail = await response.text();
    let payload = null;
    try {
      payload = detail ? JSON.parse(detail) : null;
    } catch {
      payload = null;
    }
    throw new Phase2ApiError(path, response, payload, detail);
  }
  return response.json();
};

export const fetchPhase2AdminSnapshot = async () => {
  const [manifest, preprocessing, compatibility, bankSummaries] = await Promise.all([
    phase2Fetch('/api/v1/phase1/manifest'),
    phase2Fetch('/api/v1/preprocessing/status'),
    phase2Fetch('/api/v1/dataset-compatibility'),
    phase2Fetch('/api/v1/preprocessing/banks', { headers: { 'X-Role': 'admin' } }),
  ]);
  return { manifest, preprocessing, compatibility, bankSummaries: bankSummaries.banks || [] };
};

export const fetchBankPreprocessing = (bankId) => phase2Fetch(`/api/v1/preprocessing/banks/${bankId}`, {
  headers: { 'X-Role': 'bank', 'X-Bank-Id': bankId },
});

export const fetchPreprocessingAdminBanks = () => phase2Fetch('/api/v1/preprocessing/banks', {
  headers: { 'X-Role': 'admin' },
});

export const startBankPreprocessing = (bankId, datasetId, profile) => phase2Fetch('/api/v1/preprocessing/jobs', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Role': 'bank', 'X-Bank-Id': bankId },
  body: JSON.stringify({ dataset_id: datasetId, profile }),
});

export const fetchPreprocessingJob = (jobId, bankId) => phase2Fetch(`/api/v1/preprocessing/jobs/${jobId}`, {
  headers: { 'X-Role': 'bank', 'X-Bank-Id': bankId },
});
