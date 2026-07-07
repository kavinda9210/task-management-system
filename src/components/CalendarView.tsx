import React, { useState } from 'react';
import { Task, TaskStatus, UserProfile } from '../types';
import { ChevronLeft, ChevronRight, Lock, EyeOff, Plus, Calendar as CalendarIcon, Info } from 'lucide-react';

interface CalendarViewProps {
  tasks: Task[];
  currentUser: UserProfile;
  profiles: UserProfile[];
  onAddTaskOnDate: (date: string) => void;
  onEditTask: (task: Task) => void;
}

export default function CalendarView({
  tasks,
  currentUser,
  profiles,
  onAddTaskOnDate,
  onEditTask,
}: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Month names
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Calculate days in month
  const getDaysInMonth = (y: number, m: number) => {
    return new Date(y, m + 1, 0).getDate();
  };

  // Calculate start day of the month (0 = Sunday, 6 = Saturday)
  const getFirstDayOfMonth = (y: number, m: number) => {
    return new Date(y, m, 1).getDay();
  };

  const daysInMonth = getDaysInMonth(year, month);
  const firstDayIndex = getFirstDayOfMonth(year, month);

  // Navigate months
  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const setToday = () => {
    setCurrentDate(new Date());
  };

  // Filter tasks visible to this user
  // A task is visible on their personal calendar if:
  // 1. It is NOT private
  // 2. Or it IS private and created by the current user (private tasks belonging to them)
  const visibleTasks = tasks.filter((task) => {
    if (!task.isPrivate) return true;
    return task.createdBy === currentUser.id;
  });

  // Construct Calendar Grid
  const calendarCells: { dateStr: string | null; dayNum: number | null; isToday: boolean }[] = [];

  // Padding for start of month
  for (let i = 0; i < firstDayIndex; i++) {
    calendarCells.push({ dateStr: null, dayNum: null, isToday: false });
  }

  // Active days of the month
  const todayStr = new Date().toISOString().split('T')[0];
  for (let d = 1; d <= daysInMonth; d++) {
    const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    calendarCells.push({
      dateStr: dStr,
      dayNum: d,
      isToday: dStr === todayStr,
    });
  }

  // Padding for end of month to make full rows
  const remainingCells = 42 - calendarCells.length;
  for (let i = 0; i < remainingCells; i++) {
    calendarCells.push({ dateStr: null, dayNum: null, isToday: false });
  }

  // Split into 6 weeks (6 rows of 7 days)
  const weeks: typeof calendarCells[] = [];
  for (let i = 0; i < calendarCells.length; i += 7) {
    weeks.push(calendarCells.slice(i, i + 7));
  }

  // Helper formatting color by status
  const getTaskColorClass = (task: Task) => {
    if (task.isPrivate) {
      return 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100 dark:bg-purple-950/30 dark:text-purple-300 dark:border-purple-900/50 dark:hover:bg-purple-900/30';
    }
    switch (task.status) {
      case 'done':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900/50 dark:hover:bg-emerald-900/30';
      case 'review':
        return 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900/50 dark:hover:bg-amber-900/30';
      case 'in_progress':
        return 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-900/50 dark:hover:bg-blue-900/30';
      case 'todo':
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-700';
    }
  };

  return (
    <div id="calendar-view" className="space-y-6">
      {/* Intro info alert */}
      <div className="bg-slate-50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-slate-600 dark:text-slate-400">
        <div className="flex gap-2.5">
          <Info className="h-5 w-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5 sm:mt-0" />
          <p>
            <strong className="text-slate-800 dark:text-white">Google Calendar Visualizer</strong> displays team tasks and your personal private deadlines. 
            Click on any day cell to instantly schedule a task, or click on a task bar to modify its schedule and properties.
          </p>
        </div>
      </div>

      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl text-indigo-600 dark:text-indigo-400">
            <CalendarIcon className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white font-sans tracking-tight">
              {months[month]} {year}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Personalized schedule for {currentUser.fullName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-calendar-prev"
            onClick={prevMonth}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            title="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            id="btn-calendar-today"
            onClick={setToday}
            className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-xs rounded-lg transition-colors cursor-pointer"
          >
            Today
          </button>
          <button
            id="btn-calendar-next"
            onClick={nextMonth}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            title="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden" id="calendar-grid-card">
        {/* Days of week header */}
        <div className="grid grid-cols-7 bg-slate-50 dark:bg-slate-950/40 border-b border-slate-200 dark:border-slate-800">
          {daysOfWeek.map((day) => (
            <div
              key={day}
              className="py-3 text-center text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7 grid-rows-6 divide-x divide-y divide-slate-200/60 dark:divide-slate-800 bg-slate-100/10 dark:bg-slate-950/10">
          {calendarCells.map((cell, idx) => {
            const cellTasks = cell.dateStr
              ? visibleTasks.filter((t) => t.dueDate === cell.dateStr)
              : [];

            return (
              <div
                key={idx}
                id={cell.dateStr ? `day-cell-${cell.dateStr}` : `empty-cell-${idx}`}
                className={`min-h-[110px] bg-white dark:bg-slate-900 p-2 transition-all flex flex-col justify-between group relative ${
                  cell.dayNum ? 'hover:bg-indigo-50/15 dark:hover:bg-slate-800/40' : 'bg-slate-50/40 dark:bg-slate-950/20 select-none'
                }`}
              >
                {cell.dayNum ? (
                  <>
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className={`inline-flex items-center justify-center h-6 w-6 text-xs font-bold rounded-full ${
                          cell.isToday
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {cell.dayNum}
                      </span>
                      {/* Add Task shortcut button (visible on hover) */}
                      <button
                        id={`btn-add-shortcut-${cell.dateStr}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (cell.dateStr) onAddTaskOnDate(cell.dateStr);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-0.5 rounded-md hover:bg-indigo-100 dark:hover:bg-slate-800 text-indigo-600 dark:text-indigo-400 transition-all cursor-pointer"
                        title="Add task on this day"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Task strips inside day cell */}
                    <div className="space-y-1 flex-1 overflow-y-auto max-h-[75px] scrollbar-thin" id={`tasks-day-${cell.dateStr}`}>
                      {cellTasks.map((task) => (
                        <button
                          key={task.id}
                          id={`cal-task-${task.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditTask(task);
                          }}
                          className={`w-full text-left text-[10px] font-semibold py-1 px-1.5 rounded border border-transparent transition-all flex items-center justify-between gap-1 truncate cursor-pointer ${getTaskColorClass(
                            task
                          )}`}
                          title={`${task.title} (${task.status})`}
                        >
                          <span className="truncate">{task.title}</span>
                          {task.isPrivate && (
                            <Lock className="h-2.5 w-2.5 flex-shrink-0 text-purple-500 dark:text-purple-400" />
                          )}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="h-full bg-slate-50/20 dark:bg-slate-950/5" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap gap-4 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
        <span className="font-semibold text-slate-700 dark:text-slate-200">Calendar Legend:</span>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 inline-block" />
          <span>To Do</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-blue-100 dark:bg-blue-950/40 border border-blue-300 dark:border-blue-900/50 inline-block" />
          <span>In Progress</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-amber-100 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-900/50 inline-block" />
          <span>In Review</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-emerald-100 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-900/50 inline-block" />
          <span>Completed</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-purple-100 dark:bg-purple-950/40 border border-purple-300 dark:border-purple-900/50 inline-block" />
          <span className="flex items-center gap-1 font-medium text-purple-700 dark:text-purple-400">
            <Lock className="h-2.5 w-2.5" />
            Private Tasks
          </span>
        </div>
      </div>
    </div>
  );
}
