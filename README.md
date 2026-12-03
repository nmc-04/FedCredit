# Federated Learning for Credit Risk Assessment

[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Protocol](https://img.shields.io/badge/FL_Protocol-FedAvg_v2.4-00D2FF)](https://arxiv.org/abs/1602.05629)

A fintech banking web application designed for a final-year engineering project demonstrating how distributed financial institutions collaboratively train a global credit risk scoring model using **Federated Learning (FedAvg)** without sharing sensitive or raw customer data.

---

## 🏛️ Project Overview & Architecture

In traditional credit risk assessment, banks are restricted by banking secrecy, GDPR, and privacy regulations from pooling customer data. This project resolves that barrier:
- **Zero Raw Data Exchange**: Local customer records remain strictly on-premise at each bank node.
- **Privacy Preservation**: Local Differential Privacy ($\epsilon = 1.2$) and Secure Multi-Party Aggregation.
- **Consortium Synergy**: 5 configurable client banks (Bank 1 through Bank 5) collaboratively train a global credit risk model in the existing frontend simulation.
- **Inference Engine**: Live Credit Risk Evaluation tool with a visual Risk Gauge, probability of default calculation, and SHAP-style attribution.

---

## 🚀 How to Run Locally

### 1. Prerequisites
- **Node.js** (v18 or higher recommended)
- **npm** (v9 or higher)

### 2. Start the Development Server
```bash
# Navigate to the project directory
cd C:\Users\divya\Downloads\Major_BEFL\FL

# Start local Vite server
npm run dev
```
Open your browser at: **`http://localhost:5173/`**

### Phase 1: Reproducible client partitions

The repository now includes an offline Python preparation module under
`data_preparation/`. It uses the observed `taiwan/taiwan.csv` benchmark, keeps a
global holdout test set separate, and creates five disjoint client partitions
with configurable IID, label, feature, quantity, and combined heterogeneity
profiles.

```powershell
python -m data_preparation.prepare
```

Raw partitions and provenance assignments are written to the ignored
`data_preparation/output/` directory. The metadata-only manifest is written to
`public/data/partition_manifest.json` and is displayed by the Admin **Dataset
Preparation** screen. Phase 1 does not implement model training, encryption,
differential privacy, or production server-side aggregation.

### 3. Production Build
```bash
npm run build
npm run preview
```

---

## 🖥️ System Modules & Pages

| # | Page | Key Features & Functionality |
|---|------|------------------------------|
| **1** | **Login Portal** | Role-based authentication (**Admin** vs **Bank Client Node**), fast one-click presentation shortcuts, bank node switcher. |
| **2** | **Admin Dashboard** | FL Server overview: Global Model Accuracy, Global Loss, Active Banks count, Bandwidth Saved (99.5%), Interactive Recharts, Participating Banks status table. |
| **3** | **Bank Dashboard** | Local Bank Node view: Local Model Accuracy, Trust Score, Hardware telemetry (CPU, RAM, Bandwidth gauges), local training history, and demographic Non-IID skew profile. |
| **4** | **Credit Risk Prediction** | Interactive loan underwriting form (Annual Income, Credit Score, Loan Amount, Employment, Debt, Tenure). Renders an **Animated Visual Risk Gauge**, Probability of Default, Credit Risk Score (300-900), approval decision, and feature importance. |
| **5** | **Federated Training** | Live interactive 6-step workflow pipeline (`Local Preprocessing` $\rightarrow$ `Local Training` $\rightarrow$ `Secure Update` $\rightarrow$ `Federated Aggregation` $\rightarrow$ `Global Model Update` $\rightarrow$ `Distribution`). Click **"Execute Round"** to watch live step-by-step animation! |
| **6** | **Analytics Suite** | Recharts interactive visualizations: Global Accuracy vs Rounds, Global Loss curve, Local vs Global accuracy bars, Hardware resource telemetry, and Communication Bandwidth Savings comparison. |
| **7** | **Trust & Byzantine Defense** | Bank reputation scoring, gradient consistency tracking, and an interactive **"Inject Poisoned Update"** button to demonstrate how Multi-Krum detects and excludes malicious updates! |
| **8** | **Audit Logs** | Chronological event logs with SHA-256 checksums, category filtering, search, and one-click JSON export. |
| **9** | **Banks Registry** | Directory of all 5 participating banking institutions with fast node inspection. |
| **10** | **Settings** | Hyperparameters configuration (Learning rate, Local epochs, DP Epsilon $\epsilon$, Clipping norm $C$, Aggregation rule). |
| **11** | **Dataset Preparation** | Metadata-only view of the reproducible five-client partitions, quality checks, class distributions, and holdout integrity. |

---

## 🛡️ The 4 Core Challenges Addressed

1. **Data Heterogeneity (Non-IID)**: Handled via FedProx proximal regularization and localized client drift bounds.
2. **Class Imbalance**: Credit defaults are rare (< 10%). Solved with Focal Loss ($\gamma=2.0$) and local SMOTE rebalancing.
3. **Differential Privacy**: Gaussian noise injection ($\epsilon=1.2, \delta=10^{-5}$) with $L_2$ gradient clipping.
4. **Security & Byzantine Fault Tolerance**: Multi-Krum and Trimmed-Mean defense filtering out gradient poisoning attempts.

---

## 🎨 Tech Stack
- **Frontend Framework**: React 18
- **Build Tool**: Vite 5
- **Styling**: Tailwind CSS (Fintech dark navy theme with cyan glow accents)
- **Charts**: Recharts (Line, Area, Bar, Radar)
- **Icons**: Lucide React
- **Celebration Effects**: Canvas Confetti
- **Data Preparation**: Python, pandas, NumPy, scikit-learn
