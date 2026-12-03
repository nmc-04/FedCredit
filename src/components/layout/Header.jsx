import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useFL } from '../../context/FLContext';
import { INITIAL_BANKS } from '../../data/mockBanks';
import { Play, RotateCw, UserCheck, Server } from 'lucide-react';

export const Header = () => {
  const { currentUser, login, isAdmin } = useAuth();
  const { currentRound, maxRounds, isTraining, triggerNextRound } = useFL();
  const location = useLocation();
  const navigate = useNavigate();

  // Page title generator
  const getPageTitle = () => {
    const path = location.pathname;
    if (path.includes('local-training')) return `${currentUser?.bankName || 'Bank Node'} • On-Premises Local Training`;
    if (path.includes('model-update')) return `${currentUser?.bankName || 'Bank Node'} • Model Weight Submission`;
    if (path.includes('bank-dashboard')) return `${currentUser?.bankName || 'Bank Node'} • Local Dashboard`;
    if (path.includes('dashboard')) return 'FL Orchestration Command Center';
    if (path.includes('federated-training')) return 'Federated Training Pipeline';
    if (path.includes('credit-prediction')) return 'Credit Risk Assessment (FL Inference)';
    if (path.includes('analytics')) return 'Model Analytics & Convergence';
    if (path.includes('banks')) return 'Participating Indian Banks';
    if (path.includes('dataset-preparation')) return 'Phase 1 + 2 Data Preparation';
    if (path.includes('logs')) return 'Federated Training Activity Logs';
    return 'Federated Learning for Credit Risk Assessment';
  };

  const handleRoleChange = (e) => {
    const val = e.target.value;
    if (val === 'admin') {
      login('admin');
      navigate('/dashboard');
    } else {
      login('bank', val);
      navigate('/bank-dashboard');
    }
  };

  return (
    <header className="h-16 bg-[#0B1326]/90 backdrop-blur-md border-b border-slate-800 px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <div>
          <h2 className="text-sm font-bold font-display text-white flex items-center gap-2">
            {isAdmin && <Server className="w-4 h-4 text-blue-400" />}
            {getPageTitle()}
          </h2>
          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
            <span>Protocol: FedAvg + Differential Privacy</span>
            <span>•</span>
            <span className="text-[#4cd7f6] font-semibold">Round {currentRound}/{maxRounds}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Instant Role / Institution Switcher for presentation demos */}
        <div className="flex items-center gap-2 bg-[#131B2E] px-3 py-1.5 rounded-xl border border-slate-800">
          <UserCheck className="w-4 h-4 text-[#4cd7f6]" />
          <span className="text-xs font-mono text-slate-400 hidden sm:inline">Role View:</span>
          {isAdmin ? (
            <select
              value="admin"
              onChange={handleRoleChange}
              className="bg-[#060B18] text-xs font-semibold text-white border border-slate-700 rounded-lg px-2.5 py-1 focus:outline-none focus:border-[#4cd7f6] cursor-pointer"
            >
              <option value="admin">Admin</option>
              {INITIAL_BANKS.map(b => <option key={b.id} value={b.id}>{b.name} ({b.code})</option>)}
            </select>
          ) : (
            <span className="rounded-lg bg-[#060B18] px-2.5 py-1 text-xs font-semibold text-white">
              {currentUser?.bankName || 'Assigned bank'}
            </span>
          )}
        </div>

        {/* Global FL Training trigger */}
        <button
          onClick={triggerNextRound}
          disabled={isTraining || currentRound >= maxRounds}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
            isTraining
              ? 'bg-blue-900/60 text-[#4cd7f6] border border-[#4cd7f6]/40 cursor-not-allowed'
              : currentRound >= maxRounds
              ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
              : 'bg-gradient-to-r from-blue-600 to-[#4cd7f6] hover:from-blue-500 hover:to-cyan-400 text-[#060B18] font-display shadow-[0_0_20px_rgba(76,215,246,0.3)] active:scale-95'
          }`}
        >
          {isTraining ? (
            <>
              <RotateCw className="w-3.5 h-3.5 animate-spin" />
              <span>Training Round {currentRound + 1}...</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Trigger Round {currentRound + 1}</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
