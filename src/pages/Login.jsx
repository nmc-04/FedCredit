import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { INITIAL_BANKS } from '../data/mockBanks';
import {
  Shield,
  Lock,
  Building2,
  User,
  KeyRound,
  ArrowRight,
  Server,
  ShieldCheck,
  CheckCircle2,
  Cpu,
  Layers,
  Sparkles,
  Zap,
  Globe2
} from 'lucide-react';

export const Login = () => {
  const [selectedRole, setSelectedRole] = useState('bank'); // 'bank' | 'admin'
  const [selectedBankId, setSelectedBankId] = useState('bank-1'); // Default Bank 1
  const [customPassword, setPassword] = useState('••••••••••••');
  const { login } = useAuth();
  const navigate = useNavigate();

  const selectedBank = INITIAL_BANKS.find(b => b.id === selectedBankId) || INITIAL_BANKS[0];

  const handleBankSelect = (bankId) => {
    setSelectedBankId(bankId);
    setSelectedRole('bank');
  };

  const handleEnterBankPortal = (bankId = selectedBankId) => {
    login('bank', bankId);
    navigate('/bank-dashboard');
  };

  const handleEnterAdminPortal = () => {
    login('admin');
    navigate('/dashboard');
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (selectedRole === 'admin') {
      handleEnterAdminPortal();
    } else {
      handleEnterBankPortal(selectedBankId);
    }
  };

  return (
    <div className="min-h-screen bg-[#060B18] flex flex-col justify-center items-center px-4 py-10 relative overflow-hidden text-slate-100 font-sans">
      {/* Background Decorative Ambient Glows */}
      <div className="absolute top-10 left-1/4 w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 w-[600px] h-[600px] bg-[#4cd7f6]/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-emerald-500/5 rounded-full blur-[160px] pointer-events-none" />

      {/* Main Container */}
      <div className="w-full max-w-4xl z-10">
        {/* Header Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-mono mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Privacy-Preserving Federated Learning Network</span>
          </div>

          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-[#4cd7f6] flex items-center justify-center text-[#060B18] shadow-[0_0_35px_rgba(76,215,246,0.4)]">
              <Shield className="w-7 h-7 text-[#060B18] stroke-[2.5]" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-white tracking-tight">
              FedCredit India
            </h1>
          </div>

          <p className="text-sm font-mono text-[#4cd7f6] uppercase tracking-wider font-semibold">
            Federated Learning for Banking Credit Risk Assessment
          </p>
          <p className="text-xs text-slate-400 mt-1 max-w-xl mx-auto">
            Choose your login mode below to enter either as an isolated <strong>Bank Node</strong> (on-premises training) or as the <strong>Consortium Admin</strong> (aggregation server).
          </p>
        </div>

        {/* 2 Primary Mode Selection Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
          {/* Option 1: Bank Client Node */}
          <div
            onClick={() => setSelectedRole('bank')}
            className={`relative rounded-2xl p-6 transition-all duration-200 cursor-pointer border backdrop-blur-xl ${
              selectedRole === 'bank'
                ? 'bg-[#0F1C38]/90 border-[#4cd7f6] shadow-[0_0_35px_rgba(76,215,246,0.25)] ring-1 ring-[#4cd7f6]'
                : 'bg-[#0F172A]/70 border-slate-800 hover:border-slate-700 hover:bg-[#0F172A]'
            }`}
          >
            {selectedRole === 'bank' && (
              <div className="absolute -top-3 right-4 px-2.5 py-0.5 rounded-full bg-[#4cd7f6] text-[#060B18] text-[10px] font-mono font-bold flex items-center gap-1 shadow-md">
                <CheckCircle2 className="w-3 h-3" /> Selected Role
              </div>
            )}

            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#4cd7f6]/20 to-blue-500/20 border border-[#4cd7f6]/40 flex items-center justify-center text-[#4cd7f6]">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold font-display text-white">
                  Enter as Bank / Client Node
                </h2>
                <span className="text-[11px] font-mono text-cyan-400">
                  Isolated On-Premises Workspace
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              Train models locally on private customer records. Only encrypted gradients/weights are shared with the server.
            </p>

            {/* Quick Bank Selector Buttons */}
            <div className="space-y-2 mb-4">
              <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider font-semibold">
                Select Your Bank Institution:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {INITIAL_BANKS.map((b) => {
                  const isCurrent = selectedBankId === b.id && selectedRole === 'bank';
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleBankSelect(b.id);
                      }}
                      className={`px-2.5 py-2 rounded-lg text-left text-xs transition-all border ${
                        isCurrent
                          ? 'bg-[#4cd7f6] text-[#060B18] font-bold border-[#4cd7f6] shadow-[0_0_15px_rgba(76,215,246,0.3)]'
                          : 'bg-[#060B18] text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
                      }`}
                    >
                      <div className="truncate font-semibold">{b.code}</div>
                      <div className={`text-[10px] truncate ${isCurrent ? 'text-[#060B18]/80 font-medium' : 'text-slate-500'}`}>
                        {b.name.replace(' Bank', '')}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleEnterBankPortal(selectedBankId);
              }}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-[#4cd7f6] hover:from-blue-500 hover:to-cyan-400 text-[#060B18] font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-98"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Login as {selectedBank.name} Node</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Option 2: Admin */}
          <div
            onClick={() => setSelectedRole('admin')}
            className={`relative rounded-2xl p-6 transition-all duration-200 cursor-pointer border backdrop-blur-xl flex flex-col justify-between ${
              selectedRole === 'admin'
                ? 'bg-[#131D38]/90 border-blue-500 shadow-[0_0_35px_rgba(37,99,235,0.25)] ring-1 ring-blue-500'
                : 'bg-[#0F172A]/70 border-slate-800 hover:border-slate-700 hover:bg-[#0F172A]'
            }`}
          >
            {selectedRole === 'admin' && (
              <div className="absolute -top-3 right-4 px-2.5 py-0.5 rounded-full bg-blue-500 text-white text-[10px] font-mono font-bold flex items-center gap-1 shadow-md">
                <CheckCircle2 className="w-3 h-3" /> Selected Role
              </div>
            )}

            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
                  <Server className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold font-display text-white">
                    Enter as Admin
                  </h2>
                  <span className="text-[11px] font-mono text-blue-400">
                    Consortium Server & Orchestrator
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed mb-4">
                Oversee consortium-wide federated aggregation (FedAvg), manage participating Indian banks, track round convergence, and broadcast global weights.
              </p>

              <div className="p-3 rounded-xl bg-[#060B18] border border-slate-800 space-y-1.5 mb-5 text-[11px] font-mono text-slate-400">
                <div className="flex items-center gap-2 text-slate-300">
                  <Globe2 className="w-3.5 h-3.5 text-blue-400" />
                  <span>Consortium Scope: 5 Indian Banks</span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <Layers className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Aggregation Engine: FedAvg + Secure DP</span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Zero raw client data collected</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleEnterAdminPortal();
              }}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(37,99,235,0.3)] active:scale-98"
            >
              <Server className="w-3.5 h-3.5" />
              <span>Login as Consortium Admin</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Detailed Form & Credentials (Optional Simulation) */}
        <div className="bg-[#0F172A]/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-800 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold">
                Authentication Details ({selectedRole === 'admin' ? 'Admin Server' : `${selectedBank.name} Node`})
              </span>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              SSO Node Active
            </span>
          </div>

          <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">
                Identity / Node Email
              </label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  readOnly
                  value={
                    selectedRole === 'admin'
                      ? 'fl-governance@consortium.org.in'
                      : `risk-node@${selectedBank.code.toLowerCase()}.bank.in`
                  }
                  className="w-full bg-[#060B18] border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-200 font-mono focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">
                Access Token / Key
              </label>
              <div className="relative">
                <KeyRound className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={customPassword}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#060B18] border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-[#4cd7f6]"
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-[#17233E] hover:bg-slate-700 text-cyan-300 font-semibold text-xs border border-cyan-500/30 hover:border-cyan-400 transition-all flex items-center justify-center gap-2"
              >
                <span>Authorize & Enter</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>

          {/* Privacy Guarantee Note */}
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Institutional Isolation: Bank node records are never transmitted or exposed to peers.</span>
            </div>
            <span className="font-mono text-[10px] text-slate-500">RBI Compliant Architecture</span>
          </div>
        </div>
      </div>
    </div>
  );
};
