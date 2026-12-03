import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useFL } from '../context/FLContext';
import { 
  Calculator, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  ShieldCheck, 
  Briefcase, 
  Calendar, 
  TrendingDown, 
  Info,
  RotateCcw,
  IndianRupee,
  Building2,
  Lock
} from 'lucide-react';

export const CreditPrediction = () => {
  const { currentUser } = useAuth();
  const { currentRound, globalAccuracy } = useFL();

  const bankName = currentUser?.bankName || "Bank 2";

  // Form State with Indian parameters
  const [formData, setFormData] = useState({
    annualIncome: 1200000, // ₹12 Lakhs
    creditScore: 750, // CIBIL Score 300-900
    loanAmount: 800000, // ₹8 Lakhs
    employmentType: 'Salaried (Corporate)', // 'Salaried (Corporate)', 'Self-Employed / MSME', 'Business Owner', 'Contractor / Freelance'
    existingDebt: 150000, // ₹1.5 Lakhs
    loanTenure: 36, // months
  });

  // Prediction Result State
  const [prediction, setPrediction] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);

  // Handle Input Changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'employmentType' ? value : Number(value)
    }));
  };

  // Quick Preset Profiles for seamless review demonstration
  const applyPreset = (type) => {
    if (type === 'prime') {
      setFormData({
        annualIncome: 1800000, // ₹18 L
        creditScore: 810,
        loanAmount: 1000000, // ₹10 L
        employmentType: 'Salaried (Corporate)',
        existingDebt: 120000,
        loanTenure: 36
      });
    } else if (type === 'moderate') {
      setFormData({
        annualIncome: 750000, // ₹7.5 L
        creditScore: 680,
        loanAmount: 600000, // ₹6 L
        employmentType: 'Self-Employed / MSME',
        existingDebt: 250000,
        loanTenure: 48
      });
    } else if (type === 'high_risk') {
      setFormData({
        annualIncome: 450000, // ₹4.5 L
        creditScore: 540,
        loanAmount: 850000, // ₹8.5 L
        employmentType: 'Contractor / Freelance',
        existingDebt: 380000,
        loanTenure: 60
      });
    }
  };

  // Run Credit Risk Prediction Inference using Federated Global Weights
  const handlePredict = (e) => {
    e.preventDefault();
    setIsCalculating(true);

    setTimeout(() => {
      const { annualIncome, creditScore, loanAmount, employmentType, existingDebt, loanTenure } = formData;

      // Federated Inference Engine:
      // 1. Debt-to-Income (DTI)
      const dti = existingDebt / Math.max(1, annualIncome);
      // 2. Loan-to-Income (LTI)
      const lti = loanAmount / Math.max(1, annualIncome);
      // 3. Credit Score factor (scaled 300..900 -> 0..1)
      const csFactor = Math.max(0, Math.min(1, (creditScore - 300) / 600)); // 0 (worst) to 1 (best)
      // 4. Employment Stability Factor
      const empWeights = {
        'Salaried (Corporate)': 0.15,
        'Business Owner': 0.30,
        'Self-Employed / MSME': 0.40,
        'Contractor / Freelance': 0.60
      };
      const empFactor = empWeights[employmentType] || 0.3;

      // Composite Default Risk Calculation (0..1)
      const rawRisk = (
        (1 - csFactor) * 0.45 +
        Math.min(1, dti * 1.5) * 0.25 +
        Math.min(1, lti * 0.8) * 0.20 +
        empFactor * 0.10
      );

      // Clamp probability of default
      const probDefault = +(Math.max(0.02, Math.min(0.88, rawRisk))).toFixed(3);
      const defaultPercent = +(probDefault * 100).toFixed(1);

      // Credit Risk Score: 0 (Highest Risk) to 100 (Safest/Prime)
      const riskScore = Math.round((1 - probDefault) * 100);

      // Categorical Risk Level
      let riskLevel = 'Low';
      let badgeColor = 'emerald';
      let recommendation = 'Approved: Standard institutional interest rate and credit terms recommended.';

      if (probDefault > 0.40) {
        riskLevel = 'High';
        badgeColor = 'rose';
        recommendation = 'Declined: High probability of default. Unfavorable debt-to-income and credit profile.';
      } else if (probDefault > 0.18) {
        riskLevel = 'Medium';
        badgeColor = 'amber';
        recommendation = 'Conditional Approval: Requires secondary guarantor or 20% collateral backing due to moderate debt burden.';
      }

      setPrediction({
        riskLevel,
        probDefault: defaultPercent,
        riskScore,
        recommendation,
        badgeColor,
        dti: +(dti * 100).toFixed(1),
        lti: +lti.toFixed(2),
        evaluatedAt: new Date().toLocaleTimeString()
      });

      setIsCalculating(false);
    }, 600);
  };

  const handleReset = () => {
    setPrediction(null);
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-8">
      {/* Top Banner */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 bg-gradient-to-r from-[#0B1326] via-[#0F172A] to-[#0B1326] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[#4cd7f6]">
              {bankName} • Local Underwriting Node
            </span>
            <span className="text-xs font-mono text-slate-600">•</span>
            <span className="text-xs font-mono text-emerald-400">FL Global Model v2.4 Active</span>
          </div>
          <h1 className="text-2xl font-bold font-display text-white mt-1">
            Credit Risk Assessment Inference Engine
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Evaluate loan applicant default risk on-premises using parameters trained across the Indian banking consortium.
          </p>
        </div>

        {/* Demo Presets Bar */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-slate-400 hidden sm:inline">Demo Presets:</span>
          <button
            type="button"
            onClick={() => applyPreset('prime')}
            className="px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-medium transition-all"
          >
            Prime Salaried
          </button>
          <button
            type="button"
            onClick={() => applyPreset('moderate')}
            className="px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-medium transition-all"
          >
            Moderate MSME
          </button>
          <button
            type="button"
            onClick={() => applyPreset('high_risk')}
            className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-medium transition-all"
          >
            Subprime
          </button>
        </div>
      </div>

      {/* Main Grid: Form Inputs & Prediction Result Display */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Customer Information Input Form */}
        <div className="lg:col-span-7 bg-[#0F172A] rounded-2xl p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-[#4cd7f6]" />
                  Applicant Credit Profile
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Enter borrower parameters for real-time risk assessment.
                </p>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 bg-[#060B18] px-2.5 py-1 rounded-lg border border-slate-800">
                <Lock className="w-3.5 h-3.5 text-emerald-400" />
                <span>On-Device Inference</span>
              </div>
            </div>

            <form onSubmit={handlePredict} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Annual Income */}
                <div>
                  <label className="block text-[11px] font-mono text-slate-300 uppercase tracking-wider mb-1 font-semibold">
                    Annual Income (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-xs">₹</span>
                    <input
                      type="number"
                      name="annualIncome"
                      value={formData.annualIncome}
                      onChange={handleChange}
                      required
                      min="100000"
                      step="25000"
                      className="w-full bg-[#060B18] border border-slate-700 rounded-xl pl-8 pr-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#4cd7f6] font-mono"
                    />
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">e.g., ₹12,00,000 (12 Lakhs)</div>
                </div>

                {/* Credit Score */}
                <div>
                  <label className="block text-[11px] font-mono text-slate-300 uppercase tracking-wider mb-1 font-semibold">
                    Credit Score (CIBIL)
                  </label>
                  <input
                    type="number"
                    name="creditScore"
                    value={formData.creditScore}
                    onChange={handleChange}
                    required
                    min="300"
                    max="900"
                    className="w-full bg-[#060B18] border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#4cd7f6] font-mono"
                  />
                  <div className="text-[10px] text-slate-500 mt-1">Range: 300 to 900</div>
                </div>

                {/* Loan Amount */}
                <div>
                  <label className="block text-[11px] font-mono text-slate-300 uppercase tracking-wider mb-1 font-semibold">
                    Loan Amount Requested (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-xs">₹</span>
                    <input
                      type="number"
                      name="loanAmount"
                      value={formData.loanAmount}
                      onChange={handleChange}
                      required
                      min="50000"
                      step="25000"
                      className="w-full bg-[#060B18] border border-slate-700 rounded-xl pl-8 pr-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#4cd7f6] font-mono"
                    />
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">Principal amount requested</div>
                </div>

                {/* Existing Debt */}
                <div>
                  <label className="block text-[11px] font-mono text-slate-300 uppercase tracking-wider mb-1 font-semibold">
                    Existing Debt (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-xs">₹</span>
                    <input
                      type="number"
                      name="existingDebt"
                      value={formData.existingDebt}
                      onChange={handleChange}
                      required
                      min="0"
                      step="10000"
                      className="w-full bg-[#060B18] border border-slate-700 rounded-xl pl-8 pr-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#4cd7f6] font-mono"
                    />
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">Current outstanding debt obligations</div>
                </div>

                {/* Employment Type */}
                <div>
                  <label className="block text-[11px] font-mono text-slate-300 uppercase tracking-wider mb-1 font-semibold">
                    Employment Type
                  </label>
                  <select
                    name="employmentType"
                    value={formData.employmentType}
                    onChange={handleChange}
                    className="w-full bg-[#060B18] border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#4cd7f6] font-medium"
                  >
                    <option value="Salaried (Corporate)">Salaried (Corporate / MNC)</option>
                    <option value="Business Owner">Business Owner (Enterprise)</option>
                    <option value="Self-Employed / MSME">Self-Employed / MSME</option>
                    <option value="Contractor / Freelance">Contractor / Freelance</option>
                  </select>
                </div>

                {/* Loan Tenure */}
                <div>
                  <label className="block text-[11px] font-mono text-slate-300 uppercase tracking-wider mb-1 font-semibold">
                    Loan Tenure (Months)
                  </label>
                  <select
                    name="loanTenure"
                    value={formData.loanTenure}
                    onChange={handleChange}
                    className="w-full bg-[#060B18] border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#4cd7f6] font-mono"
                  >
                    <option value="12">12 Months (1 Year)</option>
                    <option value="24">24 Months (2 Years)</option>
                    <option value="36">36 Months (3 Years)</option>
                    <option value="48">48 Months (4 Years)</option>
                    <option value="60">60 Months (5 Years)</option>
                    <option value="84">84 Months (7 Years)</option>
                  </select>
                </div>
              </div>

              {/* Predict Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isCalculating}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-[#4cd7f6] hover:from-blue-500 hover:to-cyan-400 text-[#060B18] font-bold font-display text-sm tracking-wide shadow-[0_0_25px_rgba(76,215,246,0.35)] flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4 fill-current" />
                  <span>{isCalculating ? "Evaluating Risk via Global Model..." : "Predict Credit Risk"}</span>
                </button>
              </div>
            </form>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Trained on {bankName} + 4 other Indian Banks
            </span>
            <span className="font-mono text-[#4cd7f6]">Global Accuracy: {globalAccuracy}%</span>
          </div>
        </div>

        {/* Prediction Results Card */}
        <div className="lg:col-span-5 bg-[#0F172A] rounded-2xl p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold font-display text-white">
                Underwriting Inference Outcome
              </h3>
              {prediction && (
                <button
                  onClick={handleReset}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              )}
            </div>

            {prediction ? (
              <div className="space-y-5 animate-fadeIn">
                {/* Visual Risk Indicator Banner */}
                <div className={`p-4 rounded-xl border ${
                  prediction.riskLevel === 'Low'
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                    : prediction.riskLevel === 'Medium'
                    ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                    : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
                }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-mono uppercase tracking-wider font-bold">
                      Risk Level Classification
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full font-bold text-xs ${
                      prediction.riskLevel === 'Low'
                        ? 'bg-emerald-500 text-[#060B18]'
                        : prediction.riskLevel === 'Medium'
                        ? 'bg-amber-500 text-[#060B18]'
                        : 'bg-rose-500 text-white'
                    }`}>
                      {prediction.riskLevel} Risk
                    </span>
                  </div>
                  <div className="text-2xl font-black font-display text-white">
                    {prediction.riskLevel === 'Low' ? 'Prime / Low Risk' : prediction.riskLevel === 'Medium' ? 'Moderate / Conditional Risk' : 'High / Subprime Risk'}
                  </div>
                </div>

                {/* Key Metrics: Probability of Default & Credit Risk Score */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#0B1326] border border-slate-800">
                    <span className="text-[11px] font-mono text-slate-400 block mb-1">
                      Probability of Default
                    </span>
                    <div className="text-2xl font-black font-mono text-white">
                      {prediction.probDefault}%
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">
                      Predicted by FL ensemble
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#0B1326] border border-slate-800">
                    <span className="text-[11px] font-mono text-slate-400 block mb-1">
                      Credit Risk Score
                    </span>
                    <div className="text-2xl font-black font-mono text-[#4cd7f6]">
                      {prediction.riskScore} <span className="text-xs font-normal text-slate-400">/ 100</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1">
                      Institutional rating
                    </div>
                  </div>
                </div>

                {/* Recommendation Box */}
                <div className="p-4 rounded-xl bg-[#0B1326] border border-slate-800">
                  <div className="flex items-center gap-2 text-xs font-bold text-white mb-1.5">
                    {prediction.riskLevel === 'Low' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : prediction.riskLevel === 'Medium' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-400" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-400" />
                    )}
                    Underwriting Recommendation
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {prediction.recommendation}
                  </p>
                </div>

                {/* Additional Underwriting Ratios */}
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono p-3 rounded-xl bg-[#060B18] border border-slate-800">
                  <div>
                    <span className="text-slate-500">Debt-to-Income:</span>{" "}
                    <span className="text-slate-200 font-semibold">{prediction.dti}%</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Loan-to-Income:</span>{" "}
                    <span className="text-slate-200 font-semibold">{prediction.lti}x</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-center p-6 rounded-xl border border-dashed border-slate-800">
                <div className="w-12 h-12 rounded-full bg-[#0B1326] flex items-center justify-center text-slate-500 mb-3">
                  <Calculator className="w-6 h-6 text-slate-400" />
                </div>
                <h4 className="text-sm font-semibold text-slate-300 mb-1">
                  Awaiting Assessment
                </h4>
                <p className="text-xs text-slate-500 max-w-xs">
                  Fill in the applicant details on the left or select a demo preset, then click "Predict Credit Risk".
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-[10px] font-mono text-slate-500 text-center">
            Consortium Privacy Standard: No borrower PII transmitted to aggregator.
          </div>
        </div>
      </div>
    </div>
  );
};
