import React, { useState, useEffect, useCallback } from 'react';
import { UserProfile, Task, SecurityAuditLog, TaskStatus, UserRole, UserStatus } from './types';
import {
  fetchProfiles,
  createProfile,
  updateProfileName,
  deleteProfile,
  fetchTasks,
  createTask,
  updateTask,
  deleteTask,
  fetchAuditLogs,
  createAuditLog,
  hashPassword,
  approveUser,
  updateUserStatus,
} from './lib/supabaseService';
import AuthScreen from './components/AuthScreen';
import PendingApprovalScreen from './components/PendingApprovalScreen';
import KanbanBoard from './components/KanbanBoard';
import CalendarView from './components/CalendarView';
import PrivateTasksList from './components/PrivateTasksList';
import SecurityAudits from './components/SecurityAudits';
import MyProfile from './components/MyProfile';
import TaskModal from './components/TaskModal';
import UserManagement from './components/UserManagement';
import { motion, AnimatePresence } from 'motion/react';
import {
  Kanban,
  Calendar as CalendarIcon,
  Lock,
  ShieldCheck,
  LogOut,
  User,
  Menu,
  X,
  KeyRound,
  Users,
  Sun,
  Moon,
  Loader2,
  AlertCircle,
} from 'lucide-react';

export default function App() {
  // --- STATE ---
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [logs, setLogs] = useState<SecurityAuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'kanban' | 'calendar' | 'private' | 'audits' | 'profile' | 'users'>('kanban');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('theme') === 'dark';
  });

  // Sync dark mode class
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
  const [modalInitialDate, setModalInitialDate] = useState<string | undefined>(undefined);
  const [modalInitialStatus, setModalInitialStatus] = useState<TaskStatus | undefined>(undefined);

  // Mobile sidebar toggle
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // --- SUPABASE INITIALIZATION ---
  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      setDbError(null);
      try {
        const [fetchedProfiles, fetchedTasks, fetchedLogs] = await Promise.all([
          fetchProfiles(),
          fetchTasks(),
          fetchAuditLogs(),
        ]);
        setProfiles(fetchedProfiles);
        setTasks(fetchedTasks);
        setLogs(fetchedLogs);

        // Restore session from localStorage (just user object — data comes from DB)
        const storedSession = localStorage.getItem('taskboard_current_user');
        if (storedSession) {
          const parsedUser = JSON.parse(storedSession);
          // Validate against fresh DB data (picks up status changes)
          const freshUser = fetchedProfiles.find(p => p.id === parsedUser.id);
          if (freshUser) {
            setCurrentUser(freshUser);
          } else {
            localStorage.removeItem('taskboard_current_user');
          }
        }
      } catch (err: any) {
        console.error('Supabase init error:', err);
        setDbError(err?.message || 'Failed to connect to the database. Please check your Supabase configuration.');
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, []);

  // --- REFRESH HELPERS ---
  const refreshProfiles = useCallback(async () => {
    const data = await fetchProfiles();
    setProfiles(data);
    return data;
  }, []);

  const refreshTasks = useCallback(async () => {
    const data = await fetchTasks();
    setTasks(data);
    return data;
  }, []);

  const refreshLogs = useCallback(async () => {
    const data = await fetchAuditLogs();
    setLogs(data);
    return data;
  }, []);

  // --- LOGGING HELPER ---
  const addSecurityLog = useCallback(
    async (
      action: string,
      resource: string,
      status: 'allowed' | 'denied',
      details: string,
      actingUser?: UserProfile
    ) => {
      const user = actingUser ?? currentUser;
      await createAuditLog({
        timestamp: new Date().toISOString(),
        userId: user?.id || 'unauthenticated',
        userEmail: user?.email || 'unauthenticated',
        action,
        resource,
        status,
        details,
      });
      // Refresh logs in background
      refreshLogs();
    },
    [currentUser, refreshLogs]
  );

  // --- USER AUTHENTICATION ACTIONS ---
  /**
   * Verifies password hash and logs the user in.
   * Returns false if password is wrong; throws on DB error.
   * Pending/suspended users are allowed to log in — UI handles the display.
   */
  const handleLogin = useCallback(
    async (user: UserProfile, password: string): Promise<boolean> => {
      const attemptedHash = await hashPassword(password);
      if (attemptedHash !== user.passwordHash) {
        await addSecurityLog(
          'USER_LOGIN',
          'auth',
          'denied',
          `Failed login attempt for ${user.email} — incorrect password`,
          user
        );
        return false;
      }
      setCurrentUser(user);
      localStorage.setItem('taskboard_current_user', JSON.stringify(user));
      await addSecurityLog(
        'USER_LOGIN',
        'auth',
        'allowed',
        `Logged in successfully with role: ${user.role}, status: ${user.status}`,
        user
      );
      return true;
    },
    [addSecurityLog]
  );

  const handleLogout = useCallback(async () => {
    if (currentUser) {
      await addSecurityLog('USER_LOGOUT', 'auth', 'allowed', 'User logged out and destroyed local session token');
    }
    setCurrentUser(null);
    localStorage.removeItem('taskboard_current_user');
  }, [currentUser, addSecurityLog]);

  /**
   * Registers a new user.
   * - First user ever: admin + active (bootstrap)
   * - Admin-provisioned (currentUser is admin): active with chosen role
   * - Self-registration: member + pending
   */
  const handleRegister = useCallback(
    async (fullName: string, email: string, role: UserRole, password: string): Promise<UserProfile | null> => {
      const newId = globalThis.crypto?.randomUUID
        ? globalThis.crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0;
            return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
          });

      const passwordHash = await hashPassword(password);

      // Determine status
      const isFirstUser = profiles.length === 0;
      const isAdminProvisioned = !isFirstUser && currentUser?.role === 'admin';

      let finalStatus: UserStatus;
      let finalRole: UserRole;

      if (isFirstUser) {
        finalStatus = 'active';
        finalRole = 'admin';
      } else if (isAdminProvisioned) {
        finalStatus = 'active';
        finalRole = role;
      } else {
        // Self-registration
        finalStatus = 'pending';
        finalRole = 'member';
      }

      const newUser = await createProfile(
        newId,
        email.toLowerCase().trim(),
        fullName.trim(),
        finalRole,
        passwordHash,
        finalStatus
      );
      await refreshProfiles();

      const loggedBy = currentUser ? `by Admin ${currentUser.email}` : 'via self-registration';
      await addSecurityLog(
        'USER_REGISTER',
        'profiles',
        'allowed',
        `New user registered ${loggedBy}. Name: ${fullName}, Role: ${finalRole}, Status: ${finalStatus}`,
        newUser
      );
      return newUser;
    },
    [currentUser, profiles.length, addSecurityLog, refreshProfiles]
  );

  /**
   * Approve a pending user — sets status to active.
   */
  const handleApproveUser = useCallback(
    async (userId: string) => {
      if (!currentUser || currentUser.role !== 'admin') return;

      const target = profiles.find(p => p.id === userId);
      if (!target) return;

      try {
        await approveUser(userId);
        const updated = await refreshProfiles();
        // If the approved user is also the current session, update it
        if (currentUser.id === userId) {
          const fresh = updated.find(p => p.id === userId);
          if (fresh) {
            setCurrentUser(fresh);
            localStorage.setItem('taskboard_current_user', JSON.stringify(fresh));
          }
        }
        await addSecurityLog(
          'USER_APPROVE',
          'profiles',
          'allowed',
          `Admin approved user "${target.fullName}" (${target.email}) — access granted`
        );
      } catch (err: any) {
        console.error('Approve user error:', err);
      }
    },
    [currentUser, profiles, addSecurityLog, refreshProfiles]
  );

  /**
   * Update a user's status (suspend / re-activate).
   */
  const handleUpdateUserStatus = useCallback(
    async (userId: string, status: UserStatus) => {
      if (!currentUser || currentUser.role !== 'admin') return;

      const target = profiles.find(p => p.id === userId);
      if (!target) return;

      try {
        await updateUserStatus(userId, status);
        await refreshProfiles();
        await addSecurityLog(
          'USER_STATUS_UPDATE',
          'profiles',
          'allowed',
          `Admin changed status of "${target.fullName}" to "${status}"`
        );
      } catch (err: any) {
        console.error('Update user status error:', err);
      }
    },
    [currentUser, profiles, addSecurityLog, refreshProfiles]
  );

  const handleDeleteUser = useCallback(
    async (userId: string) => {
      if (!currentUser || currentUser.role !== 'admin') {
        await addSecurityLog(
          'USER_DELETE',
          'profiles',
          'denied',
          `Attempted unauthorized user deletion by ${currentUser?.email}`
        );
        return;
      }

      const userToDelete = profiles.find(p => p.id === userId);
      if (!userToDelete) return;

      try {
        await deleteProfile(userId);
        await refreshProfiles();
        await refreshTasks();
        await addSecurityLog(
          'USER_DELETE',
          'profiles',
          'allowed',
          `Admin permanently removed user "${userToDelete.fullName}" (${userToDelete.email}) and unassigned their active tasks.`
        );
      } catch (err: any) {
        console.error('Delete user error:', err);
      }
    },
    [currentUser, profiles, addSecurityLog, refreshProfiles, refreshTasks]
  );

  /**
   * Called from PendingApprovalScreen — re-fetches profiles and updates currentUser.
   * If admin has approved the user, they will get active status and see the main app.
   */
  const handleCheckApprovalStatus = useCallback(async () => {
    if (!currentUser) return;
    try {
      const fresh = await refreshProfiles();
      const updatedSelf = fresh.find(p => p.id === currentUser.id);
      if (updatedSelf) {
        setCurrentUser(updatedSelf);
        localStorage.setItem('taskboard_current_user', JSON.stringify(updatedSelf));
      }
    } catch (err) {
      console.error('Check approval status error:', err);
    }
  }, [currentUser, refreshProfiles]);

  // --- PERMISSION CHECKS (ROLE-BASED & OWNER-BASED) ---
  const checkUpdatePermission = (task: Task, user: UserProfile): boolean => {
    if (user.role === 'admin' && !task.isPrivate) return true;
    if (task.createdBy === user.id) return true;
    if (task.assignedTo === user.id) return true;
    return false;
  };

  const checkDeletePermission = (task: Task, user: UserProfile): boolean => {
    if (user.role === 'admin' && !task.isPrivate) return true;
    if (task.createdBy === user.id) return true;
    return false;
  };

  // --- TASK OPERATIONS ---

  const handleMoveTask = useCallback(
    async (taskId: string, newStatus: TaskStatus) => {
      if (!currentUser) return;

      const taskToMove = tasks.find(t => t.id === taskId);
      if (!taskToMove) return;

      if (checkUpdatePermission(taskToMove, currentUser)) {
        setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, status: newStatus } : t)));
        try {
          await updateTask(taskId, { status: newStatus });
          await addSecurityLog(
            'TASK_UPDATE',
            'tasks',
            'allowed',
            `Moved task '${taskToMove.title}' status from '${taskToMove.status}' to '${newStatus}'`
          );
        } catch (err) {
          setTasks(prev => prev.map(t => (t.id === taskId ? taskToMove : t)));
        }
      } else {
        await addSecurityLog(
          'TASK_UPDATE',
          'tasks',
          'denied',
          `Blocked attempt by ${currentUser.email} to move task '${taskToMove.title}' - Insufficient security clearance`
        );
      }
    },
    [currentUser, tasks, addSecurityLog]
  );

  const handleToggleComplete = useCallback(
    async (taskId: string, currentStatus: string) => {
      if (!currentUser) return;

      const task = tasks.find(t => t.id === taskId);
      if (!task) return;

      if (checkUpdatePermission(task, currentUser)) {
        const newStatus: TaskStatus = currentStatus === 'done' ? 'todo' : 'done';
        setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, status: newStatus } : t)));
        try {
          await updateTask(taskId, { status: newStatus });
          await addSecurityLog(
            'TASK_UPDATE',
            'tasks',
            'allowed',
            `Toggled completion of private task '${task.title}' to '${newStatus}'`
          );
        } catch (err) {
          setTasks(prev => prev.map(t => (t.id === taskId ? task : t)));
        }
      } else {
        await addSecurityLog(
          'TASK_UPDATE',
          'tasks',
          'denied',
          `Blocked toggle of completion on '${task.title}' - Permission Denied`
        );
      }
    },
    [currentUser, tasks, addSecurityLog]
  );

  const openAddTaskModal = (status?: TaskStatus, date?: string, _makePrivate: boolean = false) => {
    setTaskToEdit(null);
    setModalInitialStatus(status);
    setModalInitialDate(date);
    setIsModalOpen(true);
  };

  const handleSaveTask = useCallback(
    async (taskData: Omit<Task, 'id' | 'createdAt'> & { id?: string }) => {
      if (!currentUser) return;

      if (taskData.id) {
        const existingTask = tasks.find(t => t.id === taskData.id);
        if (!existingTask) return;

        if (checkUpdatePermission(existingTask, currentUser)) {
          const optimistic = { ...existingTask, ...taskData, id: existingTask.id };
          setTasks(prev => prev.map(t => (t.id === taskData.id ? optimistic : t)));
          try {
            await updateTask(taskData.id!, {
              title: taskData.title,
              description: taskData.description,
              status: taskData.status,
              priority: taskData.priority,
              dueDate: taskData.dueDate,
              isPrivate: taskData.isPrivate,
              assignedTo: taskData.assignedTo,
            });
            await addSecurityLog(
              'TASK_UPDATE',
              'tasks',
              'allowed',
              `Updated properties on task '${taskData.title}' (Private: ${taskData.isPrivate})`
            );
          } catch (err) {
            setTasks(prev => prev.map(t => (t.id === taskData.id ? existingTask : t)));
          }
        } else {
          await addSecurityLog(
            'TASK_UPDATE',
            'tasks',
            'denied',
            `Blocked update attempt on '${taskData.title}' by ${currentUser.email} - Permission Denied`
          );
        }
      } else {
        try {
          const newTask = await createTask({
            title: taskData.title,
            description: taskData.description,
            status: taskData.status,
            priority: taskData.priority,
            dueDate: taskData.dueDate,
            isPrivate: taskData.isPrivate,
            createdBy: currentUser.id,
            assignedTo: taskData.assignedTo,
          });
          setTasks(prev => [...prev, newTask]);
          await addSecurityLog(
            'TASK_CREATE',
            'tasks',
            'allowed',
            `Successfully created task '${taskData.title}' (Private: ${taskData.isPrivate}, Assigned: ${taskData.assignedTo ? 'Yes' : 'Unassigned'})`
          );
        } catch (err: any) {
          console.error('Create task error:', err);
        }
      }
    },
    [currentUser, tasks, addSecurityLog]
  );

  const handleDeleteTask = useCallback(
    async (taskId: string) => {
      if (!currentUser) return;

      const taskToDelete = tasks.find(t => t.id === taskId);
      if (!taskToDelete) return;

      if (checkDeletePermission(taskToDelete, currentUser)) {
        setTasks(prev => prev.filter(t => t.id !== taskId));
        try {
          await deleteTask(taskId);
          await addSecurityLog('TASK_DELETE', 'tasks', 'allowed', `Deleted task '${taskToDelete.title}'`);
        } catch (err) {
          setTasks(prev => [...prev, taskToDelete]);
        }
      } else {
        await addSecurityLog(
          'TASK_DELETE',
          'tasks',
          'denied',
          `Blocked delete attempt on '${taskToDelete.title}' by ${currentUser.email} - Permission Denied`
        );
        alert('Security Denied: You must be an administrator or the creator of this task to delete it.');
      }
    },
    [currentUser, tasks, addSecurityLog]
  );

  const handleUpdateName = useCallback(
    async (newName: string) => {
      if (!currentUser) return;
      try {
        await updateProfileName(currentUser.id, newName);
        const updatedUser = { ...currentUser, fullName: newName };
        setCurrentUser(updatedUser);
        localStorage.setItem('taskboard_current_user', JSON.stringify(updatedUser));
        await refreshProfiles();
        await addSecurityLog('USER_UPDATE', 'profiles', 'allowed', `User updated profile name to "${newName}"`);
      } catch (err: any) {
        console.error('Update name error:', err);
      }
    },
    [currentUser, addSecurityLog, refreshProfiles]
  );

  // --- LOADING STATE ---
  if (isLoading) {
    return (
      <div className={`min-h-screen flex items-center justify-center flex-col gap-4 ${darkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
        <div className="h-12 w-12 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-200 animate-pulse">
          <KeyRound className="h-6 w-6" />
        </div>
        <div className="flex items-center gap-2 text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-sm font-medium">Connecting to database…</span>
        </div>
      </div>
    );
  }

  // --- DB ERROR STATE ---
  if (dbError) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-8 ${darkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/40 rounded-2xl p-8 shadow-xl text-center space-y-4">
          <div className="h-12 w-12 rounded-xl bg-red-100 dark:bg-red-950/30 flex items-center justify-center mx-auto">
            <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Database Connection Failed</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{dbError}</p>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Ensure <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded">VITE_SUPABASE_ANON_KEY</code> are set in your{' '}
            <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded">.env</code> file.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  // --- AUTH SHIELD RENDER ---
  if (!currentUser) {
    return (
      <AuthScreen
        profiles={profiles}
        onLogin={handleLogin}
        onRegister={handleRegister}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
      />
    );
  }

  // --- PENDING APPROVAL SCREEN ---
  if (currentUser.status === 'pending') {
    return (
      <PendingApprovalScreen
        currentUser={currentUser}
        onLogout={handleLogout}
        onCheckStatus={handleCheckApprovalStatus}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
      />
    );
  }

  // --- NAVIGATION CONFIG ---
  const navItems = [
    { id: 'kanban', label: 'Kanban Board', icon: Kanban },
    { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
    { id: 'private', label: 'Private Tasks', icon: Lock },
    { id: 'audits', label: 'Security Audits', icon: ShieldCheck },
    ...(currentUser.role === 'admin' ? [{ id: 'users', label: 'Manage Users', icon: Users }] : []),
    { id: 'profile', label: 'My Profile', icon: User },
  ];

  return (
    <div id="app-root-layout" className={`min-h-screen flex flex-col font-sans transition-colors duration-200 ${
      darkMode ? 'bg-slate-950 text-slate-100 dark' : 'bg-[#F9FAFB] text-slate-900'
    }`}>
      {/* Top navbar */}
      <header id="app-header" className="sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between transition-colors">
        <div className="flex items-center gap-3">
          <button
            id="btn-mobile-menu-toggle"
            onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 md:hidden transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-xs shadow-indigo-100">
              <KeyRound className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white font-sans">TaskBoard</span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            id="btn-theme-toggle"
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-all cursor-pointer"
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
          </button>

          <div className="hidden sm:flex items-center gap-2 border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 rounded-xl py-1 px-3">
            <div className="h-5 w-5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center text-[10px] font-bold">
              {currentUser.fullName.split(' ').map(n => n[0]).join('')}
            </div>
            <div className="text-left leading-tight">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[100px]">{currentUser.fullName}</p>
              <p className="text-[9px] text-slate-500 dark:text-slate-400 capitalize">{currentUser.role} Account</p>
            </div>
          </div>

          <button
            id="btn-logout"
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/20 hover:text-red-600 dark:hover:text-red-400 text-slate-600 dark:text-slate-300 transition-all text-xs font-semibold cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 flex" id="main-content-layout">
        {/* Sidebar - Desktop */}
        <aside id="desktop-sidebar" className="hidden md:flex flex-col w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 shrink-0 transition-colors">
          <nav className="space-y-1 flex-1">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-desktop-${item.id}`}
                  onClick={() => {
                    setActiveTab(item.id as any);
                    addSecurityLog('VIEW_NAVIGATE', 'navigation', 'allowed', `Navigated to ${item.label} view`);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                    isActive
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Mobile slide-over Drawer */}
        <AnimatePresence>
          {isMobileSidebarOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMobileSidebarOpen(false)}
                className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-xs md:hidden"
              />
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col md:hidden shadow-xl"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded bg-indigo-600 flex items-center justify-center text-white font-bold text-xs shadow-xs">
                      <KeyRound className="h-3.5 w-3.5" />
                    </div>
                    <span className="text-md font-bold text-slate-900 dark:text-white">TaskBoard Menu</span>
                  </div>
                  <button
                    id="btn-close-mobile-menu"
                    onClick={() => setIsMobileSidebarOpen(false)}
                    className="p-1 rounded-md text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <nav className="space-y-1.5 flex-1">
                  {navItems.map(item => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        id={`nav-mobile-${item.id}`}
                        onClick={() => {
                          setActiveTab(item.id as any);
                          setIsMobileSidebarOpen(false);
                          addSecurityLog('VIEW_NAVIGATE', 'navigation', 'allowed', `Navigated to ${item.label} view (mobile)`);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                          isActive
                            ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 font-semibold'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main Panel Content */}
        <main id="main-panel-content" className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          {activeTab === 'kanban' && (
            <KanbanBoard
              tasks={tasks}
              profiles={profiles}
              currentUser={currentUser}
              onMoveTask={handleMoveTask}
              onEditTask={task => {
                setTaskToEdit(task);
                setIsModalOpen(true);
              }}
              onDeleteTask={handleDeleteTask}
              onAddTaskClick={status => openAddTaskModal(status, undefined, false)}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              tasks={tasks}
              currentUser={currentUser}
              profiles={profiles}
              onAddTaskOnDate={date => openAddTaskModal('todo', date, false)}
              onEditTask={task => {
                const canEdit = checkUpdatePermission(task, currentUser);
                if (canEdit) {
                  setTaskToEdit(task);
                  setIsModalOpen(true);
                } else {
                  addSecurityLog(
                    'TASK_UPDATE',
                    'tasks',
                    'denied',
                    `Blocked view/edit attempt on task '${task.title}' by ${currentUser.email} - Permission Denied`
                  );
                  alert('Security Denied: You do not have permissions to modify this task.');
                }
              }}
            />
          )}

          {activeTab === 'private' && (
            <PrivateTasksList
              tasks={tasks}
              currentUser={currentUser}
              onEditTask={task => {
                setTaskToEdit(task);
                setIsModalOpen(true);
              }}
              onDeleteTask={handleDeleteTask}
              onAddTaskClick={() => openAddTaskModal('todo', undefined, true)}
              onToggleComplete={handleToggleComplete}
            />
          )}

          {activeTab === 'audits' && (
            <SecurityAudits
              logs={logs}
              currentUser={currentUser}
            />
          )}

          {activeTab === 'users' && currentUser.role === 'admin' && (
            <UserManagement
              profiles={profiles}
              currentUser={currentUser}
              onAddUser={handleRegister}
              onDeleteUser={handleDeleteUser}
              onApproveUser={handleApproveUser}
              onUpdateUserStatus={handleUpdateUserStatus}
            />
          )}

          {activeTab === 'profile' && (
            <MyProfile
              currentUser={currentUser}
              profiles={profiles}
              logs={logs}
              onUpdateName={handleUpdateName}
            />
          )}
        </main>
      </div>

      {/* Reusable Task Save Modal */}
      <TaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        currentUser={currentUser}
        profiles={profiles}
        onSaveTask={handleSaveTask}
        taskToEdit={taskToEdit}
        initialDate={modalInitialDate}
        initialStatus={modalInitialStatus}
      />
    </div>
  );
}
