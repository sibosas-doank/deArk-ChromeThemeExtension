import React, { useState } from 'react';
import { RotateCcw, Search, X } from 'lucide-react';
import { useWorkspaceStore } from '../hooks/useWorkspaceStore';
import { useTaskDragAndDrop } from '../hooks/useTaskDragAndDrop';
import { FrostedSidebar } from '../components/FrostedSidebar';
import { TopStatusIsland } from '../components/TopStatusIsland';
import { TaskCard } from '../components/TaskCard';
import { TaskModal } from '../components/TaskModal';
import { CommandDock } from '../components/CommandDock';
import { FloatingCounter } from '../components/FloatingCounter';
import type { TaskFilter, TaskItem } from '../types/workspace';

export const NewTabApp: React.FC = () => {
  const {
    filteredTasks,
    bookmarkGroups,
    quickLinks,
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
    toggleSidebar,
    setWorkspaceTitle,
    addBookmarkGroup,
    renameBookmarkGroup,
    toggleBookmarkGroupCollapse,
    deleteBookmarkGroup,
    addQuickLink,
    updateQuickLink,
    removeQuickLink,
  } = useWorkspaceStore();

  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const { getTaskDragProps } = useTaskDragAndDrop(filteredTasks, reorderTask);

  const filterChips: Array<{ key: TaskFilter; label: string; count: number }> = [
    { key: 'all', label: 'All', count: metrics.total },
    { key: 'not_started', label: 'Not Started', count: metrics.notStarted },
    { key: 'in_progress', label: 'In Progress', count: metrics.inProgress },
    { key: 'done', label: 'Done', count: metrics.done },
  ];

  const handleFocusInProgress = () => {
    setActiveFilter(preferences.activeFilter === 'in_progress' ? 'all' : 'in_progress');
  };

  return (
    <div className="deark-shell flex h-screen w-screen overflow-hidden">
      {/* Left Frosted Glass Sidebar */}
      <FrostedSidebar
        collapsed={preferences.sidebarCollapsed}
        activeFilter={preferences.activeFilter}
        metrics={metrics}
        bookmarkGroups={bookmarkGroups}
        quickLinks={quickLinks}
        onSelectFilter={setActiveFilter}
        onToggleCollapse={toggleSidebar}
        onAddBookmarkGroup={addBookmarkGroup}
        onRenameBookmarkGroup={renameBookmarkGroup}
        onToggleBookmarkGroupCollapse={toggleBookmarkGroupCollapse}
        onDeleteBookmarkGroup={deleteBookmarkGroup}
        onAddQuickLink={addQuickLink}
        onUpdateQuickLink={updateQuickLink}
        onRemoveQuickLink={removeQuickLink}
      />

      {/* Right Container with 8px Margin so Frosted Shell Frame Shows Around Canvas */}
      <main className="relative flex min-w-0 flex-1 p-2">
        <div className="obsidian-canvas relative flex h-full w-full flex-col overflow-hidden">
          {/* Top Header Bar + Floating Dynamic Status Island + Live Progress */}
          <TopStatusIsland
            workspaceTitle={preferences.workspaceTitle}
            metrics={metrics}
            onUpdateTitle={setWorkspaceTitle}
          />

          {/* Search & Quick Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {filterChips.map((chip) => {
                const active = preferences.activeFilter === chip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => setActiveFilter(chip.key)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-all duration-200 ${
                      active
                        ? 'border-white/20 bg-white/12 text-[#F4F5F7]'
                        : 'border-white/[0.06] bg-white/[0.02] text-[#9CA3AF] hover:border-white/12 hover:text-white'
                    }`}
                  >
                    <span>{chip.label}</span>
                    <span className="tabular-nums ml-1.5 text-[11px] opacity-70">
                      {chip.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search tasks, notes, or jobdesc domain"
                placeholder="Search tasks, notes, or domain..."
                className="w-full rounded-xl border border-white/[0.08] bg-[#1B1D22]/80 py-1.5 pl-8 pr-8 text-xs text-[#F4F5F7] placeholder-[#6B7280] transition focus:border-blue-400/50 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#6B7280] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Spatial Task Board */}
          <section
            aria-label="Task list"
            className="custom-scroll flex-1 overflow-y-auto px-6 pt-3 pb-28 lg:pr-20"
          >
            {filteredTasks.length > 0 ? (
              <div className="mx-auto grid max-w-5xl grid-cols-1 gap-3.5 xl:grid-cols-2">
                {filteredTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    dragProps={getTaskDragProps(task.id)}
                    onToggleStatus={toggleTaskStatus}
                    onEdit={setEditingTask}
                    onDelete={deleteTask}
                  />
                ))}
              </div>
            ) : (
              <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#1B1D22]/50 px-6 py-14 text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/[0.06] p-2.5 ring-1 ring-white/10">
                  <img
                    src="./logos/logo-putih.png"
                    alt="deArk"
                    className="h-full w-full object-contain opacity-90"
                  />
                </div>
                <p className="text-sm font-medium text-[#F4F5F7]">
                  {searchQuery
                    ? 'Tidak ada tugas yang cocok dengan pencarian'
                    : preferences.activeFilter === 'done'
                    ? 'Belum ada tugas berstatus Done'
                    : preferences.activeFilter === 'in_progress'
                    ? 'Belum ada tugas berstatus In Progress'
                    : preferences.activeFilter === 'not_started'
                    ? 'Tidak ada tugas berstatus Not Started'
                    : 'Workspace masih kosong'}
                </p>
                <p className="mt-1 text-xs text-[#9CA3AF]">
                  {searchQuery
                    ? 'Coba kata kunci lain atau hapus filter pencarian.'
                    : 'Tekan Ctrl+K atau ketik di Command Dock di bawah untuk menambah tugas beserta link Jobdesc.'}
                </p>
              </div>
            )}
          </section>

          {/* Right-Side Floating Counter Pill */}
          <FloatingCounter
            inProgressCount={metrics.inProgress}
            activeFilter={preferences.activeFilter}
            onFocusInProgress={handleFocusInProgress}
          />

          {/* Bottom Floating Command Dock */}
          <CommandDock onAddTask={addTask} />

          {/* Undo Delete Toast (4 seconds) */}
          {undoSnapshot && (
            <div
              role="status"
              aria-live="polite"
              className="status-island fixed bottom-24 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full px-4 py-2 text-xs text-[#F4F5F7]"
            >
              <span className="max-w-[240px] truncate text-[#D1D5DB]">
                Deleted "{undoSnapshot.task.title}"
              </span>
              <button
                type="button"
                onClick={undoDeleteTask}
                className="inline-flex items-center gap-1 rounded-full bg-blue-500/20 px-2.5 py-1 font-medium text-[#60A5FA] transition hover:bg-blue-500/30"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={dismissUndo}
                aria-label="Dismiss notification"
                className="text-[#9CA3AF] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Edit Task Modal */}
      <TaskModal
        task={editingTask}
        onClose={() => setEditingTask(null)}
        onSave={updateTask}
      />
    </div>
  );
};
