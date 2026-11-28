import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  Check,
  Circle,
  FileText,
  GripVertical,
  Link2,
  Pencil,
  Trash2,
} from 'lucide-react';
import type { TaskItem } from '../types/workspace';
import type { TaskDragProps } from '../hooks/useTaskDragAndDrop';
import { getNextTaskStatus, TASK_STATUS_LABELS } from '../lib/metrics';
import { getDeadlineMeta } from '../lib/deadlineUtils';
import { extractDomain, isSafeHttpUrl } from '../lib/urlUtils';
import { SiteFavicon } from './SiteFavicon';

interface TaskCardProps {
  task: TaskItem;
  compact?: boolean;
  dragProps?: TaskDragProps;
  onToggleStatus: (id: string) => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (id: string) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  compact = false,
  dragProps,
  onToggleStatus,
  onEdit,
  onDelete,
}) => {
  const [notesExpanded, setNotesExpanded] = useState(false);

  const isDone = task.status === 'done';
  const isInProgress = task.status === 'in_progress';
  const currentStatusLabel = TASK_STATUS_LABELS[task.status];
  const nextStatusLabel = TASK_STATUS_LABELS[getNextTaskStatus(task.status)];
  const hasSafeJobdesc = isSafeHttpUrl(task.jobdescUrl);
  const domain = hasSafeJobdesc && task.jobdescUrl ? extractDomain(task.jobdescUrl) : null;
  const deadlineMeta = task.deadline ? getDeadlineMeta(task.deadline, task.status) : null;
  const hasNotes = Boolean(task.notes && task.notes.trim().length > 0);
  const isLongNotes = Boolean(
    task.notes && (task.notes.length > 110 || task.notes.includes('\n'))
  );
  const canDrag = Boolean(dragProps?.draggable);

  const deadlinePillClass = deadlineMeta
    ? deadlineMeta.urgency === 'overdue'
      ? 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]'
      : deadlineMeta.urgency === 'today'
      ? 'border-[var(--deadline-today-border)] bg-[var(--deadline-today-bg)] text-[var(--deadline-today-text)]'
      : deadlineMeta.urgency === 'soon'
      ? 'border-[var(--deadline-soon-border)] bg-[var(--deadline-soon-bg)] text-[var(--deadline-soon-text)]'
      : 'border-white/10 bg-white/[0.04] text-[#9CA3AF]'
    : '';

  return (
    <article
      draggable={canDrag}
      onDragStart={dragProps?.onDragStart}
      onDragOver={dragProps?.onDragOver}
      onDragLeave={dragProps?.onDragLeave}
      onDrop={dragProps?.onDrop}
      onDragEnd={dragProps?.onDragEnd}
      className={`task-card group relative flex flex-col justify-between rounded-2xl ${
        compact ? 'gap-2.5 p-3.5' : 'gap-3.5 p-4'
      } ${canDrag ? 'cursor-grab active:cursor-grabbing' : ''} ${
        dragProps?.isDragging ? 'is-dragging' : ''
      } ${dragProps?.isDragOver ? 'is-drag-over' : ''}`}
    >
      {/* Visual Drop Position Indicator */}
      {dragProps?.isDragOver && dragProps.dropPlacement && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-4 z-10 h-[2.5px] rounded-full bg-[#60A5FA] shadow-[0_0_10px_rgba(96,165,250,0.9)] ${
            dragProps.dropPlacement === 'before' ? '-top-[2px]' : '-bottom-[2px]'
          }`}
        />
      )}

      {/* Top Row: Drag Handle + Status Circle + Title + Status Pill */}
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 flex shrink-0 items-center gap-1.5">
          {dragProps && (
            <button
              type="button"
              disabled={!canDrag}
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  dragProps.onMoveByKeyboard('up');
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  dragProps.onMoveByKeyboard('down');
                }
              }}
              aria-label={`Reorder "${task.title}". Drag or use Up and Down arrow keys.`}
              title={
                canDrag
                  ? 'Drag to reorder (or press ↑ / ↓ when focused)'
                  : 'Add another task to reorder'
              }
              className={`-ml-1 flex h-5 w-4 items-center justify-center rounded text-[#6B7280] transition ${
                canDrag
                  ? 'cursor-grab opacity-45 hover:bg-white/10 hover:text-[#D1D5DB] group-hover:opacity-100 focus-visible:opacity-100 active:cursor-grabbing'
                  : 'cursor-default opacity-20'
              }`}
            >
              <GripVertical className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleStatus(task.id)}
            aria-label={`Mark "${task.title}" as ${nextStatusLabel}`}
            title={`Click to mark as ${nextStatusLabel}`}
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${
              isDone
                ? 'border-[#4ADE80]/50 bg-[#22C55E]/20 text-[#4ADE80]'
                : isInProgress
                ? 'border-[#60A5FA]/70 bg-[#3B82F6]/15 text-[#60A5FA] hover:border-[#4ADE80]/70 hover:bg-[#22C55E]/15'
                : 'border-white/25 bg-white/[0.03] text-transparent hover:border-[#60A5FA]/70 hover:bg-[#3B82F6]/10'
            }`}
          >
            {isDone ? (
              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
            ) : isInProgress ? (
              <span className="h-2 w-2 rounded-full bg-[#60A5FA]" />
            ) : (
              <Circle className="h-2 w-2 opacity-0 transition group-hover:opacity-40" />
            )}
          </button>
        </div>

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
              aria-label={`Cycle status for "${task.title}", currently ${currentStatusLabel}. Next: ${nextStatusLabel}`}
              title={`Click to mark as ${nextStatusLabel}`}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-all duration-200 ${
                isDone
                  ? 'border-[var(--status-done-border)] bg-[var(--status-done-bg)] text-[var(--status-done-text)] hover:brightness-110'
                  : isInProgress
                  ? 'border-[var(--status-progress-border)] bg-[var(--status-progress-bg)] text-[var(--status-progress-text)] hover:brightness-110'
                  : 'border-[var(--status-not-started-border)] bg-[var(--status-not-started-bg)] text-[var(--status-not-started-text)] hover:brightness-110'
              }`}
            >
              {isDone ? (
                <>
                  <Check className="h-3 w-3" strokeWidth={2.5} />
                  <span>Done</span>
                </>
              ) : isInProgress ? (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#60A5FA]" />
                  <span>In Progress</span>
                </>
              ) : (
                <>
                  <span className="h-1.5 w-1.5 rounded-full border border-current" />
                  <span>Not Started</span>
                </>
              )}
            </button>
          </div>

          {/* Optional Task Notes */}
          {hasNotes && task.notes && (
            <div className="mt-2 rounded-xl border border-white/[0.06] bg-white/[0.025] px-2.5 py-1.5">
              <div className="flex items-start gap-1.5">
                <FileText className="mt-0.5 h-3 w-3 shrink-0 text-[#6B7280]" />
                <p
                  className={`min-w-0 flex-1 whitespace-pre-line break-words text-xs leading-relaxed text-[#9CA3AF] ${
                    !notesExpanded ? 'line-clamp-2' : ''
                  }`}
                >
                  {task.notes}
                </p>
              </div>
              {isLongNotes && (
                <button
                  type="button"
                  onClick={() => setNotesExpanded((prev) => !prev)}
                  className="mt-1 pl-[18px] text-[10px] font-medium text-[#60A5FA] transition hover:text-sky-300"
                >
                  {notesExpanded ? 'Show less' : 'Show more'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Deadline Chip + Jobdesc Link Chip + Edit/Delete Controls */}
      <div
        className={`flex items-center justify-between gap-2 ${
          dragProps ? 'pl-12' : 'pl-8'
        }`}
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {deadlineMeta && (
            <button
              type="button"
              onClick={() => onEdit(task)}
              title={`Deadline: ${task.deadline} (klik untuk ubah)`}
              aria-label={`Deadline ${deadlineMeta.label}. Click to edit task.`}
              className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition hover:brightness-110 ${deadlinePillClass}`}
            >
              {deadlineMeta.urgency === 'overdue' ? (
                <AlertCircle className="h-3 w-3 shrink-0" strokeWidth={2} />
              ) : (
                <Calendar className="h-3 w-3 shrink-0" strokeWidth={1.9} />
              )}
              <span>{deadlineMeta.label}</span>
            </button>
          )}

          {hasSafeJobdesc && task.jobdescUrl && (
            <a
              href={task.jobdescUrl}
              draggable={false}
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
          )}

          {!deadlineMeta && !(hasSafeJobdesc && task.jobdescUrl) && (
            <button
              type="button"
              onClick={() => onEdit(task)}
              className="inline-flex items-center gap-1.5 text-[11px] text-[#6B7280] transition hover:text-[#9CA3AF]"
            >
              <Link2 className="h-3 w-3" />
              <span>{compact ? 'Add details' : 'Add link, deadline, or notes'}</span>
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
