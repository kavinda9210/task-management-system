import React, { useState } from 'react';
import { UserProfile, UserRole, UserStatus } from '../types';
import {
  UserPlus, Trash2, Shield, User, Mail, ShieldCheck, AlertCircle,
  Loader2, KeyRound, Eye, EyeOff, Clock, CheckCircle2, XCircle,
  Users, UserCheck,
} from 'lucide-react';

interface UserManagementProps {
  profiles: UserProfile[];
  currentUser: UserProfile;
  onAddUser: (fullName: string, email: string, role: UserRole, password: string) => Promise<UserProfile | null>;
  onDeleteUser: (userId: string) => Promise<void>;
  onApproveUser: (userId: string) => Promise<void>;
  onUpdateUserStatus: (userId: string, status: UserStatus) => Promise<void>;
}

export default function UserManagement({
  profiles,
  currentUser,
  onAddUser,
  onDeleteUser,
  onApproveUser,
  onUpdateUserStatus,
}: UserManagementProps) {
  const [activeSection, setActiveSection] = useState<'pending' | 'active'>('pending');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('member');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const pendingProfiles = profiles.filter((p) => p.status === 'pending');
  const activeProfiles = profiles.filter((p) => p.status !== 'pending');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!fullName.trim() || !email.trim() || !password) {
      setError('Please fill in all fields including password.');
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

    const trimmedEmail = email.trim().toLowerCase();
    if (profiles.some((p) => p.email.toLowerCase() === trimmedEmail)) {
      setError('A user account with this email address already exists.');
      return;
    }

    setIsSubmitting(true);
    try {
      const newUser = await onAddUser(fullName.trim(), trimmedEmail, role, password);
      if (newUser) {
        setSuccess(`User account created and activated for "${newUser.fullName}".`);
        setFullName('');
        setEmail('');
        setPassword('');
        setConfirmPassword('');
        setRole('member');
        setCurrentPage(1);
        setActiveSection('active');
      } else {
        setError('Failed to create the user account.');
      }
    } catch (err: any) {
      const msg = err?.message || String(err);
      if (msg.toLowerCase().includes('duplicate') || msg.toLowerCase().includes('unique')) {
        setError('This email is already registered.');
      } else {
        setError(`Failed to create account: ${msg}`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApprove = async (profile: UserProfile) => {
    setApprovingId(profile.id);
    try {
      await onApproveUser(profile.id);
      setSuccess(`✓ "${profile.fullName}" has been approved and now has full access.`);
      setActiveSection('active');
    } catch (err: any) {
      setError(`Failed to approve user: ${err?.message}`);
    } finally {
      setApprovingId(null);
    }
  };

  const handleReject = async (profile: UserProfile) => {
    if (window.confirm(`Reject and delete "${profile.fullName}"'s registration request?`)) {
      try {
        await onDeleteUser(profile.id);
        setSuccess(`Registration request from "${profile.fullName}" has been rejected.`);
      } catch (err: any) {
        setError(`Failed to reject user: ${err?.message}`);
      }
    }
  };

  const handleDeleteClick = (userToDelete: UserProfile) => {
    if (userToDelete.id === currentUser.id) {
      setError('Security Protection: You cannot delete your own administrator account.');
      return;
    }
    if (window.confirm(`Permanently delete user "${userToDelete.fullName}"? All their tasks will be unassigned.`)) {
      onDeleteUser(userToDelete.id);
      setSuccess(`User "${userToDelete.fullName}" has been permanently removed.`);
    }
  };

  // Paginate active profiles
  const totalPages = Math.ceil(activeProfiles.length / itemsPerPage);
  const adjustedPage = Math.min(currentPage, Math.max(totalPages, 1));
  const paginatedActive = activeProfiles.slice(
    (adjustedPage - 1) * itemsPerPage,
    adjustedPage * itemsPerPage
  );

  const statusBadge = (status: UserStatus) => {
    const map: Record<UserStatus, { label: string; cls: string }> = {
      active: { label: 'Active', cls: 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/40' },
      pending: { label: 'Pending', cls: 'bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border-amber-100 dark:border-amber-900/40' },
      suspended: { label: 'Suspended', cls: 'bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 border-red-100 dark:border-red-900/40' },
    };
    const { label, cls } = map[status] ?? map.active;
    return (
      <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border ${cls}`}>
        {label}
      </span>
    );
  };

  return (
    <div id="user-management-panel" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            User Access Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Approve registration requests, provision new accounts, and manage team access.
          </p>
        </div>
      </div>

      {error && (
        <div id="user-mgmt-error" className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 rounded-xl p-4 flex gap-3 text-red-700 dark:text-red-400 text-xs">
          <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
          <div>{error}</div>
        </div>
      )}

      {success && (
        <div id="user-mgmt-success" className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 rounded-xl p-4 text-emerald-800 dark:text-emerald-400 text-xs font-medium">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Column: Add User Form */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Provision New User
            </h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 -mt-2">
              Admin-provisioned users are immediately active — no approval needed.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4" id="create-user-form">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Full Name</label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                  </div>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Jane Doe"
                    className="block w-full pl-9 pr-3 py-2.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-xs"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Email Address</label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jane@example.com"
                    className="block w-full pl-9 pr-3 py-2.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-xs"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Password</label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <KeyRound className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    className="block w-full pl-9 pr-9 py-2.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-xs"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer">
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Confirm Password</label>
                <div className="relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <KeyRound className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                  </div>
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className={`block w-full pl-9 pr-9 py-2.5 border text-slate-900 dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:border-indigo-500 text-xs bg-white dark:bg-slate-900 ${
                      confirmPassword && confirmPassword !== password
                        ? 'border-red-300 dark:border-red-800 focus:ring-red-500/20'
                        : 'border-slate-200 dark:border-slate-800 focus:ring-indigo-500/20'
                    }`}
                  />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer">
                    {showConfirmPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
                {confirmPassword && confirmPassword !== password && (
                  <p className="text-[10px] mt-1 text-red-500">Passwords do not match</p>
                )}
              </div>

              {/* Role Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Clearance Role</label>
                <div className="grid grid-cols-2 gap-2" id="new-user-role-selector">
                  <button
                    type="button"
                    onClick={() => setRole('member')}
                    className={`py-2 px-3 text-xs font-medium rounded-xl border text-center transition-all cursor-pointer ${
                      role === 'member'
                        ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 font-semibold'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Member (User)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('admin')}
                    className={`py-2 px-3 text-xs font-medium rounded-xl border text-center transition-all cursor-pointer ${
                      role === 'admin'
                        ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 font-semibold'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Admin (Manager)
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-xl shadow-xs text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isSubmitting ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Provisioning…</> : 'Provision User Profile'}
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Pending + Active Users */}
        <div className="lg:col-span-2 space-y-0">

          {/* Section tabs */}
          <div className="flex border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-t-2xl overflow-hidden border border-b-0 border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setActiveSection('pending')}
              className={`flex-1 flex items-center justify-center gap-2 py-3.5 text-xs font-semibold transition-colors cursor-pointer border-b-2 ${
                activeSection === 'pending'
                  ? 'border-amber-500 text-amber-600 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-950/10'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Pending Requests
              {pendingProfiles.length > 0 && (
                <span className="inline-flex items-center justify-center h-4 min-w-[1rem] px-1 rounded-full bg-amber-500 text-white text-[9px] font-bold">
                  {pendingProfiles.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveSection('active')}
              className={`flex-1 flex items-center justify-center gap-2 py-3.5 text-xs font-semibold transition-colors cursor-pointer border-b-2 ${
                activeSection === 'active'
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/10'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Active Users ({activeProfiles.length})
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-b-2xl shadow-xs overflow-hidden">

            {/* ── PENDING REQUESTS ── */}
            {activeSection === 'pending' && (
              <div>
                <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-amber-50/50 dark:bg-amber-950/10">
                  <p className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">
                    {pendingProfiles.length === 0
                      ? 'No pending requests — all caught up!'
                      : `${pendingProfiles.length} user${pendingProfiles.length > 1 ? 's' : ''} waiting for your approval`}
                  </p>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[420px] overflow-y-auto">
                  {pendingProfiles.length === 0 ? (
                    <div className="py-16 text-center space-y-2">
                      <UserCheck className="h-10 w-10 text-slate-300 dark:text-slate-700 mx-auto" />
                      <p className="text-sm text-slate-400 dark:text-slate-500 font-medium">No pending requests</p>
                      <p className="text-xs text-slate-300 dark:text-slate-600">New registrations will appear here</p>
                    </div>
                  ) : (
                    pendingProfiles.map((profile) => {
                      const initials = profile.fullName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
                      const isApproving = approvingId === profile.id;
                      return (
                        <div key={profile.id} className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="h-9 w-9 rounded-full bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50 flex items-center justify-center text-xs font-bold shrink-0">
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{profile.fullName}</p>
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">{profile.email}</p>
                              <p className="text-[9px] text-slate-300 dark:text-slate-600 mt-0.5">
                                Requested {new Date(profile.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {/* Approve */}
                            <button
                              onClick={() => handleApprove(profile)}
                              disabled={isApproving}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-950/40 text-[10px] font-bold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                              title="Approve this user"
                            >
                              {isApproving ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
                              Approve
                            </button>
                            {/* Reject */}
                            <button
                              onClick={() => handleReject(profile)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/40 text-[10px] font-bold transition-colors cursor-pointer"
                              title="Reject this request"
                            >
                              <XCircle className="h-3 w-3" />
                              Reject
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* ── ACTIVE USERS ── */}
            {activeSection === 'active' && (
              <div>
                <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30">
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider">
                    Authorized workspace profiles ({activeProfiles.length})
                  </p>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[420px] overflow-y-auto">
                  {paginatedActive.map((profile) => {
                    const isSelf = profile.id === currentUser.id;
                    const initials = profile.fullName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
                    return (
                      <div key={profile.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                            profile.role === 'admin'
                              ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50'
                              : 'bg-indigo-100 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/50'
                          }`}>
                            {initials}
                          </div>
                          <div className="min-w-0 leading-tight">
                            <div className="flex items-center gap-2">
                              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{profile.fullName}</p>
                              {isSelf && (
                                <span className="text-[9px] font-semibold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-1.5 rounded-md">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">{profile.email}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border ${
                            profile.role === 'admin'
                              ? 'bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border-amber-100 dark:border-amber-900/40'
                              : 'bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400 border-blue-100 dark:border-blue-900/40'
                          }`}>
                            {profile.role}
                          </span>
                          {statusBadge(profile.status)}
                          <button
                            onClick={() => handleDeleteClick(profile)}
                            disabled={isSelf}
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                              isSelf
                                ? 'text-slate-200 dark:text-slate-800 border-slate-100 dark:border-slate-900 cursor-not-allowed'
                                : 'text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-800 hover:border-red-100 dark:hover:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/20 hover:text-red-600 dark:hover:text-red-400'
                            }`}
                            title={isSelf ? 'You cannot delete yourself' : `Delete ${profile.fullName}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <button
                      disabled={adjustedPage === 1}
                      onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                      className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 text-[11px] font-semibold transition-all cursor-pointer"
                    >
                      Previous
                    </button>
                    <span>Page <strong className="text-slate-700 dark:text-slate-300">{adjustedPage}</strong> of <strong className="text-slate-700 dark:text-slate-300">{totalPages}</strong></span>
                    <button
                      disabled={adjustedPage === totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                      className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 text-[11px] font-semibold transition-all cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
