import type { TaskStatus } from '../types/workspace';

export type DeadlineUrgency = 'overdue' | 'today' | 'soon' | 'upcoming' | 'done';

export interface DeadlineMeta {
  urgency: DeadlineUrgency;
  label: string;
  shortDate: string;
  daysDiff: number;
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseLocalDateParts(
  value: string
): { year: number; month: number; day: number } | null {
  const match = DATE_PATTERN.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const probe = new Date(year, month - 1, day);
  if (
    probe.getFullYear() !== year ||
    probe.getMonth() !== month - 1 ||
    probe.getDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

export function isValidDeadline(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  return parseLocalDateParts(value.trim()) !== null;
}

export function validateOptionalDeadline(
  raw?: string
): { ok: true; deadline?: string } | { ok: false; error: string } {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    return { ok: true, deadline: undefined };
  }
  if (!isValidDeadline(trimmed)) {
    return { ok: false, error: 'Format deadline tidak valid (gunakan YYYY-MM-DD).' };
  }
  return { ok: true, deadline: trimmed };
}

export function formatDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getRelativeDateInputValue(
  offsetDays: number,
  now: Date = new Date()
): string {
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  return formatDateInputValue(target);
}

export function getDeadlineMeta(
  deadline: string,
  status: TaskStatus,
  now: Date = new Date()
): DeadlineMeta | null {
  const parts = parseLocalDateParts(deadline);
  if (!parts) return null;

  const targetDate = new Date(parts.year, parts.month - 1, parts.day);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msPerDay = 86_400_000;
  const daysDiff = Math.round((targetDate.getTime() - todayStart.getTime()) / msPerDay);

  const includeYear = parts.year !== now.getFullYear();
  const shortDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    ...(includeYear ? { year: 'numeric' } : {}),
  }).format(targetDate);

  if (status === 'done') {
    return {
      urgency: 'done',
      label: shortDate,
      shortDate,
      daysDiff,
    };
  }

  if (daysDiff < 0) {
    return {
      urgency: 'overdue',
      label: `Overdue · ${shortDate}`,
      shortDate,
      daysDiff,
    };
  }

  if (daysDiff === 0) {
    return {
      urgency: 'today',
      label: 'Due Today',
      shortDate,
      daysDiff,
    };
  }

  if (daysDiff === 1) {
    return {
      urgency: 'soon',
      label: 'Tomorrow',
      shortDate,
      daysDiff,
    };
  }

  if (daysDiff <= 3) {
    return {
      urgency: 'soon',
      label: shortDate,
      shortDate,
      daysDiff,
    };
  }

  return {
    urgency: 'upcoming',
    label: shortDate,
    shortDate,
    daysDiff,
  };
}
