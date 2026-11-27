import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Link2, X } from 'lucide-react';
import type { ActionResult } from '../hooks/useWorkspaceStore';
import type { TaskItem } from '../types/workspace';

interface CommandDockProps {
  compact?: boolean;
  onAddTask: (title: string, jobdescUrl?: string) => ActionResult<TaskItem>;
}

export const CommandDock: React.FC<CommandDockProps> = ({
  compact = false,
  onAddTask,
}) => {
  const [title, setTitle] = useState('');
  const [jobdescUrl, setJobdescUrl] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);

  // Cmd/Ctrl + K focuses Command Dock input globally
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        titleInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        if (
          document.activeElement === titleInputRef.current ||
          document.activeElement === urlInputRef.current
        ) {
          (document.activeElement as HTMLElement).blur();
          setError(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onAddTask(title, jobdescUrl);
    if (!res.ok) {
      setError(res.error ?? 'Gagal menambahkan tugas.');
      if (res.error?.toLowerCase().includes('url') || res.error?.toLowerCase().includes('protokol')) {
        setShowUrlInput(true);
      }
      return;
    }
    setTitle('');
    setJobdescUrl('');
    setError(null);
    setShowUrlInput(false);
  };

  const toggleUrlField = () => {
    setShowUrlInput((prev) => {
      const next = !prev;
      if (next) {
        requestAnimationFrame(() => urlInputRef.current?.focus());
      }
      return next;
    });
    setError(null);
  };

  return (
    <div
      className={
        compact
          ? 'w-full'
          : 'pointer-events-none sticky bottom-5 z-20 mx-auto flex w-full max-w-2xl justify-center px-4'
      }
    >
      <form
        onSubmit={handleSubmit}
        className={`command-dock pointer-events-auto w-full rounded-2xl transition-all duration-200 ease-spatial ${
          compact ? 'p-2.5' : 'p-2.5 sm:p-3'
        }`}
      >
        {/* Expandable Jobdesc URL Input Row */}
        {(showUrlInput || jobdescUrl.length > 0) && (
          <div className="mb-2 flex items-center gap-2 rounded-xl bg-black/35 px-3 py-2 ring-1 ring-white/10">
            <Link2 className="h-3.5 w-3.5 shrink-0 text-[#60A5FA]" strokeWidth={2} />
            <input
              ref={urlInputRef}
              type="text"
              value={jobdescUrl}
              onChange={(e) => {
                setJobdescUrl(e.target.value);
                setError(null);
              }}
              aria-label="Jobdesc URL"
              placeholder="Paste Jobdesc URL (e.g. notion.so/spec, jira.atlassian.net/browse/...)"
              className="w-full bg-transparent text-xs text-[#F4F5F7] placeholder-white/45 focus:outline-none"
            />
            {jobdescUrl && (
              <button
                type="button"
                onClick={() => {
                  setJobdescUrl('');
                  setError(null);
                }}
                aria-label="Clear jobdesc URL"
                className="rounded p-0.5 text-white/50 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Primary Quick-Add Row */}
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 p-1.5">
            <img
              src="./logos/logo-putih.png"
              alt="deArk"
              className="h-full w-full object-contain opacity-90"
            />
          </div>

          <input
            ref={titleInputRef}
            type="text"
            value={title}
            maxLength={160}
            onChange={(e) => {
              setTitle(e.target.value);
              setError(null);
            }}
            aria-label="New task title"
            placeholder="What do you want to do?"
            className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder-white/60 focus:outline-none"
          />

          {!compact && (
            <kbd className="hidden select-none rounded-md border border-white/15 bg-black/25 px-1.5 py-0.5 text-[10px] font-medium text-white/65 sm:inline-block">
              Ctrl K
            </kbd>
          )}

          {/* Toggle Jobdesc URL Button */}
          <button
            type="button"
            onClick={toggleUrlField}
            aria-label="Toggle Jobdesc URL input"
            aria-expanded={showUrlInput}
            title="Attach Jobdesc URL"
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition ${
              showUrlInput || jobdescUrl
                ? 'border-blue-400/50 bg-blue-500/25 text-sky-200'
                : 'border-white/10 bg-white/10 text-white/75 hover:bg-white/20 hover:text-white'
            }`}
          >
            <Link2 className="h-4 w-4" strokeWidth={1.85} />
          </button>

          {/* Submit Task Button */}
          <button
            type="submit"
            disabled={!title.trim()}
            aria-label="Add task"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#131417] shadow-sm transition hover:bg-sky-100 disabled:cursor-not-allowed disabled:bg-white/20 disabled:text-white/40"
          >
            <ArrowUp className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </div>

        {/* Inline Validation Feedback */}
        {error && (
          <p
            role="alert"
            className="mt-2 rounded-lg bg-red-500/20 px-2.5 py-1.5 text-xs text-red-200 ring-1 ring-red-400/30"
          >
            {error}
          </p>
        )}
      </form>
    </div>
  );
};
