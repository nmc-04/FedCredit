export const FL_CHALLENGES = [
  {
    id: "heterogeneity",
    title: "Data Heterogeneity (Non-IID)",
    tag: "Non-IID Distribution",
    color: "cyan",
    problem: "Banks serve drastically different borrower demographics (e.g., urban tech professionals vs. rural agricultural farmers). Local client distributions violate Independent and Identically Distributed (IID) assumptions.",
    solution: "Personalized Federated Averaging (FedProx / Scaffold) incorporating proximal regularization terms that bound local client drift and prevent global model divergence.",
    metrics: "Dirichlet distribution parameter α = 0.5; Proximal penalty μ = 0.01",
    statusBadge: "Active (FedProx Regularized)"
  },
  {
    id: "imbalance",
    title: "Data Imbalance",
    tag: "Extreme Class Skew",
    color: "amber",
    problem: "Credit default is inherently rare (< 5-10% of total loans). Standard cross-entropy optimization causes local models to over-predict non-defaulters, increasing Type II errors (false negatives).",
    solution: "Focal Loss combined with Local Synthetic Minority Over-sampling (SMOTE) pre-processing before local gradient calculation.",
    metrics: "Focal parameter γ = 2.0; Minority class weighting α = 0.75",
    statusBadge: "Active (Focal Loss + SMOTE)"
  },
  {
    id: "privacy",
    title: "Differential Privacy & Security",
    tag: "Zero Raw Data Leakage",
    color: "emerald",
    problem: "Sharing raw financial customer data violates GDPR, CCPA, and banking secrecy regulations. Even raw model gradients can potentially be inverted via reconstruction attacks.",
    solution: "Local Differential Privacy (Gaussian mechanism with gradient clipping) combined with Secure Multi-Party Aggregation masks.",
    metrics: "Privacy Budget (ε, δ) = (1.2, 10⁻⁵); L2 Clip Norm C = 1.0",
    statusBadge: "Active (DP-FedAvg & Secure Aggregation)"
  },
  {
    id: "security",
    title: "Adversarial & Poisoning Defense",
    tag: "Byzantine Resilience",
    color: "rose",
    problem: "Malicious or compromised banks could submit poisoned model weights (Sybil or backdoor attacks) to manipulate loan approvals or degrade global performance.",
    solution: "Reputation-based Trust Verification with Robust Byzantine Aggregation (Multi-Krum & Trimmed-Mean) filtering out gradient anomalies.",
    metrics: "Outlier Cutoff Threshold σ > 2.5; Rejected Malicious Updates = 0",
    statusBadge: "Active (Multi-Krum Filter)"
  }
];

export const PIPELINE_STEPS = [
  {
    step: 1,
    id: "local_preprocess",
    title: "Local Data Preprocessing",
    desc: "Feature normalization, missing imputation, and local SMOTE class rebalancing on confidential bank servers.",
    actor: "Local Bank",
    badge: "Zero Raw Data Shared",
    icon: "Database"
  },
  {
    step: 2,
    id: "local_training",
    title: "Local Model Training",
    desc: "Training local credit risk deep neural network / XGBoost surrogate with Focal Loss & gradient clipping.",
    actor: "Local Bank",
    badge: "DP Noise (ε=1.2)",
    icon: "Cpu"
  },
  {
    step: 3,
    id: "secure_update",
    title: "Secure Model Update",
    desc: "Encrypted gradient transmission using homomorphic masking to prevent weight inversion attacks.",
    actor: "Encrypted Channel",
    badge: "Secure Masking",
    icon: "Lock"
  },
  {
    step: 4,
    id: "federated_aggregation",
    title: "Federated Aggregation",
    desc: "The aggregation server applies Multi-Krum Byzantine screening and trust-weighted FedAvg computation.",
    actor: "FL Aggregation Server",
    badge: "FedAvg + Robust Filtering",
    icon: "Layers"
  },
  {
    step: 5,
    id: "global_update",
    title: "Global Model Update",
    desc: "Convergence validation, loss calculation, and updating master global weights (v2.4).",
    actor: "FL Aggregation Server",
    badge: "Global Weights v2.4",
    icon: "ShieldCheck"
  },
  {
    step: 6,
    id: "distribution",
    title: "Distribution to Banks",
    desc: "Broadcasting updated global credit risk parameters back to all participating financial institutions.",
    actor: "All Bank Nodes",
    badge: "Synchronized",
    icon: "Send"
  }
];
