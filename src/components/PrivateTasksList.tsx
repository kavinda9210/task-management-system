import React, { useState } from 'react';
import { Task, UserProfile } from '../types';
import { Lock, Plus, Calendar, AlertCircle, Edit3, Trash2, CheckSquare, Square, Inbox, Info } from 'lucide-react';

interface PrivateTasksListProps {
  tasks: Task[];
  currentUser: UserProfile;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onAddTaskClick: () => void;
  onToggleComplete: (taskId: string, currentStatus: string) => void;
}

export default function PrivateTasksList({
  tasks,
  currentUser,
  onEditTask,
  onDeleteTask,
  onAddTaskClick,
  onToggleComplete,
}: PrivateTasksListProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Filter for private tasks created by or assigned to current user
  const privateTasks = tasks.filter((t) => t.isPrivate && t.createdBy === currentUser.id);

  // Paginate private tasks
  const totalPages = Math.ceil(privateTasks.length / itemsPerPage);
  const adjustedCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));
  const paginatedPrivateTasks = privateTasks.slice(
    (adjustedCurrentPage - 1) * itemsPerPage,
    adjustedCurrentPage * itemsPerPage
  );

  // Helper formatting priority color
  const getPriorityColorClass = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-50 text-red-700 border-red-100 dark:bg-red-950/30 dark:text-red-300 dark:border-red-900/50';
      case 'medium':
        return 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900/50';
      case 'low':
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
    }
  };

  // Helper formatting status badges
  const getStatusColorClass = (status: string) => {
    switch (status) {
      case 'done':
        return 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900/50';
      case 'review':
        return 'bg-purple-50 text-purple-700 border-purple-100 dark:bg-purple-950/30 dark:text-purple-300 dark:border-purple-900/50';
      case 'in_progress':
        return 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-900/50';
      case 'todo':
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'done': return 'Completed';
      case 'review': return 'In Review';
      case 'in_progress': return 'In Progress';
      case 'todo':
      default: return 'To Do';
    }
  };

  // Check if overdue
  const isOverdue = (dateStr: string, status: string) => {
    if (status === 'done' || !dateStr) return false;
    const today = new Date().toISOString().split('T')[0];
    return dateStr < today;
  };

  return (
    <div id="private-tasks-view" className="space-y-6">
      {/* Intro info alert */}
      <div className="bg-purple-50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-purple-900 dark:text-purple-300">
        <div className="flex gap-2.5">
          <Lock className="h-5 w-5 text-purple-700 dark:text-purple-400 flex-shrink-0 mt-0.5 sm:mt-0" />
          <p>
            <strong className="text-purple-950 dark:text-purple-200">Secure Private Space</strong>. 
            These tasks are completely encrypted locally in your session and are excluded from the main Kanban board. Not even other organization administrators can see your private tasks.
          </p>
        </div>
      </div>

      {/* Header section */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <h3 className="text-lg font-bold font-sans text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            Private To-Do List
            <span className="text-xs font-semibold bg-purple-100 dark:bg-purple-950/40 text-purple-800 dark:text-purple-300 px-2 py-0.5 rounded-full">
              {privateTasks.length} {privateTasks.length === 1 ? 'Task' : 'Tasks'}
            </span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Personal micro-management for {currentUser.fullName}
          </p>
        </div>

        <button
          id="btn-add-private-task"
          onClick={onAddTaskClick}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-medium shadow-xs hover:shadow-md transition-all cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Private Task
        </button>
      </div>

      {/* Main tasks list container */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden" id="private-tasks-container">
        {privateTasks.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center text-slate-400">
            <div className="h-12 w-12 rounded-full bg-slate-50 dark:bg-slate-950/20 flex items-center justify-center mb-3">
              <Inbox className="h-6 w-6 text-slate-300 dark:text-slate-600" />
            </div>
            <h4 className="font-bold text-sm text-slate-700 dark:text-slate-300">No private tasks found</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
              Keep track of personal reminders, salary details, or internal logs securely without sharing them with the team.
            </p>
            <button
              id="btn-add-private-placeholder"
              onClick={onAddTaskClick}
              className="mt-4 px-4 py-2 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/20 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              Add your first private task
            </button>
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-200/60 dark:divide-slate-800">
              {paginatedPrivateTasks.map((task) => {
                const isTaskOverdue = isOverdue(task.dueDate, task.status);
                const isCompleted = task.status === 'done';

                return (
                  <div
                    key={task.id}
                    id={`private-task-row-${task.id}`}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-850/30 ${
                      isCompleted ? 'bg-slate-50/20 dark:bg-slate-950/10' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      {/* Completion checkbox */}
                      <button
                        id={`btn-toggle-${task.id}`}
                        onClick={() => onToggleComplete(task.id, task.status)}
                        className="mt-0.5 text-slate-400 hover:text-indigo-600 transition-colors flex-shrink-0 cursor-pointer"
                        title={isCompleted ? 'Mark as incomplete' : 'Mark as complete'}
                      >
                        {isCompleted ? (
                          <CheckSquare className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                        ) : (
                          <Square className="h-5 w-5 text-slate-300 dark:text-slate-700" />
                        )}
                      </button>

                      {/* Text block */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className={`font-bold text-sm text-slate-900 dark:text-white truncate ${
                            isCompleted ? 'line-through text-slate-400 dark:text-slate-500 font-normal' : ''
                          }`}>
                            {task.title}
                          </h4>
                          <span className={`inline-flex px-2 py-0.5 text-[10px] font-semibold border rounded-full ${getPriorityColorClass(task.priority)}`}>
                            {task.priority}
                          </span>
                          <span className={`inline-flex px-2 py-0.5 text-[10px] font-semibold border rounded-full ${getStatusColorClass(task.status)}`}>
                            {getStatusLabel(task.status)}
                          </span>
                        </div>
                        {task.description && (
                          <p className={`text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 max-w-2xl leading-relaxed ${
                            isCompleted ? 'text-slate-400 dark:text-slate-500' : ''
                          }`}>
                            {task.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right elements & action controls */}
                    <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-0 pt-3 sm:pt-0 border-slate-100 dark:border-slate-800">
                      {/* Due Date Indicator */}
                      {task.dueDate && (
                        <div className={`flex items-center gap-1 text-xs font-semibold ${
                          isTaskOverdue ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'
                        }`}>
                          {isTaskOverdue ? (
                            <AlertCircle className="h-3.5 w-3.5 text-red-500 dark:text-red-400" />
                          ) : (
                            <Calendar className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                          )}
                          <span>{task.dueDate}</span>
                        </div>
                      )}

                      {/* Action buttons */}
                      <div className="flex items-center gap-1.5" id={`actions-${task.id}`}>
                        <button
                          id={`btn-edit-private-${task.id}`}
                          onClick={() => onEditTask(task)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-850 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-all cursor-pointer"
                          title="Edit private task"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          id={`btn-delete-private-${task.id}`}
                          onClick={() => onDeleteTask(task.id)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-850 hover:border-red-200 dark:hover:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/20 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-all cursor-pointer"
                          title="Delete private task"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <button
                  disabled={adjustedCurrentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:hover:bg-white dark:disabled:hover:bg-slate-900 text-[11px] font-semibold transition-all cursor-pointer"
                >
                  Previous
                </button>
                <span>
                  Page <strong className="text-slate-700 dark:text-slate-300">{adjustedCurrentPage}</strong> of <strong className="text-slate-700 dark:text-slate-300">{totalPages}</strong>
                </span>
                <button
                  disabled={adjustedCurrentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:hover:bg-white dark:disabled:hover:bg-slate-900 text-[11px] font-semibold transition-all cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
