import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_BOOKMARK_GROUPS,
  DEFAULT_PREFERENCES,
  DEFAULT_QUICK_LINKS,
  loadWorkspaceData,
  saveWorkspaceData,
  subscribeWorkspaceChanges,
} from './storage';
import type { BookmarkGroup, TaskItem } from '../types/workspace';

function createMockChrome(initialStore: Record<string, unknown> = {}) {
  const store: Record<string, unknown> = { ...initialStore };
  const listeners = new Set<
    (changes: Record<string, chrome.storage.StorageChange>, area: string) => void
  >();

  return {
    store,
    mockChrome: {
      storage: {
        local: {
          get: vi.fn(async (keys: string[]) => {
            const out: Record<string, unknown> = {};
            for (const k of keys) {
              if (k in store) out[k] = store[k];
            }
            return out;
          }),
          set: vi.fn(async (items: Record<string, unknown>) => {
            const changes: Record<string, chrome.storage.StorageChange> = {};
            for (const [k, v] of Object.entries(items)) {
              changes[k] = { oldValue: store[k], newValue: v };
              store[k] = v;
            }
            listeners.forEach((fn) => fn(changes, 'local'));
          }),
        },
        onChanged: {
          addListener: vi.fn((fn) => listeners.add(fn)),
          removeListener: vi.fn((fn) => listeners.delete(fn)),
        },
      },
    },
  };
}

describe('storage adapter with mocked chrome.storage.local', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('seeds defaults including bookmarkGroups on first load and persists updates', async () => {
    const { mockChrome } = createMockChrome();
    vi.stubGlobal('chrome', mockChrome);

    const initial = await loadWorkspaceData();
    expect(initial.tasks.length).toBeGreaterThan(0);
    expect(initial.bookmarkGroups).toEqual(DEFAULT_BOOKMARK_GROUPS);
    expect(initial.quickLinks).toEqual(DEFAULT_QUICK_LINKS);
    expect(initial.preferences).toEqual(DEFAULT_PREFERENCES);

    const onChange = vi.fn();
    const unsubscribe = subscribeWorkspaceChanges(onChange);

    const newTask: TaskItem = {
      id: 't-100',
      title: 'Verify MV3 Sync',
      jobdescUrl: 'https://github.com',
      notes: 'Cek sinkronisasi New Tab dan Side Panel',
      deadline: '2026-12-10',
      status: 'in_progress',
      createdAt: 1000,
      updatedAt: 1000,
    };

    const customGroups: BookmarkGroup[] = [
      { id: 'grp-kerjaan', name: 'Kerjaan Utama', collapsed: false },
      { id: 'grp-belajar', name: 'Belajar', collapsed: false },
    ];

    await saveWorkspaceData({ tasks: [newTask], bookmarkGroups: customGroups });
    expect(onChange).toHaveBeenCalledWith({
      tasks: [newTask],
      bookmarkGroups: customGroups,
    });

    const reloaded = await loadWorkspaceData();
    expect(reloaded.tasks).toEqual([newTask]);
    expect(reloaded.bookmarkGroups).toEqual(customGroups);

    unsubscribe();
    expect(mockChrome.storage.onChanged.removeListener).toHaveBeenCalled();
  });

  it('migrates legacy quickLinks without groupId into the default group', async () => {
    const { mockChrome } = createMockChrome({
      tasks: [],
      quickLinks: [{ id: 'old-1', label: 'Jira', url: 'https://jira.atlassian.net' }],
      preferences: DEFAULT_PREFERENCES,
    });
    vi.stubGlobal('chrome', mockChrome);

    const loaded = await loadWorkspaceData();
    expect(loaded.bookmarkGroups).toEqual(DEFAULT_BOOKMARK_GROUPS);
    expect(loaded.quickLinks[0].groupId).toBe(DEFAULT_BOOKMARK_GROUPS[0].id);
  });

  it('sanitizes unsafe protocols when loading tampered storage data', async () => {
    const { mockChrome } = createMockChrome({
      tasks: [
        {
          id: 'bad-task',
          title: 'Suspicious task',
          jobdescUrl: 'javascript:alert(1)',
          status: 'in_progress',
          createdAt: 1000,
          updatedAt: 1000,
        },
      ],
      bookmarkGroups: DEFAULT_BOOKMARK_GROUPS,
      quickLinks: [
        { id: 'bad-link', label: 'XSS', url: 'javascript:alert(1)', groupId: 'grp-kerjaan' },
        { id: 'good-link', label: 'GitHub', url: 'https://github.com', groupId: 'grp-kerjaan' },
      ],
      preferences: DEFAULT_PREFERENCES,
    });
    vi.stubGlobal('chrome', mockChrome);

    const loaded = await loadWorkspaceData();
    expect(loaded.tasks[0].jobdescUrl).toBeUndefined();
    expect(loaded.quickLinks).toHaveLength(1);
    expect(loaded.quickLinks[0].id).toBe('good-link');
  });

  it('migrates legacy on_progress task status and activeFilter to in_progress', async () => {
    const { mockChrome } = createMockChrome({
      tasks: [
        {
          id: 'legacy-1',
          title: 'Legacy active task',
          status: 'on_progress',
          createdAt: 1000,
          updatedAt: 1000,
        },
        {
          id: 'legacy-2',
          title: 'Unknown status task',
          status: 'unexpected',
          createdAt: 2000,
          updatedAt: 2000,
        },
      ],
      bookmarkGroups: DEFAULT_BOOKMARK_GROUPS,
      quickLinks: DEFAULT_QUICK_LINKS,
      preferences: {
        ...DEFAULT_PREFERENCES,
        activeFilter: 'on_progress',
      },
    });
    vi.stubGlobal('chrome', mockChrome);

    const loaded = await loadWorkspaceData();
    expect(loaded.tasks[0].status).toBe('in_progress');
    expect(loaded.tasks[1].status).toBe('not_started');
    expect(loaded.preferences.activeFilter).toBe('in_progress');
  });

  it('sanitizes invalid deadline and blank notes when loading from storage', async () => {
    const { mockChrome } = createMockChrome({
      tasks: [
        {
          id: 't-notes',
          title: 'Task with bad metadata',
          notes: '   ',
          deadline: '2026-02-31',
          status: 'not_started',
          createdAt: 1000,
          updatedAt: 1000,
        },
        {
          id: 't-valid',
          title: 'Task with valid metadata',
          notes: '  Siapkan deck presentasi  ',
          deadline: '2026-12-01',
          status: 'in_progress',
          createdAt: 2000,
          updatedAt: 2000,
        },
      ],
      bookmarkGroups: DEFAULT_BOOKMARK_GROUPS,
      quickLinks: DEFAULT_QUICK_LINKS,
      preferences: DEFAULT_PREFERENCES,
    });
    vi.stubGlobal('chrome', mockChrome);

    const loaded = await loadWorkspaceData();
    expect(loaded.tasks[0].notes).toBeUndefined();
    expect(loaded.tasks[0].deadline).toBeUndefined();
    expect(loaded.tasks[1].notes).toBe('Siapkan deck presentasi');
    expect(loaded.tasks[1].deadline).toBe('2026-12-01');
  });
});
