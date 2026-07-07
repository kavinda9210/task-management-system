import React, { useState } from 'react';
import { UserProfile, UserRole } from '../types';
import {
  KeyRound, Mail, User, ShieldAlert, LogIn, UserPlus, Info,
  Check, Sun, Moon, Loader2, Eye, EyeOff, Clock,
} from 'lucide-react';

interface AuthScreenProps {
  profiles: UserProfile[];
  onLogin: (user: UserProfile, password: string) => Promise<boolean>;
  onRegister: (fullName: string, email: string, role: UserRole, password: string) => Promise<UserProfile | null>;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}

export default function AuthScreen({ profiles, onLogin, onRegister, darkMode, setDarkMode }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isFirstUser = profiles.length === 0;

  // Password strength
  const getPasswordStrength = (p: string) => {
    if (!p) return null;
    if (p.length < 6) return { label: 'Too short', color: 'bg-red-500', width: '25%' };
    if (p.length < 8) return { label: 'Weak', color: 'bg-orange-400', width: '40%' };
    const hasUpper = /[A-Z]/.test(p);
    const hasNumber = /[0-9]/.test(p);
    const hasSpecial = /[^A-Za-z0-9]/.test(p);
    const score = [hasUpper, hasNumber, hasSpecial].filter(Boolean).length;
    if (score === 3) return { label: 'Strong', color: 'bg-emerald-500', width: '100%' };
    if (score === 2) return { label: 'Good', color: 'bg-blue-500', width: '75%' };
    return { label: 'Fair', color: 'bg-yellow-400', width: '55%' };
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    const foundUser = profiles.find((p) => p.email.toLowerCase() === trimmedEmail);

    if (!foundUser) {
      setError('No account found with that email address.');
      return;
    }

    // Block suspended users at the login screen
    if (foundUser.status === 'suspended') {
      setError('Your account has been suspended. Please contact an administrator.');
      return;
    }

    setIsSubmitting(true);
    try {
      const success = await onLogin(foundUser, password);
      if (!success) {
        setError('Incorrect password. Please try again.');
      }
      // On success: pending users → PendingApprovalScreen, active → main app (handled in App.tsx)
    } catch (err: any) {
      setError(`Login error: ${err?.message || 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!fullName.trim() || !email.trim() || !password) {
      setError('Please fill in all fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    // Check duplicate email
    const trimmedEmail = email.trim().toLowerCase();
    if (profiles.some((p) => p.email.toLowerCase() === trimmedEmail)) {
      setError('An account with this email already exists. Please sign in instead.');
      return;
    }

    setIsSubmitting(true);
    try {
      // First user becomes admin+active; others become member+pending (handled in App.tsx)
      const role: UserRole = isFirstUser ? 'admin' : 'member';
      const newUser = await onRegister(fullName.trim(), trimmedEmail, role, password);

      if (newUser) {
        if (isFirstUser) {
          // Auto-login — will land on the main app
          setSuccess(`Administrator account created! Logging in as ${newUser.fullName}…`);
          await onLogin(newUser, password);
        } else {
          // Auto-login — will land on PendingApprovalScreen
          setSuccess('Account created! Logging you in…');
          await onLogin(newUser, password);
        }
      } else {
        setError('Registration failed. An unknown error occurred.');
      }
    } catch (err: any) {
      const msg = err?.message || String(err);
      if (msg.toLowerCase().includes('duplicate') || msg.toLowerCase().includes('unique')) {
        setError('This email is already registered. Please sign in instead.');
      } else {
        setError(`Registration failed: ${msg}`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const strength = getPasswordStrength(password);

  return (
    <div
      id="auth-screen-container"
      className="min-h-screen flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[#F9FAFB] dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200 relative"
    >
      {/* Top right theme toggle */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
        <button
          id="btn-auth-theme-toggle"
          type="button"
          onClick={() => setDarkMode(!darkMode)}
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-all cursor-pointer shadow-xs"
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
        </button>
      </div>

      <div className="sm:mx-auto w-full max-w-md">
        <div className="flex justify-center items-center gap-3 mb-2">
          <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-200">
            <KeyRound className="h-5 w-5" />
          </div>
          <span className="text-2xl font-bold font-sans tracking-tight text-slate-950 dark:text-white">TaskBoard</span>
        </div>
        <h2 className="text-center text-3xl font-extrabold font-sans tracking-tight text-slate-900 dark:text-white">
          {isLogin ? 'Sign in to your account' : isFirstUser ? 'Set Up Your Workspace' : 'Create an Account'}
        </h2>
        <p className="mt-2 text-center text-sm text-slate-600 dark:text-slate-400">
          {isLogin
            ? 'Secure, role-based task management'
            : isFirstUser
            ? 'Register the first administrator account'
            : 'Request access — an admin will review and approve'}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto w-full max-w-md relative">
        <div className="bg-white dark:bg-slate-900 py-8 px-4 shadow-sm border border-slate-200 dark:border-slate-800 rounded-2xl sm:px-10">

          {/* Tabs */}
          <div className="flex border-b border-slate-200 dark:border-slate-800 mb-6" id="auth-tabs">
            <button
              id="tab-login"
              className={`flex-1 pb-3 text-center font-medium text-sm border-b-2 transition-colors cursor-pointer ${
                isLogin
                  ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
              }`}
              onClick={() => { setIsLogin(true); setError(''); setSuccess(''); }}
            >
              <LogIn className="inline-block h-4 w-4 mr-2 -mt-0.5" />
              Sign In
            </button>
            <button
              id="tab-register"
              className={`flex-1 pb-3 text-center font-medium text-sm border-b-2 transition-colors cursor-pointer ${
                !isLogin
                  ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
              }`}
              onClick={() => { setIsLogin(false); setError(''); setSuccess(''); }}
            >
              <UserPlus className="inline-block h-4 w-4 mr-2 -mt-0.5" />
              Register
            </button>
          </div>

          {error && (
            <div id="auth-error-alert" className="mb-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 rounded-xl p-4 flex gap-3 text-red-700 dark:text-red-400 text-sm">
              <ShieldAlert className="h-5 w-5 text-red-500 flex-shrink-0" />
              <div>{error}</div>
            </div>
          )}

          {success && (
            <div id="auth-success-alert" className="mb-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 rounded-xl p-4 text-emerald-800 dark:text-emerald-400 text-sm">
              {success}
            </div>
          )}

          {/* ── SIGN IN FORM ── */}
          {isLogin ? (
            <form id="login-form" onSubmit={handleLoginSubmit} className="space-y-5">
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <div className="mt-1 relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-slate-400" />
                  </div>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="block w-full pl-10 pr-3 py-2.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <div className="mt-1 relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <KeyRound className="h-5 w-5 text-slate-400" />
                  </div>
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full pl-10 pr-10 py-2.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                id="btn-submit-login"
                type="submit"
                disabled={isSubmitting}
                className="w-full flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Signing in…</> : 'Sign In'}
              </button>
            </form>

          ) : (
            /* ── REGISTER FORM (open to everyone) ── */
            <div className="space-y-5" id="register-form-wrapper">

              {/* Info banner */}
              {isFirstUser ? (
                <div className="p-4 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/40 rounded-xl flex gap-3 text-indigo-800 dark:text-indigo-400 text-xs leading-relaxed">
                  <Info className="h-5 w-5 text-indigo-600 shrink-0" />
                  <div>
                    <span className="font-bold block mb-1">Database is Empty — Setup First Admin</span>
                    No user accounts exist yet. Register yourself as the system administrator.
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl flex gap-3 text-amber-800 dark:text-amber-400 text-xs leading-relaxed">
                  <Clock className="h-5 w-5 text-amber-600 shrink-0" />
                  <div>
                    <span className="font-bold block mb-1">Request Access</span>
                    Your account will be created instantly, but you'll need admin approval before gaining full access.
                  </div>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-4" id="register-form">
                {/* Full Name */}
                <div>
                  <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <User className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Kavinda Rupasingha"
                      className="block w-full pl-10 pr-3 py-2.5 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-slate-50 dark:bg-slate-950 transition-all"
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Mail className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. you@company.com"
                      className="block w-full pl-10 pr-3 py-2.5 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-slate-50 dark:bg-slate-950 transition-all"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <KeyRound className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      className="block w-full pl-10 pr-10 py-2.5 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-slate-50 dark:bg-slate-950 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {strength && (
                    <div className="mt-2">
                      <div className="h-1 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-1 rounded-full transition-all duration-300 ${strength.color}`}
                          style={{ width: strength.width }}
                        />
                      </div>
                      <p className="text-[10px] mt-1 text-slate-400">{strength.label}</p>
                    </div>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <label htmlFor="reg-confirm-password" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <KeyRound className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      id="reg-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className={`block w-full pl-10 pr-10 py-2.5 border text-slate-900 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:border-indigo-500 text-sm bg-slate-50 dark:bg-slate-950 transition-all ${
                        confirmPassword && confirmPassword !== password
                          ? 'border-red-300 dark:border-red-800 focus:ring-red-500/20'
                          : 'border-slate-200 dark:border-slate-800 focus:ring-indigo-500'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {confirmPassword && confirmPassword !== password && (
                    <p className="text-[10px] mt-1 text-red-500">Passwords do not match</p>
                  )}
                </div>

                {/* Role badge (locked) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                    Assigned Role
                  </label>
                  <div className="p-3 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 flex items-center gap-2">
                    <Check className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      {isFirstUser ? 'Administrator (System Owner)' : 'Member — pending admin approval'}
                    </span>
                  </div>
                </div>

                <button
                  id="btn-submit-register"
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isSubmitting
                    ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating account…</>
                    : isFirstUser
                    ? 'Create & Login as Admin'
                    : 'Submit Registration Request'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
