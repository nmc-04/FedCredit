import React, { createContext, useContext, useState, useCallback } from 'react';
import { INITIAL_BANKS } from '../data/mockBanks';
import { ROUNDS_METRICS } from '../data/mockMetrics';

const FLContext = createContext();

const INITIAL_LOGS = [
  {
    id: "log-1",
    timestamp: "14:28:10",
    round: 18,
    type: "SUCCESS",
    category: "Global Model Updated",
    bank: "Aggregation Server",
    checksum: "0x89f2...a1b4",
    message: "Global Model v2 converged. Accuracy improved to 91.8% (+0.1%), Loss reduced to 0.184."
  },
  {
    id: "log-2",
    timestamp: "14:27:55",
    round: 18,
    type: "INFO",
    category: "Aggregation Completed",
    bank: "Aggregation Server",
    checksum: "0x44c1...908e",
    message: "FedAvg aggregation completed across 4 selected client nodes (Bank 1, Bank 2, Bank 3, Bank 4). Byzantine check passed (L2 norms < 0.25)."
  },
  {
    id: "log-3",
    timestamp: "14:27:42",
    round: 18,
    type: "INFO",
    category: "Secure Update Submitted",
    bank: "Bank 2",
    checksum: "0x77d3...ee19",
    message: "Encrypted gradient update received (Size: 3.4 MB). Homomorphic mask verified."
  },
  {
    id: "log-4",
    timestamp: "14:27:38",
    round: 18,
    type: "INFO",
    category: "Secure Update Submitted",
    bank: "Bank 1",
    checksum: "0x221a...bc55",
    message: "Encrypted gradient update received (Size: 3.8 MB). Homomorphic mask verified."
  },
  {
    id: "log-5",
    timestamp: "14:27:10",
    round: 18,
    type: "INFO",
    category: "Local Model Trained",
    bank: "Bank 3",
    checksum: "0x991f...04bc",
    message: "Local training completed: 3 epochs, Focal Loss (gamma=2.0), Differential Privacy noise scale sigma=0.45 added."
  },
  {
    id: "log-6",
    timestamp: "14:26:45",
    round: 18,
    type: "INFO",
    category: "Training Round Started",
    bank: "Aggregation Server",
    checksum: "0x11e4...77fa",
    message: "Round 18 client cohort scheduled: Bank 1, Bank 2, Bank 3, Bank 4 participating. Bank 5 on standby."
  },
  {
    id: "log-7",
    timestamp: "14:15:20",
    round: 17,
    type: "SUCCESS",
    category: "Global Model Updated",
    bank: "Aggregation Server",
    checksum: "0x66bb...1290",
    message: "Global Model v1 successfully distributed to all participating Indian banks."
  }
];

// Initial per-bank training states
const initBankTrainingStates = () => {
  const states = {};
  INITIAL_BANKS.forEach(b => {
    states[b.id] = {
      // 'idle' | 'training' | 'complete' | 'submitted' | 'synced'
      phase: 'idle',
      trainingStep: 0,       // 0 = not started, 1-6 = active step
      stepLabel: '',
      progress: 0,
      localMetrics: null,    // { accuracy, precision, recall, f1 }
      updateReady: false,
      updateSubmitted: false,
      submitStep: 0,         // 0-4 for submission animation
      syncedVersion: 2,      // which global model version this bank has synced
    };
  });
  return states;
};

const TRAINING_STEPS = [
  { label: 'Validating Phase 2 Artifacts', detail: 'Backend validation of bank-local training and validation arrays.' },
  { label: 'Fitting Required Model', detail: 'The dataset-specific estimator is fitted by the backend job.' },
  { label: 'Evaluating Validation Set', detail: 'Metrics are calculated from validation predictions.' },
  { label: 'Verifying Model Artifact', detail: 'The backend reloads and verifies the saved model.' },
];

const SUBMIT_STEPS = [
  'Not implemented in Phase 3',
];

const AGGREGATION_STEPS = [
  'Not implemented in Phase 3',
];

export const FLProvider = ({ children }) => {
  const [currentRound, setCurrentRound] = useState(18);
  const [maxRounds, setMaxRounds] = useState(25);
  const [isTraining, setIsTraining] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [stepMessage, setStepMessage] = useState("Phase 3 local training is available. Federated submission, aggregation, privacy, and synchronization are not implemented.");
  const [banks, setBanks] = useState(INITIAL_BANKS);
  const [globalAccuracy, setGlobalAccuracy] = useState(91.8);
  const [globalLoss, setGlobalLoss] = useState(0.184);
  const [metricsHistory, setMetricsHistory] = useState(ROUNDS_METRICS);
  const [logs, setLogs] = useState(INITIAL_LOGS);
  const [adversarialBankId, setAdversarialBankId] = useState(null);

  // Per-bank training states
  const [bankTrainingStates, setBankTrainingStates] = useState(initBankTrainingStates);

  // Global model version (starts at 2, increments on each aggregation)
  const [globalModelVersion, setGlobalModelVersion] = useState(2);

  // Aggregation state
  const [isAggregating, setIsAggregating] = useState(false);
  const [aggregationStep, setAggregationStep] = useState(0);
  const [aggregationComplete, setAggregationComplete] = useState(false);

  // Helper: generate short hash
  const makeHash = () => "0x" + Math.random().toString(16).substring(2, 6) + "..." + Math.random().toString(16).substring(2, 6);
  const getTime = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
  };

  // Check if all selected banks have submitted their update
  const selectedBanks = banks.filter(b => b.selectionStatus === 'Selected');
  const allUpdatesReceived = selectedBanks.every(b => bankTrainingStates[b.id]?.updateSubmitted);
  const submittedCount = selectedBanks.filter(b => bankTrainingStates[b.id]?.updateSubmitted).length;

  // Phase 3 does not expose a simulated local-training path through this
  // context. The Local Training page uses the backend job API instead.
  const startBankTraining = useCallback(() => {
    setStepMessage("Use the Local Training page for backend-verified training. Federated orchestration is not implemented in Phase 3.");
  }, []);

  const submitBankUpdate = useCallback(() => {
    setStepMessage("Model update submission is not implemented in Phase 3. No encrypted update was sent.");
  }, []);

  const aggregateModels = useCallback(() => {
    setStepMessage("Federated aggregation is not implemented in Phase 3. No global model was generated.");
  }, []);

  const syncGlobalModel = useCallback(() => {
    setStepMessage("Global-model synchronization is not implemented in Phase 3. No model was downloaded.");
  }, []);

  const triggerNextRound = useCallback(() => {
    setStepMessage("Federated round orchestration is not implemented in Phase 3. No round was started.");
  }, []);

  return (
    <FLContext.Provider value={{
      currentRound,
      maxRounds,
      isTraining,
      activeStep,
      stepMessage,
      banks,
      globalAccuracy,
      globalLoss,
      globalModelVersion,
      metricsHistory,
      logs,
      adversarialBankId,
      triggerNextRound,
      // Per-bank workflow
      bankTrainingStates,
      startBankTraining,
      submitBankUpdate,
      syncGlobalModel,
      // Admin aggregation
      aggregateModels,
      isAggregating,
      aggregationStep,
      aggregationComplete,
      allUpdatesReceived,
      submittedCount,
      selectedBanksCount: selectedBanks.length,
      TRAINING_STEPS,
      SUBMIT_STEPS,
      AGGREGATION_STEPS,
    }}>
      {children}
    </FLContext.Provider>
  );
};

export const useFL = () => useContext(FLContext);
