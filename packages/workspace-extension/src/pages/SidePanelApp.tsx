import React, { useState } from 'react';
import { RotateCcw, Search, X } from 'lucide-react';
import { useWorkspaceStore } from '../hooks/useWorkspaceStore';
import { useTaskDragAndDrop } from '../hooks/useTaskDragAndDrop';
import { TaskCard } from '../components/TaskCard';
import { TaskModal } from '../components/TaskModal';
import { CommandDock } from '../components/CommandDock';
import type { TaskFilter, TaskItem } from '../types/workspace';

export const SidePanelApp: React.FC = () => {
  const {
    filteredTasks,
    preferences,
    metrics,
    searchQuery,
    setSearchQuery,
    undoSnapshot,
    addTask,
    toggleTaskStatus,
    updateTask,
    reorderTask,
    deleteTask,
    undoDeleteTask,
    dismissUndo,
    setActiveFilter,
  } = useWorkspaceStore();

  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const { getTaskDragProps } = useTaskDragAndDrop(filteredTasks, reorderTask);

  const filterTabs: Array<{ key: TaskFilter; label: string; count: number }> = [
    { key: 'all', label: 'All', count: metrics.total },
    { key: 'not_started', label: 'Not Started', count: metrics.notStarted },
    { key: 'in_progress', label: 'In Progress', count: metrics.inProgress },
    { key: 'done', label: 'Done', count: metrics.done },
  ];

  return (
    <div className="deark-shell flex h-screen w-screen flex-col overflow-hidden p-2">
      <div className="obsidian-canvas relative flex h-full w-full flex-col overflow-hidden">
        {/* Compact Frosted Header */}
        <header className="frosted-sidebar border-b border-white/15 border-r-0 px-4 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 p-1.5 shadow-inner ring-1 ring-white/20">
                <img
                  src="./logos/logo-putih.png"
                  alt="deArk logo"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-semibold tracking-tight text-white">
                  {preferences.workspaceTitle}
                </h1>
                <p className="tabular-nums mt-0.5 truncate text-[11px] text-white/75">
                  {metrics.notStarted} not started · {metrics.inProgress} in progress · {metrics.done} done
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-1 ring-1 ring-white/15">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  metrics.progress === 100 && metrics.total > 0
                    ? 'bg-[#4ADE80]'
                    : metrics.inProgress > 0
                    ? 'bg-[#60A5FA]'
                    : 'bg-[#CBD5E1]'
                }`}
              />
              <span className="tabular-nums text-xs font-semibold text-white">
                {metrics.progress}%
              </span>
            </div>
          </div>

          {/* Segmented Filter Switcher */}
          <div
            role="tablist"
            aria-label="Filter tasks"
            className="mt-3 flex flex-wrap items-center gap-1 rounded-xl bg-black/25 p-1 ring-1 ring-white/10"
          >
            {filterTabs.map((tab) => {
              const active = preferences.activeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveFilter(tab.key)}
                  className={`flex-1 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-medium transition-all duration-200 ${
                    active
                      ? 'glass-pill-active text-white'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="tabular-nums ml-1 opacity-75">{tab.count}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Compact Search */}
        <div className="px-3 pt-3 pb-1">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search tasks, notes, or domain"
              placeholder="Search tasks, notes, or jobdesc..."
              className="w-full rounded-xl border border-white/[0.08] bg-[#1B1D22] py-1.5 pl-8 pr-7 text-xs text-[#F4F5F7] placeholder-[#6B7280] focus:border-blue-400/50 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Single-Column Synced Task List */}
        <main className="custom-scroll flex-1 overflow-y-auto px-3 py-2">
          {filteredTasks.length > 0 ? (
            <div className="flex flex-col gap-2.5">
              {filteredTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  compact
                  dragProps={getTaskDragProps(task.id)}
                  onToggleStatus={toggleTaskStatus}
                  onEdit={setEditingTask}
                  onDelete={deleteTask}
                />
              ))}
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-white/10 bg-[#1B1D22]/50 px-4 py-10 text-center">
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] p-2 ring-1 ring-white/10">
                <img
                  src="./logos/logo-putih.png"
                  alt="deArk"
                  className="h-full w-full object-contain opacity-90"
                />
              </div>
              <p className="text-xs font-medium text-[#F4F5F7]">
                {searchQuery ? 'Tidak ditemukan' : 'Tidak ada tugas di filter ini'}
              </p>
              <p className="mt-1 text-[11px] text-[#9CA3AF]">
                Tambahkan tugas baru di bawah untuk sinkronisasi otomatis dengan New Tab.
              </p>
            </div>
          )}
        </main>

        {/* Undo Toast */}
        {undoSnapshot && (
          <div
            role="status"
            aria-live="polite"
            className="mx-3 mb-2 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1B1D22] px-3 py-2 text-xs"
          >
            <span className="truncate text-[#D1D5DB]">
              Deleted "{undoSnapshot.task.title}"
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={undoDeleteTask}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-500/20 px-2 py-1 font-medium text-[#60A5FA] hover:bg-blue-500/30"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={dismissUndo}
                aria-label="Dismiss undo banner"
                className="text-[#9CA3AF] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Compact Bottom Quick-Add Command Dock */}
        <div className="border-t border-white/[0.06] bg-[#131417]/80 p-2.5">
          <CommandDock compact onAddTask={addTask} />
        </div>
      </div>

      {/* Edit Task Modal */}
      <TaskModal
        task={editingTask}
        onClose={() => setEditingTask(null)}
        onSave={updateTask}
      />
    </div>
  );
};
