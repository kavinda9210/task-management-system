import React, { useState } from 'react';
import { SecurityAuditLog, UserProfile } from '../types';
import { ShieldCheck, Clock, Search, Filter, CheckCircle2, XCircle } from 'lucide-react';

interface SecurityAuditsProps {
  logs: SecurityAuditLog[];
  currentUser: UserProfile;
}

export default function SecurityAudits({ logs }: SecurityAuditsProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'allowed' | 'denied'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Sort logs by newest first
  const sortedLogs = [...logs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // Filter logs
  const filteredLogs = sortedLogs.filter(log => {
    const matchesStatus = statusFilter === 'all' || log.status === statusFilter;
    const matchesSearch = 
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.resource.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  // Calculate total pages and handle empty states
  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
  const adjustedCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));
  const paginatedLogs = filteredLogs.slice(
    (adjustedCurrentPage - 1) * itemsPerPage,
    adjustedCurrentPage * itemsPerPage
  );

  return (
    <div id="security-audits-view" className="space-y-6">
      {/* Header section */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          Security Audit Logs
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          A secure, chronological ledger of all access attempts, data transactions, and policy authorizations.
        </p>
      </div>

      {/* Main card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col">
        {/* Filter bar */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search */}
          <div className="relative rounded-xl shadow-xs flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by action, email, resource or details..."
              className="block w-full pl-9 pr-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-xs"
            />
          </div>

          {/* Status filter buttons */}
          <div className="flex items-center gap-1.5 self-end sm:self-auto" id="audit-status-filters">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mr-1.5 flex items-center gap-1">
              <Filter className="h-3 w-3" /> Filter:
            </span>
            {(['all', 'allowed', 'denied'] as const).map((status) => (
              <button
                key={status}
                onClick={() => {
                  setStatusFilter(status);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                  statusFilter === status
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {status.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Audit list */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800" id="audit-logs-container">
          {paginatedLogs.length === 0 ? (
            <div className="p-12 text-center text-slate-400 dark:text-slate-500 text-xs">
              No matching security logs recorded.
            </div>
          ) : (
            paginatedLogs.map((log) => {
              const isAllowed = log.status === 'allowed';
              return (
                <div
                  key={log.id}
                  className={`p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors font-mono text-[11px] hover:bg-slate-50/50 dark:hover:bg-slate-850/20 ${
                    isAllowed 
                      ? 'bg-emerald-50/10 dark:bg-emerald-950/5 border-l-2 border-emerald-500' 
                      : 'bg-red-50/10 dark:bg-red-950/5 border-l-2 border-red-500'
                  }`}
                >
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      {isAllowed ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                      )}
                      <span className={`font-bold text-xs ${isAllowed ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
                        {log.action}
                      </span>
                      <span className="text-slate-400 dark:text-slate-500 text-[10px]">({log.resource})</span>
                      <span className="text-slate-300 dark:text-slate-700">|</span>
                      <span className="text-slate-500 dark:text-slate-400 font-semibold">{log.userEmail}</span>
                    </div>
                    <div className="text-slate-600 dark:text-slate-300 font-sans text-xs leading-relaxed">
                      {log.details}
                    </div>
                  </div>

                  <div className="flex md:flex-col items-center md:items-end justify-between md:justify-center gap-2 border-t md:border-0 pt-2 md:pt-0 border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 dark:text-slate-500">
                    <div className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                      <span>{new Date(log.timestamp).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] uppercase font-bold text-slate-400">Status:</span>
                      <span className={`font-extrabold uppercase ${isAllowed ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                        {log.status}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <button
              disabled={adjustedCurrentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:hover:bg-white dark:disabled:hover:bg-slate-900 text-xs font-semibold transition-all cursor-pointer"
            >
              Previous
            </button>
            <span>
              Showing <strong className="text-slate-700 dark:text-slate-300">{(adjustedCurrentPage - 1) * itemsPerPage + 1}-{Math.min(adjustedCurrentPage * itemsPerPage, filteredLogs.length)}</strong> of <strong className="text-slate-700 dark:text-slate-300">{filteredLogs.length}</strong> logs (Page {adjustedCurrentPage} of {totalPages})
            </span>
            <button
              disabled={adjustedCurrentPage === totalPages}
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:hover:bg-white dark:disabled:hover:bg-slate-900 text-xs font-semibold transition-all cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
