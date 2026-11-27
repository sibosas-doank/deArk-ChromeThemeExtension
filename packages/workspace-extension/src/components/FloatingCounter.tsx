import React from 'react';
import type { TaskFilter } from '../types/workspace';

interface FloatingCounterProps {
  onProgressCount: number;
  activeFilter: TaskFilter;
  onFocusOnProgress: () => void;
}

export const FloatingCounter: React.FC<FloatingCounterProps> = ({
  onProgressCount,
  activeFilter,
  onFocusOnProgress,
}) => {
  const isFocused = activeFilter === 'on_progress';

  return (
    <button
      type="button"
      onClick={onFocusOnProgress}
      aria-label={
        isFocused
          ? `Showing ${onProgressCount} tasks on progress. Click to show all tasks.`
          : `${onProgressCount} active tasks. Click to focus On Progress tasks.`
      }
      title={
        isFocused
          ? 'Showing On Progress (click to show All)'
          : 'Focus On Progress tasks'
      }
      className={`status-island fixed right-5 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-1.5 rounded-2xl px-2.5 py-3 transition-all duration-200 ease-spatial hover:scale-[1.03] lg:flex ${
        isFocused
          ? 'ring-1 ring-[#60A5FA]/60'
          : 'hover:border-white/20'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          onProgressCount > 0 ? 'bg-[#60A5FA]' : 'bg-[#4ADE80]'
        }`}
      />
      <span className="tabular-nums text-base font-semibold leading-none text-[#F4F5F7]">
        {onProgressCount}
      </span>
      <span className="text-[10px] font-medium uppercase tracking-wider text-[#9CA3AF]">
        {onProgressCount === 1 ? 'Task' : 'Tasks'}
      </span>
    </button>
  );
};
