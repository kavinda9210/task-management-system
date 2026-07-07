import React, { useState } from 'react';
import { UserProfile, SecurityAuditLog } from '../types';
import { User, Mail, Shield, ShieldAlert, Calendar, CheckCircle, AlertCircle, Edit2, Check } from 'lucide-react';

interface MyProfileProps {
  currentUser: UserProfile;
  profiles: UserProfile[];
  logs: SecurityAuditLog[];
  onUpdateName: (newName: string) => void;
}

export default function MyProfile({ currentUser, profiles, logs, onUpdateName }: MyProfileProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(currentUser.fullName);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filter logs associated with the current user
  const userLogs = logs.filter(log => log.userEmail === currentUser.email);
  const allowedLogs = userLogs.filter(log => log.status === 'allowed').length;
  const deniedLogs = userLogs.filter(log => log.status === 'denied').length;

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const sortedUserLogs = [...userLogs].reverse();
  const totalPages = Math.ceil(sortedUserLogs.length / itemsPerPage);
  const adjustedCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));
  const paginatedUserLogs = sortedUserLogs.slice(
    (adjustedCurrentPage - 1) * itemsPerPage,
    adjustedCurrentPage * itemsPerPage
  );

  const handleUpdateNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!fullName.trim()) {
      setError('Name cannot be empty.');
      return;
    }

    onUpdateName(fullName.trim());
    setIsEditing(false);
    setSuccess('Profile name updated successfully.');
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!newPassword) {
      setError('Please enter a new password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSuccess('Password updated successfully (simulated secure credentials hash update).');
    setNewPassword('');
    setConfirmPassword('');
  };

  return (
    <div id="profile-panel" className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight flex items-center gap-2 dark:text-white">
          <User className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          My Profile Dashboard
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Review your security clearance, track your session logs, and customize your profile preferences.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl p-4 flex gap-3 text-red-700 dark:text-red-400 text-xs">
          <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
          <div>{error}</div>
        </div>
      )}

      {success && (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 rounded-xl p-4 text-emerald-800 dark:text-emerald-400 text-xs font-medium">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Account Details & Edit Form */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex flex-col items-center text-center pb-5 border-b border-slate-100 dark:border-slate-800">
              <div className="h-16 w-16 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center text-xl font-extrabold mb-3 shadow-inner">
                {currentUser.fullName.split(' ').map(n => n[0]).join('')}
              </div>
              
              {isEditing ? (
                <form onSubmit={handleUpdateNameSubmit} className="w-full space-y-2">
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full text-center px-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:text-white"
                  />
                  <div className="flex gap-2 justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        setFullName(currentUser.fullName);
                        setIsEditing(false);
                      }}
                      className="px-2.5 py-1 text-[10px] font-semibold border border-slate-200 dark:border-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-2.5 py-1 text-[10px] font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                    >
                      Save
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center gap-1.5 justify-center">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-white">{currentUser.fullName}</h3>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                    title="Edit Name"
                  >
                    <Edit2 className="h-3 w-3" />
                  </button>
                </div>
              )}
              
              <p className="text-xs text-slate-400 mt-1">{currentUser.email}</p>
              
              <div className="mt-4 flex gap-2">
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  currentUser.role === 'admin'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200/50'
                    : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-400 border border-indigo-200/50'
                }`}>
                  <Shield className="h-3 w-3" />
                  {currentUser.role} Clear
                </span>
              </div>
            </div>

            <div className="pt-4 space-y-3.5 text-xs">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-slate-400" /> Account Email</span>
                <span className="font-medium text-slate-800 dark:text-white break-all text-right max-w-[150px] truncate">{currentUser.email}</span>
              </div>
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-2"><Calendar className="h-3.5 w-3.5 text-slate-400" /> Provisioned On</span>
                <span className="font-medium text-slate-800 dark:text-white">{currentUser.createdAt || 'July 6, 2026'}</span>
              </div>
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-2"><ShieldAlert className="h-3.5 w-3.5 text-slate-400" /> Sec-Clearance ID</span>
                <span className="font-mono text-[10px] text-slate-800 dark:text-white">{currentUser.id}</span>
              </div>
            </div>
          </div>

          {/* Change Password Form */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
              Update Password
            </h3>
            <form onSubmit={handleUpdatePassword} className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Apply New Credentials
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Security Audits Log history & Stats */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                <CheckCircle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Accesses Allowed</p>
                <p className="text-xl font-bold text-slate-800 dark:text-white mt-0.5">{allowedLogs}</p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center gap-4">
              <div className="h-10 w-10 rounded-xl bg-red-50 dark:bg-red-950/30 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Blocked Violations</p>
                <p className="text-xl font-bold text-slate-800 dark:text-white mt-0.5">{deniedLogs}</p>
              </div>
            </div>
          </div>

          {/* User's Session Logs Stream */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                My Security Activity Stream
              </h4>
              <span className="text-[10px] text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded-full font-bold">
                {userLogs.length} Activities
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[300px] overflow-y-auto scrollbar-thin">
              {paginatedUserLogs.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No registered actions for this account in the current session yet.
                </div>
              ) : (
                paginatedUserLogs.map((log) => (
                  <div key={log.id} className="p-4 flex items-start gap-3 hover:bg-slate-50/30 dark:hover:bg-slate-800/20 transition-colors text-xs">
                    <span className={`p-1 rounded-md shrink-0 mt-0.5 ${
                      log.status === 'allowed'
                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : 'bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400'
                    }`}>
                      {log.status === 'allowed' ? <Check className="h-3 w-3" /> : <ShieldAlert className="h-3 w-3" />}
                    </span>
                    
                    <div className="flex-1 min-w-0 leading-normal">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] tracking-wide">
                          {log.action}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {log.timestamp.split('T')[1]?.substring(0, 5) || '12:00'}
                        </span>
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 text-[11px] font-medium leading-relaxed">
                        {log.details}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <button
                  disabled={adjustedCurrentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  className="px-2.5 py-1 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:hover:bg-white dark:disabled:hover:bg-slate-900 text-[10px] font-semibold transition-all cursor-pointer"
                >
                  Previous
                </button>
                <span>
                  Page <strong className="text-slate-700 dark:text-slate-300">{adjustedCurrentPage}</strong> of <strong className="text-slate-700 dark:text-slate-300">{totalPages}</strong>
                </span>
                <button
                  disabled={adjustedCurrentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  className="px-2.5 py-1 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:hover:bg-white dark:disabled:hover:bg-slate-900 text-[10px] font-semibold transition-all cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
