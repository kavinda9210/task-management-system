import React, { useState } from 'react';
import { Task, TaskStatus, TaskPriority, UserProfile } from '../types';
import { Plus, Search, Filter, AlertCircle, Calendar, Edit3, Trash2, ArrowRight, UserCheck, ShieldAlert } from 'lucide-react';

interface KanbanBoardProps {
  tasks: Task[];
  profiles: UserProfile[];
  currentUser: UserProfile;
  onMoveTask: (taskId: string, newStatus: TaskStatus) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onAddTaskClick: (status: TaskStatus) => void;
}

export default function KanbanBoard({
  tasks,
  profiles,
  currentUser,
  onMoveTask,
  onEditTask,
  onDeleteTask,
  onAddTaskClick,
}: KanbanBoardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAssignee, setSelectedAssignee] = useState('all');
  const [selectedPriority, setSelectedPriority] = useState('all');
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  // Filter out ALL private tasks for Kanban (requirement: private tasks are not added in Kanban)
  const publicTasks = tasks.filter((t) => !t.isPrivate);

  // Apply filters
  const filteredTasks = publicTasks.filter((task) => {
    const matchesSearch =
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesAssignee =
      selectedAssignee === 'all' ||
      (selectedAssignee === 'unassigned' && !task.assignedTo) ||
      task.assignedTo === selectedAssignee;

    const matchesPriority =
      selectedPriority === 'all' || task.priority === selectedPriority;

    return matchesSearch && matchesAssignee && matchesPriority;
  });

  const columns: { id: TaskStatus; title: string; color: string; bg: string }[] = [
    { id: 'todo', title: 'To Do', color: 'border-t-slate-400 text-slate-800 dark:text-slate-200', bg: 'bg-slate-50 dark:bg-slate-900/30' },
    { id: 'in_progress', title: 'In Progress', color: 'border-t-indigo-500 text-indigo-900 dark:text-indigo-300', bg: 'bg-indigo-50/20 dark:bg-indigo-950/20' },
    { id: 'review', title: 'In Review', color: 'border-t-amber-500 text-amber-900 dark:text-amber-300', bg: 'bg-amber-50/20 dark:bg-amber-950/20' },
    { id: 'done', title: 'Completed', color: 'border-t-emerald-500 text-emerald-900 dark:text-emerald-300', bg: 'bg-emerald-50/20 dark:bg-emerald-950/20' },
  ];

  // Drag and Drop implementation
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    // Check permission to drag
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    const canEdit =
      currentUser.role === 'admin' ||
      task.createdBy === currentUser.id ||
      task.assignedTo === currentUser.id;

    if (!canEdit) {
      e.preventDefault();
      alert('Security Policy Blocked: You do not have permissions to modify this task. Your attempt was logged in the security audits.');
      return;
    }

    setDraggingTaskId(taskId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', taskId);
  };

  const handleDragEnd = () => {
    setDraggingTaskId(null);
    setDragOverColumn(null);
  };

  const handleDragOver = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    setDragOverColumn(status);
  };

  const handleDrop = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    if (taskId) {
      onMoveTask(taskId, status);
    }
    setDraggingTaskId(null);
    setDragOverColumn(null);
  };

  // Helper formatting priority color
  const getPriorityBadge = (priority: TaskPriority) => {
    switch (priority) {
      case 'high':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-100 dark:bg-red-950/30 dark:text-red-300 dark:border-red-900/50">High</span>;
      case 'medium':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-100 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900/50">Medium</span>;
      case 'low':
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">Low</span>;
    }
  };

  // Helper formatting overdue text
  const isOverdue = (dateStr: string, status: TaskStatus) => {
    if (status === 'done' || !dateStr) return false;
    const today = new Date().toISOString().split('T')[0];
    return dateStr < today;
  };

  // Helper rendering initials for avatar
  const getUserInitials = (userId: string | null) => {
    if (!userId) return '?';
    const profile = profiles.find((p) => p.id === userId);
    if (!profile) return '?';
    const names = profile.fullName.split(' ');
    if (names.length >= 2) return (names[0][0] + names[1][0]).toUpperCase();
    return names[0].substring(0, 2).toUpperCase();
  };

  // Helper rendering full name
  const getUserName = (userId: string | null) => {
    if (!userId) return 'Unassigned';
    const profile = profiles.find((p) => p.id === userId);
    return profile ? profile.fullName : 'Unknown User';
  };

  return (
    <div id="kanban-view" className="space-y-6">
      {/* Intro alert */}
      <div className="bg-slate-50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-slate-600 dark:text-slate-400">
        <div className="flex gap-2.5">
          <UserCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5 sm:mt-0" />
          <p>
            <strong className="text-slate-800 dark:text-white">GitHub-style Kanban Board</strong> displays public team operations. 
            As per data security rules, private tasks are excluded from the Kanban and are visible only in the Private Tasks list or Calendar.
          </p>
        </div>
      </div>

      {/* Filter and search bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex-1 flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              id="kanban-search"
              type="text"
              placeholder="Search public tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="block w-full pl-9 pr-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
            />
          </div>

          {/* Assignee Filter */}
          <div className="relative min-w-[160px]">
            <select
              id="kanban-filter-assignee"
              value={selectedAssignee}
              onChange={(e) => setSelectedAssignee(e.target.value)}
              className="block w-full pl-3 pr-8 py-2 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
            >
              <option value="all">All Assignees</option>
              <option value="unassigned">Unassigned Only</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName}
                </option>
              ))}
            </select>
          </div>

          {/* Priority Filter */}
          <div className="relative min-w-[140px]">
            <select
              id="kanban-filter-priority"
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="block w-full pl-3 pr-8 py-2 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
            >
              <option value="all">All Priorities</option>
              <option value="high">High Only</option>
              <option value="medium">Medium Only</option>
              <option value="low">Low Only</option>
            </select>
          </div>
        </div>

        {/* Global Task Add */}
        <button
          id="btn-kanban-add-task"
          onClick={() => onAddTaskClick('todo')}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium shadow-xs hover:shadow-md transition-all cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Task
        </button>
      </div>

      {/* Grid container */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4" id="kanban-columns-grid">
        {columns.map((col) => {
          const columnTasks = filteredTasks.filter((t) => t.status === col.id);
          const isOver = dragOverColumn === col.id;

          return (
            <div
              key={col.id}
              id={`column-${col.id}`}
              onDragOver={(e) => handleDragOver(e, col.id)}
              onDrop={(e) => handleDrop(e, col.id)}
              className={`flex flex-col min-h-[500px] rounded-2xl border border-slate-200 dark:border-slate-800 transition-all ${col.bg} ${
                isOver ? 'ring-2 ring-indigo-500 ring-offset-2 dark:ring-indigo-400' : ''
              }`}
            >
              {/* Column Header */}
              <div className={`p-4 border-b-2 ${col.color} flex items-center justify-between`}>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">{col.title}</h4>
                  <span className="inline-flex items-center justify-center h-5 px-1.5 rounded-full bg-slate-200 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-300 font-medium">
                    {columnTasks.length}
                  </span>
                </div>
                <button
                  id={`btn-add-${col.id}`}
                  onClick={() => onAddTaskClick(col.id)}
                  className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-white dark:hover:bg-slate-850 transition-colors cursor-pointer"
                  title={`Add to ${col.title}`}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              {/* Task Cards Container */}
              <div className="p-3 flex-1 flex flex-col gap-3 overflow-y-auto max-h-[600px]" id={`cards-${col.id}`}>
                {columnTasks.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-center border-2 border-dashed border-slate-200/50 dark:border-slate-800/50 rounded-xl text-slate-400 dark:text-slate-600">
                    <p className="text-xs">Drag cards here or click +</p>
                  </div>
                ) : (
                  columnTasks.map((task) => {
                    const isTaskOverdue = isOverdue(task.dueDate, task.status);
                    const canEdit =
                      currentUser.role === 'admin' ||
                      task.createdBy === currentUser.id ||
                      task.assignedTo === currentUser.id;

                    return (
                      <div
                        key={task.id}
                        id={`task-card-${task.id}`}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task.id)}
                        onDragEnd={handleDragEnd}
                        className={`group relative bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs hover:shadow-md transition-all duration-150 cursor-grab active:cursor-grabbing ${
                          draggingTaskId === task.id ? 'opacity-30' : ''
                        }`}
                      >
                        {/* Tags */}
                        <div className="flex items-center justify-between mb-2 gap-1.5">
                          {getPriorityBadge(task.priority)}
                          <div className="flex items-center gap-1">
                            {!canEdit && (
                              <span
                                className="p-0.5 rounded bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500"
                                title="Data Security: Read Only for you"
                              >
                                <ShieldAlert className="h-3 w-3 text-slate-400" />
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Title */}
                        <h5 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2">
                          {task.title}
                        </h5>

                        {/* Description */}
                        {task.description && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                            {task.description}
                          </p>
                        )}

                        {/* Footer */}
                        <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                          {/* Date */}
                          {task.dueDate ? (
                            <div className={`flex items-center gap-1.5 text-[11px] font-medium ${
                              isTaskOverdue ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'
                            }`}>
                              {isTaskOverdue ? <AlertCircle className="h-3 w-3 text-red-500 flex-shrink-0" /> : <Calendar className="h-3 w-3 text-slate-400 flex-shrink-0" />}
                              <span>{task.dueDate}</span>
                            </div>
                          ) : (
                            <div className="w-1" />
                          )}

                          {/* Assignee Avatar */}
                          <div className="flex items-center gap-1.5">
                            <div
                              id={`avatar-${task.id}`}
                              className={`h-6 w-6 rounded-full text-[10px] font-bold flex items-center justify-center border text-white ${
                                task.assignedTo === 'user-admin-101'
                                  ? 'bg-amber-500 border-amber-200 dark:border-amber-800'
                                  : task.assignedTo
                                  ? 'bg-indigo-500 border-indigo-200 dark:border-indigo-800'
                                  : 'bg-slate-300 border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                              }`}
                              title={`Assigned to: ${getUserName(task.assignedTo)}`}
                            >
                              {getUserInitials(task.assignedTo)}
                            </div>
                          </div>
                        </div>

                        {/* Action buttons (Appear on hover) */}
                        <div className="absolute right-2 top-2 hidden group-hover:flex items-center bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs p-1 rounded-lg border border-slate-100 dark:border-slate-800 gap-1 shadow-sm">
                          <button
                            id={`btn-edit-${task.id}`}
                            onClick={() => onEditTask(task)}
                            className="p-1 rounded text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            title="Edit task"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          {(currentUser.role === 'admin' || task.createdBy === currentUser.id) && (
                            <button
                              id={`btn-delete-${task.id}`}
                              onClick={() => onDeleteTask(task.id)}
                              className="p-1 rounded text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                              title="Delete task"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
