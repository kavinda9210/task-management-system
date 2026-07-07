import React, { useState, useEffect } from 'react';
import { Task, TaskPriority, TaskStatus, UserProfile } from '../types';
import { X, Calendar, User, EyeOff, FileText, Bookmark, Search, Check, ChevronDown } from 'lucide-react';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  profiles: UserProfile[];
  onSaveTask: (taskData: Omit<Task, 'id' | 'createdAt'> & { id?: string }) => void;
  taskToEdit?: Task | null;
  initialDate?: string; // pre-populated due date (e.g. when clicked from Calendar)
  initialStatus?: TaskStatus; // pre-populated status (e.g. when clicked from column)
}

export default function TaskModal({
  isOpen,
  onClose,
  currentUser,
  profiles,
  onSaveTask,
  taskToEdit,
  initialDate,
  initialStatus,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [assignedTo, setAssignedTo] = useState<string>('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [error, setError] = useState('');

  // Search & custom dropdown state for assignees
  const [searchQuery, setSearchQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Pre-fill or reset form
  useEffect(() => {
    if (isOpen) {
      setError('');
      setSearchQuery('');
      setIsDropdownOpen(false);
      if (taskToEdit) {
        setTitle(taskToEdit.title);
        setDescription(taskToEdit.description);
        setStatus(taskToEdit.status);
        setPriority(taskToEdit.priority);
        setDueDate(taskToEdit.dueDate);
        setAssignedTo(taskToEdit.assignedTo || '');
        setIsPrivate(taskToEdit.isPrivate);
      } else {
        setTitle('');
        setDescription('');
        setStatus(initialStatus || 'todo');
        setPriority('medium');
        setDueDate(initialDate || new Date().toISOString().split('T')[0]);
        // Default assignment: admins defaults to unassigned or self, member defaults to self
        setAssignedTo(currentUser.role === 'member' ? currentUser.id : '');
        setIsPrivate(false);
      }
    }
  }, [isOpen, taskToEdit, initialDate, initialStatus, currentUser]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Please provide a task title.');
      return;
    }

    // Role-based validation
    let finalAssignedTo = assignedTo || null;
    if (currentUser.role === 'member') {
      // Members can only assign tasks to themselves
      finalAssignedTo = currentUser.id;
    }

    onSaveTask({
      id: taskToEdit?.id,
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      dueDate,
      isPrivate,
      createdBy: taskToEdit ? taskToEdit.createdBy : currentUser.id,
      assignedTo: finalAssignedTo,
    });

    onClose();
  };

  return (
    <div id="task-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div id="task-modal-card" className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20">
          <h3 className="text-lg font-bold font-sans text-slate-900 dark:text-white">
            {taskToEdit ? 'Edit Task' : 'Create New Task'}
          </h3>
          <button
            id="btn-close-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 p-2.5 border border-red-100 dark:border-red-900/50 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="task-title" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              Task Title
            </label>
            <div className="relative rounded-xl">
              <input
                id="task-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Design user validation routes"
                className="block w-full px-3 py-2.5 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm placeholder-slate-400 dark:placeholder-slate-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="task-desc" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              Description
            </label>
            <textarea
              id="task-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add details, checklists, or context here..."
              rows={3}
              className="block w-full px-3 py-2.5 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm placeholder-slate-400 dark:placeholder-slate-500 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-status" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                Status
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="block w-full px-3 py-2.5 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="review">In Review</option>
                <option value="done">Completed</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-priority" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="block w-full px-3 py-2.5 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-due" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                Due Date
              </label>
              <div className="relative rounded-xl">
                <input
                  id="task-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="block w-full px-3 py-2.5 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            <div>
              <label htmlFor="task-assignee" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                Assignee
              </label>
              {currentUser.role === 'admin' ? (
                <div className="relative" ref={dropdownRef}>
                  <button
                    id="task-assignee-trigger"
                    type="button"
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="flex items-center justify-between w-full px-3 py-2.5 border border-slate-200 dark:border-slate-800 rounded-xl text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-left focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                  >
                    <div className="flex items-center gap-2 truncate">
                      {assignedTo ? (
                        (() => {
                          const matchedProfile = profiles.find(p => p.id === assignedTo);
                          if (matchedProfile) {
                            const initials = matchedProfile.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
                            return (
                              <>
                                <div className="h-5 w-5 rounded-full bg-indigo-500 text-white text-[9px] font-bold flex items-center justify-center shrink-0">
                                  {initials}
                                </div>
                                <span className="truncate">{matchedProfile.fullName} {matchedProfile.id === currentUser.id ? '(You)' : ''}</span>
                              </>
                            );
                          }
                          return (
                            <>
                              <User className="h-4 w-4 text-slate-400 dark:text-slate-500 shrink-0" />
                              <span className="text-slate-500 dark:text-slate-400">Unassigned</span>
                            </>
                          );
                        })()
                      ) : (
                        <>
                          <User className="h-4 w-4 text-slate-400 dark:text-slate-500 shrink-0" />
                          <span className="text-slate-500 dark:text-slate-400">Unassigned</span>
                        </>
                      )}
                    </div>
                    <ChevronDown className={`h-4 w-4 text-slate-400 dark:text-slate-500 transition-transform shrink-0 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isDropdownOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg overflow-hidden flex flex-col max-h-60 animate-in fade-in slide-in-from-top-2 duration-100">
                      {/* Search Input */}
                      <div className="p-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 bg-slate-50 dark:bg-slate-950/40">
                        <Search className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                        <input
                          type="text"
                          placeholder="Search users..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full bg-transparent border-0 focus:outline-none text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
                          autoFocus
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>

                      {/* Dropdown list */}
                      <div className="overflow-y-auto max-h-48 divide-y divide-slate-100 dark:divide-slate-850">
                        {/* Unassigned option */}
                        {(!searchQuery || 'unassigned'.includes(searchQuery.toLowerCase())) && (
                          <button
                            type="button"
                            onClick={() => {
                              setAssignedTo('');
                              setIsDropdownOpen(false);
                              setSearchQuery('');
                            }}
                            className={`w-full px-3 py-2 flex items-center justify-between text-left text-xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${
                              !assignedTo ? 'bg-indigo-50/40 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 font-semibold' : 'text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <User className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                              Unassigned
                            </span>
                            {!assignedTo && <Check className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />}
                          </button>
                        )}

                        {profiles.filter(p => 
                          p.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          p.email.toLowerCase().includes(searchQuery.toLowerCase())
                        ).length > 0 ? (
                          profiles.filter(p => 
                            p.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            p.email.toLowerCase().includes(searchQuery.toLowerCase())
                          ).map((p) => {
                            const isSelected = p.id === assignedTo;
                            const initials = p.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  setAssignedTo(p.id);
                                  setIsDropdownOpen(false);
                                  setSearchQuery('');
                                }}
                                className={`w-full px-3 py-2 flex items-center justify-between text-left text-xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${
                                  isSelected ? 'bg-indigo-50/40 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 font-semibold' : 'text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <div className="h-5 w-5 rounded-full bg-indigo-500 text-white text-[9px] font-bold flex items-center justify-center shrink-0">
                                    {initials}
                                  </div>
                                  <span className="truncate min-w-0">
                                    {p.fullName} {p.id === currentUser.id ? '(You)' : ''}
                                  </span>
                                </span>
                                {isSelected && <Check className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />}
                              </button>
                            );
                          })
                        ) : (
                          searchQuery && (
                            <div className="px-3 py-3 text-center text-xs text-slate-400 dark:text-slate-500">
                              No users found
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="px-3 py-2.5 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 flex items-center gap-2">
                  <User className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                  <span>{currentUser.fullName} (Self assigned)</span>
                </div>
              )}
            </div>
          </div>

          {/* Privacy Switch */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <label className="relative flex items-start gap-3 cursor-pointer p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
              <input
                id="chk-private"
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="mt-1 h-4 w-4 text-indigo-600 border-slate-300 dark:border-slate-700 rounded focus:ring-indigo-500 cursor-pointer"
              />
              <div className="flex flex-col">
                <span className="text-sm font-medium text-slate-900 dark:text-white flex items-center gap-1.5">
                  <EyeOff className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  Make this task Private
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Private tasks are strictly hidden from other users, cannot be viewed by other admins, and will not appear on the team Kanban board. They will only be visible under your private tasks list and calendar.
                </span>
              </div>
            </label>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-slate-200 dark:border-slate-800 justify-end">
            <button
              id="btn-cancel-modal"
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl text-sm font-medium transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="btn-save-modal"
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium shadow-xs hover:shadow-md transition-all cursor-pointer"
            >
              {taskToEdit ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
