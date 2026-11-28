import type { TaskFilter, TaskItem, TaskStatus } from '../types/workspace';
import { extractDomain } from './urlUtils';

export interface TaskMetrics {
  total: number;
  notStarted: number;
  inProgress: number;
  done: number;
  progress: number;
}

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  done: 'Done',
};

export function getNextTaskStatus(status: TaskStatus): TaskStatus {
  if (status === 'not_started') return 'in_progress';
  if (status === 'in_progress') return 'done';
  return 'not_started';
}

/**
 * Calculates completion percentage using the PRD formula:
 * totalTasks === 0 ? 0 : Math.round((doneTasks / totalTasks) * 100)
 */
export function calculateProgress(tasks: TaskItem[]): number {
  const totalTasks = tasks.length;
  if (totalTasks === 0) return 0;
  const doneTasks = tasks.filter((task) => task.status === 'done').length;
  return Math.round((doneTasks / totalTasks) * 100);
}

export function getTaskMetrics(tasks: TaskItem[]): TaskMetrics {
  const total = tasks.length;
  let notStarted = 0;
  let inProgress = 0;
  let done = 0;

  for (const task of tasks) {
    if (task.status === 'done') {
      done += 1;
    } else if (task.status === 'in_progress') {
      inProgress += 1;
    } else {
      notStarted += 1;
    }
  }

  return {
    total,
    notStarted,
    inProgress,
    done,
    progress: total === 0 ? 0 : Math.round((done / total) * 100),
  };
}

export function filterTasks(
  tasks: TaskItem[],
  filter: TaskFilter,
  searchQuery: string
): TaskItem[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return tasks.filter((task) => {
    if (filter !== 'all' && task.status !== filter) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const titleMatch = task.title.toLowerCase().includes(normalizedQuery);
    const notesMatch = task.notes
      ? task.notes.toLowerCase().includes(normalizedQuery)
      : false;
    const deadlineMatch = task.deadline
      ? task.deadline.toLowerCase().includes(normalizedQuery)
      : false;
    const domainMatch = task.jobdescUrl
      ? extractDomain(task.jobdescUrl).toLowerCase().includes(normalizedQuery) ||
        task.jobdescUrl.toLowerCase().includes(normalizedQuery)
      : false;

    return titleMatch || notesMatch || deadlineMatch || domainMatch;
  });
}

/**
 * Reorders a task list by moving `sourceId` to the position of `targetId`.
 * Works seamlessly both on unfiltered lists and when dragging between items
 * in a filtered view (preserving relative positions of hidden tasks).
 */
export function reorderTasks(
  tasks: TaskItem[],
  sourceId: string,
  targetId: string
): TaskItem[] {
  if (sourceId === targetId) return tasks;

  const sourceIndex = tasks.findIndex((task) => task.id === sourceId);
  const targetIndex = tasks.findIndex((task) => task.id === targetId);
  if (sourceIndex === -1 || targetIndex === -1) return tasks;

  const next = [...tasks];
  const [moved] = next.splice(sourceIndex, 1);
  next.splice(targetIndex, 0, moved);
  return next;
}
