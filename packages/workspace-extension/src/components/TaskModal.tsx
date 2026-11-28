import React, { useEffect, useState } from 'react';
import { Calendar, Check, FileText, Link2, X } from 'lucide-react';
import type { TaskItem, TaskStatus } from '../types/workspace';
import type { ActionResult, UpdateTaskInput } from '../hooks/useWorkspaceStore';
import { getRelativeDateInputValue } from '../lib/deadlineUtils';

interface TaskModalProps {
  task: TaskItem | null;
  onClose: () => void;
  onSave: (id: string, updates: UpdateTaskInput) => ActionResult<TaskItem>;
}

export const TaskModal: React.FC<TaskModalProps> = ({ task, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [jobdescUrl, setJobdescUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [deadline, setDeadline] = useState('');
  const [status, setStatus] = useState<TaskStatus>('not_started');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setJobdescUrl(task.jobdescUrl ?? '');
      setNotes(task.notes ?? '');
      setDeadline(task.deadline ?? '');
      setStatus(task.status);
      setError(null);
    }
  }, [task]);

  useEffect(() => {
    if (!task) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [task, onClose]);

  if (!task) return null;

  const quickDeadlines = [
    { label: 'Today', value: getRelativeDateInputValue(0) },
    { label: 'Tomorrow', value: getRelativeDateInputValue(1) },
    { label: '+3d', value: getRelativeDateInputValue(3) },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onSave(task.id, { title, jobdescUrl, notes, deadline, status });
    if (!res.ok) {
      setError(res.error ?? 'Gagal menyimpan perubahan.');
      return;
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-task-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="custom-scroll max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-white/15 bg-[#1B1D22]/95 p-5 shadow-2xl backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="edit-task-modal-title" className="text-base font-semibold text-[#F4F5F7]">
            Edit Task
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit task modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9CA3AF] transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Title Input */}
          <div>
            <label
              htmlFor="edit-task-title"
              className="mb-1.5 block text-xs font-medium text-[#9CA3AF]"
            >
              Task Title
            </label>
            <input
              id="edit-task-title"
              type="text"
              value={title}
              maxLength={160}
              autoFocus
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              placeholder="What needs to be done?"
              className="w-full rounded-xl border border-white/10 bg-[#131417] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder-[#6B7280] focus:border-blue-400/50 focus:outline-none"
            />
          </div>

          {/* Notes Input */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="edit-task-notes"
                className="flex items-center gap-1.5 text-xs font-medium text-[#9CA3AF]"
              >
                <FileText className="h-3.5 w-3.5 text-[#CBD5E1]" />
                <span>Catatan (optional)</span>
              </label>
              <span className="tabular-nums text-[10px] text-[#6B7280]">
                {notes.length}/1000
              </span>
            </div>
            <textarea
              id="edit-task-notes"
              rows={3}
              value={notes}
              maxLength={1000}
              onChange={(e) => {
                setNotes(e.target.value);
                setError(null);
              }}
              placeholder="Tambahkan catatan, langkah kerja, atau detail penting..."
              className="custom-scroll w-full resize-y rounded-xl border border-white/10 bg-[#131417] px-3.5 py-2.5 text-sm leading-relaxed text-[#F4F5F7] placeholder-[#6B7280] focus:border-blue-400/50 focus:outline-none"
            />
          </div>

          {/* Deadline Input */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="edit-task-deadline"
                className="flex items-center gap-1.5 text-xs font-medium text-[#9CA3AF]"
              >
                <Calendar className="h-3.5 w-3.5 text-[#FBBF24]" />
                <span>Deadline (optional)</span>
              </label>
              <div className="flex items-center gap-1">
                {quickDeadlines.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setDeadline(preset.value);
                      setError(null);
                    }}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-medium transition ${
                      deadline === preset.value
                        ? 'bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/40'
                        : 'bg-white/[0.06] text-[#9CA3AF] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
                {deadline && (
                  <button
                    type="button"
                    onClick={() => {
                      setDeadline('');
                      setError(null);
                    }}
                    aria-label="Clear deadline"
                    className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-[#9CA3AF] transition hover:bg-red-500/20 hover:text-red-300"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
            <input
              id="edit-task-deadline"
              type="date"
              value={deadline}
              onChange={(e) => {
                setDeadline(e.target.value);
                setError(null);
              }}
              className="w-full rounded-xl border border-white/10 bg-[#131417] px-3.5 py-2.5 text-sm text-[#F4F5F7] focus:border-blue-400/50 focus:outline-none"
            />
          </div>

          {/* Jobdesc URL Input */}
          <div>
            <label
              htmlFor="edit-task-url"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#9CA3AF]"
            >
              <Link2 className="h-3.5 w-3.5 text-[#60A5FA]" />
              <span>Jobdesc URL (optional)</span>
            </label>
            <input
              id="edit-task-url"
              type="text"
              value={jobdescUrl}
              onChange={(e) => {
                setJobdescUrl(e.target.value);
                setError(null);
              }}
              placeholder="notion.so/jobdesc-sprint atau https://jira.atlassian.net/..."
              className="w-full rounded-xl border border-white/10 bg-[#131417] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder-[#6B7280] focus:border-blue-400/50 focus:outline-none"
            />
          </div>

          {/* Status Selector */}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-[#9CA3AF]">
              Status
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setStatus('not_started')}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium transition ${
                  status === 'not_started'
                    ? 'border-[var(--status-not-started-border)] bg-[var(--status-not-started-bg)] text-[var(--status-not-started-text)]'
                    : 'border-white/10 bg-[#131417] text-[#9CA3AF] hover:text-white'
                }`}
              >
                <span className="h-2 w-2 rounded-full border border-current" />
                <span>Not Started</span>
              </button>

              <button
                type="button"
                onClick={() => setStatus('in_progress')}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium transition ${
                  status === 'in_progress'
                    ? 'border-[var(--status-progress-border)] bg-[var(--status-progress-bg)] text-[var(--status-progress-text)]'
                    : 'border-white/10 bg-[#131417] text-[#9CA3AF] hover:text-white'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-[#60A5FA]" />
                <span>In Progress</span>
              </button>

              <button
                type="button"
                onClick={() => setStatus('done')}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium transition ${
                  status === 'done'
                    ? 'border-[var(--status-done-border)] bg-[var(--status-done-bg)] text-[var(--status-done-text)]'
                    : 'border-white/10 bg-[#131417] text-[#9CA3AF] hover:text-white'
                }`}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                <span>Done</span>
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-500/30 bg-[var(--danger-bg)] px-3 py-2 text-xs text-[var(--danger-text)]"
            >
              {error}
            </p>
          )}

          <div className="mt-1 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-medium text-[#9CA3AF] transition hover:bg-white/10 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-500/90 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-500"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
