const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export class Phase3ApiError extends Error {
  constructor(path, response, payload, detail) {
    super(`${path} failed (${response.status})${detail ? `: ${detail}` : ''}`);
    this.name = 'Phase3ApiError';
    this.status = response.status;
    this.payload = payload;
  }
}

export const phase3Fetch = async (path, options = {}) => {
  const response = await fetch(`${API_BASE}${path}`, {
    cache: 'no-store',
    ...options,
    headers: { Accept: 'application/json', ...(options.headers || {}) },
  });
  if (!response.ok) {
    const detail = await response.text();
    let payload = null;
    try {
      payload = detail ? JSON.parse(detail) : null;
    } catch {
      payload = null;
    }
    throw new Phase3ApiError(path, response, payload, detail);
  }
  return response.json();
};

const bankHeaders = (bankId) => ({ 'X-Role': 'bank', 'X-Bank-Id': bankId });

export const fetchTrainingRegistry = () => phase3Fetch('/api/v1/training/registry');
export const fetchTrainingDependencies = () => phase3Fetch('/api/v1/training/dependencies');
export const fetchLatestTraining = (bankId) => phase3Fetch(`/api/v1/training/latest/${bankId}`, { headers: bankHeaders(bankId) });
export const fetchTrainingJobs = () => phase3Fetch('/api/v1/training/jobs');
export const fetchTrainingJob = (jobId, bankId) => phase3Fetch(`/api/v1/training/jobs/${jobId}`, { headers: bankHeaders(bankId) });
export const startBankTrainingJob = (bankId, datasetId, profile, hyperparameters = null) => phase3Fetch('/api/v1/training/jobs', {
  method: 'POST',
  headers: { ...bankHeaders(bankId), 'Content-Type': 'application/json' },
  body: JSON.stringify({ dataset_id: datasetId, profile, hyperparameters }),
});
