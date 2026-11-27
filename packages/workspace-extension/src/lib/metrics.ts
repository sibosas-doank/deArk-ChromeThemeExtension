import type { TaskFilter, TaskItem } from '../types/workspace';
import { extractDomain } from './urlUtils';

export interface TaskMetrics {
  total: number;
  onProgress: number;
  done: number;
  progress: number;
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
  let onProgress = 0;
  let done = 0;

  for (const task of tasks) {
    if (task.status === 'done') {
      done += 1;
    } else {
      onProgress += 1;
    }
  }

  return {
    total,
    onProgress,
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
    const domainMatch = task.jobdescUrl
      ? extractDomain(task.jobdescUrl).toLowerCase().includes(normalizedQuery) ||
        task.jobdescUrl.toLowerCase().includes(normalizedQuery)
      : false;

    return titleMatch || domainMatch;
  });
}
