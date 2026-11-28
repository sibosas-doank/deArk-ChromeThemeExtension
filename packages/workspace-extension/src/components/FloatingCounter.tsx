import React from 'react';
import type { TaskFilter } from '../types/workspace';

interface FloatingCounterProps {
  inProgressCount: number;
  activeFilter: TaskFilter;
  onFocusInProgress: () => void;
}

export const FloatingCounter: React.FC<FloatingCounterProps> = ({
  inProgressCount,
  activeFilter,
  onFocusInProgress,
}) => {
  const isFocused = activeFilter === 'in_progress';

  return (
    <button
      type="button"
      onClick={onFocusInProgress}
      aria-label={
        isFocused
          ? `Showing ${inProgressCount} tasks in progress. Click to show all tasks.`
          : `${inProgressCount} tasks in progress. Click to focus In Progress tasks.`
      }
      title={
        isFocused
          ? 'Showing In Progress (click to show All)'
          : 'Focus In Progress tasks'
      }
      className={`status-island fixed right-5 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-1.5 rounded-2xl px-2.5 py-3 transition-all duration-200 ease-spatial hover:scale-[1.03] lg:flex ${
        isFocused
          ? 'ring-1 ring-[#60A5FA]/60'
          : 'hover:border-white/20'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          inProgressCount > 0 ? 'bg-[#60A5FA]' : 'bg-[#4ADE80]'
        }`}
      />
      <span className="tabular-nums text-base font-semibold leading-none text-[#F4F5F7]">
        {inProgressCount}
      </span>
      <span className="text-[10px] font-medium uppercase tracking-wider text-[#9CA3AF]">
        {inProgressCount === 1 ? 'Task' : 'Tasks'}
      </span>
    </button>
  );
};
