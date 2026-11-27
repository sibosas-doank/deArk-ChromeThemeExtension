import React from 'react';
import {
  ArrowUpRight,
  Check,
  Circle,
  Link2,
  Pencil,
  Trash2,
} from 'lucide-react';
import type { TaskItem } from '../types/workspace';
import { extractDomain, isSafeHttpUrl } from '../lib/urlUtils';
import { SiteFavicon } from './SiteFavicon';

interface TaskCardProps {
  task: TaskItem;
  compact?: boolean;
  onToggleStatus: (id: string) => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (id: string) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  compact = false,
  onToggleStatus,
  onEdit,
  onDelete,
}) => {
  const isDone = task.status === 'done';
  const hasSafeJobdesc = isSafeHttpUrl(task.jobdescUrl);
  const domain = hasSafeJobdesc && task.jobdescUrl ? extractDomain(task.jobdescUrl) : null;

  return (
    <article
      className={`task-card group relative flex flex-col justify-between rounded-2xl ${
        compact ? 'gap-2.5 p-3.5' : 'gap-3.5 p-4'
      }`}
    >
      {/* Top Row: Checkbox + Title + Status Pill */}
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onToggleStatus(task.id)}
          aria-label={
            isDone
              ? `Mark "${task.title}" as On Progress`
              : `Mark "${task.title}" as Done`
          }
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${
            isDone
              ? 'border-[#4ADE80]/50 bg-[#22C55E]/20 text-[#4ADE80]'
              : 'border-white/20 bg-white/[0.03] text-transparent hover:border-[#60A5FA]/70 hover:bg-[#3B82F6]/10'
          }`}
        >
          {isDone ? (
            <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
          ) : (
            <Circle className="h-2 w-2 opacity-0 transition group-hover:opacity-40" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3
              className={`break-words text-sm font-medium leading-snug transition-colors duration-200 ${
                isDone
                  ? 'text-[#9CA3AF] line-through decoration-white/25'
                  : 'text-[#F4F5F7]'
              }`}
            >
              {task.title}
            </h3>

            {/* 1-Click Status Pill */}
            <button
              type="button"
              onClick={() => onToggleStatus(task.id)}
              aria-label={`Toggle status for "${task.title}", currently ${
                isDone ? 'Done' : 'On Progress'
              }`}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-all duration-200 ${
                isDone
                  ? 'border-[var(--status-done-border)] bg-[var(--status-done-bg)] text-[var(--status-done-text)] hover:brightness-110'
                  : 'border-[var(--status-progress-border)] bg-[var(--status-progress-bg)] text-[var(--status-progress-text)] hover:brightness-110'
              }`}
            >
              {isDone ? (
                <>
                  <Check className="h-3 w-3" strokeWidth={2.5} />
                  <span>Done</span>
                </>
              ) : (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#60A5FA]" />
                  <span>On Progress</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Row: Jobdesc Link Chip + Edit/Delete Controls */}
      <div className="flex items-center justify-between gap-2 pl-8">
        <div className="min-w-0 flex-1">
          {hasSafeJobdesc && task.jobdescUrl ? (
            <a
              href={task.jobdescUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open jobdesc link at ${domain}`}
              className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-[#D1D5DB] transition hover:border-blue-400/40 hover:bg-blue-500/10 hover:text-white"
            >
              <SiteFavicon
                url={task.jobdescUrl}
                iconKey="auto"
                size={14}
                className="h-3.5 w-3.5"
                fallbackVariant="link"
              />
              <span className="truncate">Open Jobdesc</span>
              {domain && (
                <span className="truncate rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-[#9CA3AF]">
                  {domain}
                </span>
              )}
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => onEdit(task)}
              className="inline-flex items-center gap-1.5 text-[11px] text-[#6B7280] transition hover:text-[#9CA3AF]"
            >
              <Link2 className="h-3 w-3" />
              <span>Add jobdesc link</span>
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label={`Edit "${task.title}"`}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#9CA3AF] transition hover:bg-white/10 hover:text-white"
          >
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            aria-label={`Delete "${task.title}"`}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#9CA3AF] transition hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)]"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </article>
  );
};
