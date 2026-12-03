import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useFL } from '../context/FLContext';
import { 
  ScrollText, 
  Search, 
  CheckCircle2, 
  Info, 
  Lock, 
  Layers, 
  Cpu, 
  Workflow,
  Clock,
  ShieldCheck,
  Building2,
  Server
} from 'lucide-react';

const EVENT_ICONS = {
  'Training Round Started': Clock,
  'Local Model Trained': Cpu,
  'Secure Update Submitted': Lock,
  'Aggregation Completed': Layers,
  'Global Model Updated': CheckCircle2
};

export const LogsView = () => {
  const { currentUser, isAdmin } = useAuth();
  const { logs, currentRound } = useFL();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const currentBankName = currentUser?.bankName;

  const categories = [
    'ALL',
    'Training Round Started',
    'Local Model Trained',
    'Secure Update Submitted',
    'Aggregation Completed',
    'Global Model Updated'
  ];

  // Role-based log filtering: Client bank sees their own events and aggregation milestones
  const roleFilteredLogs = logs.filter(log => {
    if (isAdmin) return true;
    // For bank: show aggregation server milestones, or logs mentioning their bank
    return (
      log.bank === 'Aggregation Server' ||
      log.bank === 'All Selected Banks' ||
      log.bank === 'All Participating Banks' ||
      (currentBankName && log.bank.toLowerCase().includes(currentBankName.toLowerCase())) ||
      (currentUser?.bankCode && log.message.toLowerCase().includes(currentUser.bankCode.toLowerCase()))
    );
  });

  const filteredLogs = roleFilteredLogs.filter(log => {
    const matchesSearch = 
      log.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.bank.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.checksum.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = 
      selectedCategory === 'ALL' || log.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 animate-fadeIn pb-8">
      {/* Top Banner */}
      <div className="bg-[#0F172A] rounded-2xl p-6 border border-slate-800 bg-gradient-to-r from-[#0B1326] via-[#0F172A] to-[#0B1326] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-semibold text-[#4cd7f6] uppercase tracking-wider">
              {isAdmin ? "Consortium Activity Log" : `${currentBankName} Node Activity`}
            </span>
            <span className="text-xs font-mono text-slate-600">•</span>
            <span className="text-xs font-mono text-slate-400">Round {currentRound}</span>
          </div>
          <h1 className="text-2xl font-bold font-display text-white mt-1">
            Federated Training Activity Logs
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            {isAdmin
              ? "Demonstration activity view. Backend audit events for submission, encryption, aggregation, and synchronization are not implemented in Phase 3."
              : `Demonstration activity view for ${currentBankName}. Backend cryptographic audit events are not implemented in Phase 3.`
            }
          </p>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-400 bg-[#0B1326] px-3 py-1.5 rounded-xl border border-slate-800">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>DEMONSTRATION ONLY • Not a backend audit</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#0F172A] rounded-2xl p-4 border border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs font-medium">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white font-bold shadow-sm'
                  : 'bg-[#0B1326] text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {cat === 'ALL' ? 'All Events' : cat}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative min-w-[240px]">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search events or hashes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#060B18] border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#4cd7f6] font-mono"
          />
        </div>
      </div>

      {/* Activity Timeline / Table */}
      <div className="bg-[#0F172A] rounded-2xl border border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-[#131B2E]">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
            Activity Timeline ({filteredLogs.length} Events)
          </h3>
          <span className="text-[11px] font-mono text-slate-400">
            Protocol status: not implemented in Phase 3
          </span>
        </div>

        <div className="divide-y divide-slate-800/80">
          {filteredLogs.length > 0 ? (
            filteredLogs.map((log) => {
              const Icon = EVENT_ICONS[log.category] || Info;
              return (
                <div key={log.id} className="p-4 hover:bg-[#131B2E] transition-colors flex items-start gap-3.5">
                  {/* Event Icon */}
                  <div className={`p-2 rounded-xl mt-0.5 flex-shrink-0 ${
                    log.type === 'SUCCESS' 
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : log.type === 'SECURITY'
                      ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                      : 'bg-blue-500/10 text-[#4cd7f6] border border-blue-500/30'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>

                  {/* Log Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-white">
                        {log.category}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#060B18] text-slate-300 border border-slate-800">
                        {log.bank}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-500/10 text-cyan-300 border border-blue-500/20">
                        Round {log.round}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                        SIMULATED
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 ml-auto">
                        {log.timestamp}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      {log.message}
                    </p>

                    <div className="mt-1.5 flex items-center gap-3 text-[10px] font-mono text-slate-500">
                      <span>Checksum: <strong className="text-slate-400">{log.checksum}</strong></span>
                      <span>•</span>
                      <span>Demo entry — not verified by backend</span>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-8 text-center text-slate-500 text-xs font-mono">
              No activity logs match the selected filter.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
