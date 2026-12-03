import React, { useState } from 'react';
import { useFL } from '../context/FLContext';
import { 
  Settings, 
  Sliders, 
  ShieldCheck, 
  Save, 
  RefreshCw, 
  Check, 
  Info,
  Lock,
  Cpu,
  Layers
} from 'lucide-react';

export const SettingsView = () => {
  const { settings, updateSettings } = useFL();
  const [form, setForm] = useState(settings);
  const [saved, setSaved] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (name === 'learningRate' || name === 'dpEpsilon' || name === 'clipNorm' || name === 'clientSelectionRatio' ? Number(value) : value)
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    updateSettings(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6 animate-fadeIn max-w-4xl">
      {/* Top Banner */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800 bg-gradient-to-r from-navy-900 via-navy-850 to-navy-900 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-semibold text-cyan-400 uppercase tracking-wider">
              Consortium Hyperparameters
            </span>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/10 text-cyan-300 border border-blue-500/30">
              Protocol Configuration
            </span>
          </div>
          <h1 className="text-2xl font-bold font-display text-white mt-1">
            Federated Learning & Privacy Settings
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Configure aggregation algorithms, differential privacy budgets, local training epochs, and Byzantine defenses.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Aggregation & Optimization */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            Federated Aggregation Strategy
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1.5">
                Aggregation Algorithm
              </label>
              <select
                name="algorithm"
                value={form.algorithm}
                onChange={handleChange}
                className="w-full bg-navy-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 cursor-pointer font-medium"
              >
                <option value="FedAvg + Multi-Krum">FedAvg + Multi-Krum (Recommended)</option>
                <option value="FedProx">FedProx (Non-IID Regularized)</option>
                <option value="Trimmed-Mean">Trimmed-Mean (Byzantine Resilient)</option>
                <option value="Scaffold">SCAFFOLD (Variance Reduced)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1.5">
                Client Cohort Selection Ratio
              </label>
              <select
                name="clientSelectionRatio"
                value={form.clientSelectionRatio}
                onChange={handleChange}
                className="w-full bg-navy-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono cursor-pointer"
              >
                <option value={0.6}>60% (3 of 5 banks / round)</option>
                <option value={0.8}>80% (4 of 5 banks / round)</option>
                <option value={1.0}>100% (Full Consortium Participation)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Local Training Parameters */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            Local Bank Training Parameters
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1.5">
                Local Training Epochs (E)
              </label>
              <input
                type="number"
                name="localEpochs"
                value={form.localEpochs}
                onChange={handleChange}
                min="1"
                max="10"
                className="w-full bg-navy-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1.5">
                Client Learning Rate (η)
              </label>
              <input
                type="number"
                step="0.001"
                name="learningRate"
                value={form.learningRate}
                onChange={handleChange}
                min="0.001"
                max="0.1"
                className="w-full bg-navy-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>
          </div>
        </div>

        {/* Differential Privacy & Defense */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-cyan-400" />
            Differential Privacy & Byzantine Defense
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1.5">
                Privacy Budget Epsilon (ε)
              </label>
              <input
                type="number"
                step="0.1"
                name="dpEpsilon"
                value={form.dpEpsilon}
                onChange={handleChange}
                min="0.1"
                max="5.0"
                className="w-full bg-navy-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Lower ε provides stronger privacy guarantee (default: 1.2).
              </span>
            </div>

            <div>
              <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-1.5">
                Gradient L2 Clipping Bound (C)
              </label>
              <input
                type="number"
                step="0.1"
                name="clipNorm"
                value={form.clipNorm}
                onChange={handleChange}
                min="0.2"
                max="5.0"
                className="w-full bg-navy-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Bounds maximum client update contribution to neutralize gradient poisoning.
              </span>
            </div>
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                name="byzantineDefense"
                checked={form.byzantineDefense}
                onChange={handleChange}
                className="w-4 h-4 rounded text-cyan-500 focus:ring-cyan-400 bg-navy-900 border-slate-700 cursor-pointer"
              />
              <span className="text-xs font-medium text-white">
                Enable Multi-Krum Byzantine Defense Filter on Aggregation Server
              </span>
            </label>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-navy-950 font-bold font-display text-xs shadow-glow-cyan/50 transition-all active:scale-95"
          >
            {saved ? (
              <>
                <Check className="w-4 h-4 stroke-[3]" />
                Hyperparameters Applied!
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save & Broadcast Hyperparameters
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
