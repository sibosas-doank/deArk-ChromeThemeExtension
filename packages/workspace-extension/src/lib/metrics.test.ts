import { describe, expect, it } from 'vitest';
import type { TaskItem } from '../types/workspace';
import {
  calculateProgress,
  filterTasks,
  getNextTaskStatus,
  getTaskMetrics,
  reorderTasks,
} from './metrics';

const sampleTasks: TaskItem[] = [
  {
    id: '1',
    title: 'Design frosted sidebar',
    jobdescUrl: 'https://www.figma.com/file/abc',
    status: 'done',
    createdAt: 1000,
    updatedAt: 1000,
  },
  {
    id: '2',
    title: 'Build API integration',
    jobdescUrl: 'https://company.atlassian.net/browse/FE-9',
    status: 'in_progress',
    createdAt: 2000,
    updatedAt: 2000,
  },
  {
    id: '3',
    title: 'Write onboarding doc',
    jobdescUrl: 'https://notion.so/onboarding',
    status: 'done',
    createdAt: 3000,
    updatedAt: 3000,
  },
  {
    id: '4',
    title: 'Draft release notes',
    jobdescUrl: 'https://linear.app/release',
    notes: 'Include migration summary for v1.2',
    deadline: '2026-12-05',
    status: 'not_started',
    createdAt: 4000,
    updatedAt: 4000,
  },
];

describe('metrics', () => {
  it('returns 0% for empty task list', () => {
    expect(calculateProgress([])).toBe(0);
    expect(getTaskMetrics([])).toEqual({
      total: 0,
      notStarted: 0,
      inProgress: 0,
      done: 0,
      progress: 0,
    });
  });

  it('rounds progress percentage and counts all three statuses accurately', () => {
    expect(calculateProgress(sampleTasks)).toBe(50);
    expect(getTaskMetrics(sampleTasks)).toEqual({
      total: 4,
      notStarted: 1,
      inProgress: 1,
      done: 2,
      progress: 50,
    });
  });

  it('cycles task status in order: not_started -> in_progress -> done -> not_started', () => {
    expect(getNextTaskStatus('not_started')).toBe('in_progress');
    expect(getNextTaskStatus('in_progress')).toBe('done');
    expect(getNextTaskStatus('done')).toBe('not_started');
  });

  it('filters by status and search query (title, notes, deadline, and jobdesc domain)', () => {
    expect(filterTasks(sampleTasks, 'not_started', '')).toHaveLength(1);
    expect(filterTasks(sampleTasks, 'in_progress', '')).toHaveLength(1);
    expect(filterTasks(sampleTasks, 'done', '')).toHaveLength(2);
    expect(filterTasks(sampleTasks, 'all', 'atlassian')).toHaveLength(1);
    expect(filterTasks(sampleTasks, 'all', 'sidebar')).toHaveLength(1);
    expect(filterTasks(sampleTasks, 'all', 'migration')).toHaveLength(1);
    expect(filterTasks(sampleTasks, 'all', '2026-12-05')).toHaveLength(1);
    expect(filterTasks(sampleTasks, 'not_started', 'linear')).toHaveLength(1);
    expect(filterTasks(sampleTasks, 'done', 'figma')).toHaveLength(1);
    expect(filterTasks(sampleTasks, 'in_progress', 'figma')).toHaveLength(0);
  });

  it('reorders tasks forward and backward without mutating the original array', () => {
    const movedForward = reorderTasks(sampleTasks, '1', '3');
    expect(movedForward.map((t) => t.id)).toEqual(['2', '3', '1', '4']);
    expect(sampleTasks.map((t) => t.id)).toEqual(['1', '2', '3', '4']);

    const movedBackward = reorderTasks(sampleTasks, '4', '2');
    expect(movedBackward.map((t) => t.id)).toEqual(['1', '4', '2', '3']);
  });

  it('returns the same reference when reordering with same or unknown ids', () => {
    expect(reorderTasks(sampleTasks, '2', '2')).toBe(sampleTasks);
    expect(reorderTasks(sampleTasks, 'missing', '2')).toBe(sampleTasks);
    expect(reorderTasks(sampleTasks, '2', 'missing')).toBe(sampleTasks);
  });
});
