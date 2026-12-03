import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Workflow,
  Building2,
  Calculator,
  LineChart,
  ScrollText,
  LogOut,
  Shield,
  Activity,
  Server,
  Cpu,
  Send,
  Globe,
  Database
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFL } from '../../context/FLContext';

export const Sidebar = () => {
  const { currentUser, logout, isAdmin, isBank } = useAuth();
  const { currentRound, isTraining, bankTrainingStates, globalModelVersion } = useFL();
  const navigate = useNavigate();

  const bankId = currentUser?.bankId;
  const bankState = bankId ? (bankTrainingStates?.[bankId] || {}) : {};
  const hasUpdate = bankState.localMetrics && !bankState.updateSubmitted;
  const hasNewGlobal = (bankState.syncedVersion || 2) < globalModelVersion;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Admin nav: full consortium view
  const adminNavItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Federated Training', path: '/federated-training', icon: Workflow, badge: isTraining ? 'Active' : `R${currentRound}` },
    { name: 'Banks', path: '/banks', icon: Building2 },
    { name: 'Dataset Preparation', path: '/dataset-preparation', icon: Database },
    { name: 'Analytics', path: '/analytics', icon: LineChart },
    { name: 'Training Logs', path: '/logs', icon: ScrollText },
  ];

  // Bank nav: step-by-step FL workflow
  const bankNavItems = [
    { name: 'Dashboard', path: '/bank-dashboard', icon: LayoutDashboard, badge: hasNewGlobal ? 'Sync!' : null },
    { name: 'Local Training', path: '/local-training', icon: Cpu, badge: bankState.phase === 'training' ? 'Active' : null },
    { name: 'Model Update', path: '/model-update', icon: Send, badge: hasUpdate ? 'Ready' : bankState.updateSubmitted ? 'Sent' : null },
    { name: 'Credit Risk Assessment', path: '/credit-prediction', icon: Calculator },
    { name: 'Analytics', path: '/analytics', icon: LineChart },
    { name: 'Training Logs', path: '/logs', icon: ScrollText },
  ];

  const navItems = isAdmin ? adminNavItems : bankNavItems;

  return (
    <aside className="w-64 bg-[#0B1326] border-r border-slate-800 flex flex-col justify-between flex-shrink-0 min-h-screen">
      <div>
        {/* Brand / Logo */}
        <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-[#4cd7f6] flex items-center justify-center text-[#060B18] shadow-[0_0_20px_rgba(76,215,246,0.3)]">
            <Shield className="w-5 h-5 text-[#060B18] stroke-[2.5]" />
          </div>
          <div>
            <h1 className="font-display font-extrabold text-base tracking-tight text-white flex items-center gap-1.5">
              FedCredit
              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#4cd7f6]/10 text-[#4cd7f6] border border-[#4cd7f6]/30">
                v2.4
              </span>
            </h1>
            <p className="text-[10px] font-mono text-slate-400 truncate">
              Federated Credit Risk
            </p>
          </div>
        </div>

        {/* User Role & Current Institution Card */}
        <div className="p-3.5 mx-3 my-3.5 rounded-xl bg-[#131B2E] border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
              {isAdmin ? 'System Role' : 'Participating Bank'}
            </span>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
              isAdmin 
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40' 
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
            }`}>
              {isAdmin ? 'Admin' : currentUser?.bankCode || 'Bank Node'}
            </span>
          </div>
          <div className="mt-2 text-xs font-bold text-white truncate">
            {isAdmin ? currentUser?.name : currentUser?.bankName}
          </div>
          <div className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
            {currentUser?.email}
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all duration-200 group ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600/25 to-[#4cd7f6]/15 text-[#4cd7f6] border border-[#4cd7f6]/40 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-[#171F33]'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 transition-colors group-hover:text-[#4cd7f6]" />
                  <span>{item.name}</span>
                </div>
                {item.badge && (
                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${
                    item.badge === 'Active'
                      ? 'bg-amber-400 text-[#060B18] animate-pulse'
                      : item.badge === 'Ready'
                      ? 'bg-[#4cd7f6] text-[#060B18] animate-pulse'
                      : item.badge === 'Sync!'
                      ? 'bg-emerald-400 text-[#060B18] animate-pulse'
                      : item.badge === 'Sent'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer / Status & Logout */}
      <div className="p-4 border-t border-slate-800 space-y-2">
        <div className="px-3 py-2 rounded-xl bg-[#060B18] border border-slate-800 text-[10px] font-mono text-slate-400 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Zero Raw Data Leakage
          </span>
          <span className="text-[#4cd7f6] font-semibold">Secure</span>
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/30 border border-transparent transition-all"
        >
          <LogOut className="w-4 h-4" />
          <span>Exit / Switch Role</span>
        </button>
      </div>
    </aside>
  );
};
