import { describe, expect, it } from 'vitest';
import type { TaskItem } from '../types/workspace';
import { calculateProgress, filterTasks, getTaskMetrics } from './metrics';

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
    status: 'on_progress',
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
];

describe('metrics', () => {
  it('returns 0% for empty task list', () => {
    expect(calculateProgress([])).toBe(0);
    expect(getTaskMetrics([])).toEqual({
      total: 0,
      onProgress: 0,
      done: 0,
      progress: 0,
    });
  });

  it('rounds progress percentage accurately', () => {
    expect(calculateProgress(sampleTasks)).toBe(67);
    expect(getTaskMetrics(sampleTasks)).toEqual({
      total: 3,
      onProgress: 1,
      done: 2,
      progress: 67,
    });
  });

  it('filters by status and search query (title and jobdesc domain)', () => {
    expect(filterTasks(sampleTasks, 'on_progress', '')).toHaveLength(1);
    expect(filterTasks(sampleTasks, 'done', '')).toHaveLength(2);
    expect(filterTasks(sampleTasks, 'all', 'atlassian')).toHaveLength(1);
    expect(filterTasks(sampleTasks, 'all', 'sidebar')).toHaveLength(1);
    expect(filterTasks(sampleTasks, 'done', 'figma')).toHaveLength(1);
    expect(filterTasks(sampleTasks, 'on_progress', 'figma')).toHaveLength(0);
  });
});
