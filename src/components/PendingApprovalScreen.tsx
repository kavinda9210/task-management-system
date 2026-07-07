import React, { useEffect } from 'react';
import { UserProfile } from '../types';
import { KeyRound, Clock, ShieldCheck, LogOut, CheckCircle2, Sun, Moon, RefreshCw } from 'lucide-react';

interface PendingApprovalScreenProps {
  currentUser: UserProfile;
  onLogout: () => void;
  onCheckStatus: () => Promise<void>;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}

export default function PendingApprovalScreen({
  currentUser,
  onLogout,
  onCheckStatus,
  darkMode,
  setDarkMode,
}: PendingApprovalScreenProps) {
  const [isChecking, setIsChecking] = React.useState(false);
  const [lastChecked, setLastChecked] = React.useState<Date>(new Date());

  // Auto-poll every 30 seconds
  useEffect(() => {
    const interval = setInterval(async () => {
      await onCheckStatus();
      setLastChecked(new Date());
    }, 30000);
    return () => clearInterval(interval);
  }, [onCheckStatus]);

  const handleCheck = async () => {
    setIsChecking(true);
    try {
      await onCheckStatus();
      setLastChecked(new Date());
    } finally {
      setIsChecking(false);
    }
  };

  const initials = currentUser.fullName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const timeAgo = () => {
    const diff = Math.floor((Date.now() - lastChecked.getTime()) / 1000);
    if (diff < 10) return 'just now';
    if (diff < 60) return `${diff}s ago`;
    return `${Math.floor(diff / 60)}m ago`;
  };

  return (
    <div
      className={`min-h-screen flex flex-col ${
        darkMode ? 'bg-slate-950 text-slate-100' : 'bg-[#F9FAFB] text-slate-900'
      } transition-colors duration-200`}
    >
      {/* Top bar */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-xs">
            <KeyRound className="h-4 w-4 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">TaskBoard</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-all cursor-pointer"
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
          </button>
          <button
            id="btn-pending-logout"
            onClick={onLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/20 hover:text-red-600 dark:hover:text-red-400 text-slate-600 dark:text-slate-300 transition-all text-xs font-semibold cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-lg w-full text-center space-y-8">

          {/* Animated clock icon */}
          <div className="flex justify-center">
            <div className="relative">
              {/* Outer pulse ring */}
              <div className="absolute inset-0 rounded-full bg-amber-400/20 animate-ping" style={{ animationDuration: '2s' }} />
              <div className="absolute inset-2 rounded-full bg-amber-400/10 animate-ping" style={{ animationDuration: '2s', animationDelay: '0.3s' }} />
              {/* Icon */}
              <div className="relative h-24 w-24 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-xl shadow-amber-200 dark:shadow-amber-900/30">
                <Clock className="h-12 w-12 text-white" strokeWidth={1.5} />
              </div>
            </div>
          </div>

          {/* User avatar + name */}
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-3">
              <div className="h-10 w-10 rounded-full bg-indigo-100 dark:bg-indigo-950/60 border-2 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 flex items-center justify-center text-sm font-bold">
                {initials}
              </div>
              <div className="text-left">
                <p className="text-base font-bold text-slate-900 dark:text-white">{currentUser.fullName}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{currentUser.email}</p>
              </div>
            </div>
          </div>

          {/* Message card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-sm space-y-4">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Awaiting Approval
              </h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Your account has been created and is currently under review. An administrator
                will approve your access shortly. You'll have full access to TaskBoard once approved.
              </p>
            </div>

            {/* Status steps */}
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center gap-3 text-sm">
                <div className="h-6 w-6 rounded-full bg-emerald-100 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <span className="text-slate-700 dark:text-slate-300 font-medium">Account created successfully</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="h-6 w-6 rounded-full bg-amber-100 dark:bg-amber-950/40 border-2 border-amber-300 dark:border-amber-700 flex items-center justify-center shrink-0 animate-pulse">
                  <div className="h-2 w-2 rounded-full bg-amber-500" />
                </div>
                <span className="text-slate-700 dark:text-slate-300 font-medium">Waiting for admin approval</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="h-6 w-6 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                  <ShieldCheck className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                </div>
                <span className="text-slate-400 dark:text-slate-500">Full access to TaskBoard</span>
              </div>
            </div>

            {/* Check status button */}
            <div className="pt-2 space-y-2">
              <button
                id="btn-check-approval"
                onClick={handleCheck}
                disabled={isChecking}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-70 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <RefreshCw className={`h-4 w-4 ${isChecking ? 'animate-spin' : ''}`} />
                {isChecking ? 'Checking…' : 'Check Approval Status'}
              </button>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 text-center">
                Auto-checks every 30 seconds · Last checked {timeAgo()}
              </p>
            </div>
          </div>

          {/* Info footer */}
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Contact your system administrator if your request is taking too long.
          </p>
        </div>
      </div>
    </div>
  );
}
