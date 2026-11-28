import React, { useMemo, useState } from 'react';
import { Check, Pencil } from 'lucide-react';
import type { TaskMetrics } from '../lib/metrics';

interface TopStatusIslandProps {
  workspaceTitle: string;
  metrics: TaskMetrics;
  onUpdateTitle: (title: string) => void;
}

export const TopStatusIsland: React.FC<TopStatusIslandProps> = ({
  workspaceTitle,
  metrics,
  onUpdateTitle,
}) => {
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(workspaceTitle);

  const formattedDate = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    }).format(new Date());
  }, []);

  const commitTitle = () => {
    const trimmed = draftTitle.trim();
    if (trimmed && trimmed !== workspaceTitle) {
      onUpdateTitle(trimmed);
    } else {
      setDraftTitle(workspaceTitle);
    }
    setEditingTitle(false);
  };

  const summaryText =
    metrics.total === 0
      ? 'No tasks yet'
      : `${metrics.notStarted} not started · ${metrics.inProgress} in progress · ${metrics.done} done`;

  return (
    <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-3">
      {/* Left: Workspace Title & Date */}
      <div className="min-w-[180px]">
        {editingTitle ? (
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={draftTitle}
              autoFocus
              maxLength={48}
              aria-label="Edit workspace title"
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitTitle();
                if (e.key === 'Escape') {
                  setDraftTitle(workspaceTitle);
                  setEditingTitle(false);
                }
              }}
              className="rounded-lg bg-white/10 px-2 py-0.5 text-base font-semibold text-[#F4F5F7] ring-1 ring-blue-400/50 focus:outline-none"
            />
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={commitTitle}
              aria-label="Save workspace title"
              className="rounded-md bg-white/10 p-1 text-emerald-400 hover:bg-white/15"
            >
              <Check className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraftTitle(workspaceTitle);
              setEditingTitle(true);
            }}
            aria-label="Rename workspace"
            className="group flex items-center gap-2 text-left"
          >
            <h1 className="text-lg font-semibold tracking-tight text-[#F4F5F7]">
              {workspaceTitle}
            </h1>
            <Pencil className="h-3.5 w-3.5 text-[#6B7280] opacity-0 transition group-hover:opacity-100" />
          </button>
        )}
        <p className="text-xs text-[#9CA3AF]">{formattedDate}</p>
      </div>

      {/* Center: Floating Dynamic Status Island */}
      <div
        role="status"
        aria-live="polite"
        className="status-island mx-auto flex items-center gap-2.5 rounded-full px-4 py-2 text-xs font-medium text-[#F4F5F7]"
      >
        <span
          className={`h-2 w-2 rounded-full ${
            metrics.inProgress > 0
              ? 'bg-[#60A5FA] shadow-[0_0_10px_rgba(96,165,250,0.85)]'
              : metrics.notStarted > 0
              ? 'bg-[#CBD5E1] shadow-[0_0_8px_rgba(203,213,225,0.55)]'
              : metrics.done > 0
              ? 'bg-[#4ADE80] shadow-[0_0_10px_rgba(74,222,128,0.8)]'
              : 'bg-[#6B7280]'
          }`}
        />
        <span className="tabular-nums tracking-wide text-[#E5E7EB]">{summaryText}</span>
      </div>

      {/* Right: Real-time Progress Percentage */}
      <div className="flex min-w-[120px] items-center justify-end gap-3">
        <div className="flex flex-col items-end">
          <span className="tabular-nums text-xl font-semibold leading-none tracking-tight text-[#F4F5F7]">
            {metrics.progress}%
          </span>
          <span className="mt-1 text-[11px] text-[#9CA3AF]">completed</span>
        </div>
        <div
          aria-hidden="true"
          className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.04] ring-1 ring-white/10"
        >
          <svg className="h-9 w-9 -rotate-90" viewBox="0 0 36 36">
            <circle
              cx="18"
              cy="18"
              r="14"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="3"
            />
            <circle
              cx="18"
              cy="18"
              r="14"
              fill="none"
              stroke={metrics.progress === 100 ? '#4ADE80' : '#60A5FA'}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={87.96}
              strokeDashoffset={87.96 - (87.96 * metrics.progress) / 100}
              className="transition-[stroke-dashoffset] duration-300 ease-spatial"
            />
          </svg>
        </div>
      </div>
    </header>
  );
};
