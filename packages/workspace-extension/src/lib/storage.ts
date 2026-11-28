import type {
  BookmarkGroup,
  QuickLink,
  StorageSchema,
  TaskFilter,
  TaskItem,
  TaskStatus,
  WorkspacePreferences,
} from '../types/workspace';
import { isSafeHttpUrl } from './urlUtils';
import { getRelativeDateInputValue, isValidDeadline } from './deadlineUtils';

const LOCAL_STORAGE_KEY = 'deark_workspace_state_v1';
const MAX_TASK_NOTES_LENGTH = 1000;

export const DEFAULT_PREFERENCES: WorkspacePreferences = {
  workspaceTitle: 'Daily Workspace',
  sidebarCollapsed: false,
  activeFilter: 'all',
};

export const DEFAULT_BOOKMARK_GROUPS: BookmarkGroup[] = [
  { id: 'grp-kerjaan', name: 'Kerjaan', collapsed: false },
];

export const DEFAULT_QUICK_LINKS: QuickLink[] = [
  {
    id: 'ql-github',
    label: 'GitHub',
    url: 'https://github.com',
    iconKey: 'auto',
    groupId: 'grp-kerjaan',
  },
  {
    id: 'ql-notion',
    label: 'Notion',
    url: 'https://www.notion.so',
    iconKey: 'auto',
    groupId: 'grp-kerjaan',
  },
  {
    id: 'ql-linear',
    label: 'Linear',
    url: 'https://linear.app',
    iconKey: 'auto',
    groupId: 'grp-kerjaan',
  },
  {
    id: 'ql-slack',
    label: 'Slack',
    url: 'https://app.slack.com',
    iconKey: 'auto',
    groupId: 'grp-kerjaan',
  },
];

export function createInitialTasks(): TaskItem[] {
  const now = Date.now();
  return [
    {
      id: 'seed-task-1',
      title: 'Review Frontend Architecture & Component Spec',
      jobdescUrl: 'https://www.notion.so',
      notes: 'Cek ulang struktur folder komponen dan pastikan token warna konsisten.',
      deadline: getRelativeDateInputValue(2),
      status: 'not_started',
      createdAt: now - 3600_000 * 3,
      updatedAt: now - 3600_000 * 2,
    },
    {
      id: 'seed-task-2',
      title: 'Implement OAuth Callback & Session Guard PR',
      jobdescUrl: 'https://github.com',
      notes: 'Validasi redirect URI dan uji refresh token untuk sesi expired.',
      deadline: getRelativeDateInputValue(0),
      status: 'in_progress',
      createdAt: now - 3600_000 * 2,
      updatedAt: now - 3600_000,
    },
    {
      id: 'seed-task-3',
      title: 'Finalize Sprint Design Tokens & QA Checklist',
      jobdescUrl: 'https://linear.app',
      deadline: getRelativeDateInputValue(-1),
      status: 'done',
      createdAt: now - 3600_000 * 5,
      updatedAt: now - 1800_000,
    },
  ];
}

export function getDefaultStorageData(): StorageSchema {
  return {
    tasks: createInitialTasks(),
    bookmarkGroups: DEFAULT_BOOKMARK_GROUPS.map((g) => ({ ...g })),
    quickLinks: DEFAULT_QUICK_LINKS.map((l) => ({ ...l })),
    preferences: { ...DEFAULT_PREFERENCES },
  };
}

function normalizeTaskStatus(rawStatus: unknown): TaskStatus {
  if (rawStatus === 'done') return 'done';
  if (rawStatus === 'in_progress' || rawStatus === 'on_progress') {
    return 'in_progress';
  }
  return 'not_started';
}

function normalizeTaskFilter(rawFilter: unknown): TaskFilter {
  if (rawFilter === 'all' || rawFilter === 'not_started' || rawFilter === 'done') {
    return rawFilter;
  }
  if (rawFilter === 'in_progress' || rawFilter === 'on_progress') {
    return 'in_progress';
  }
  return 'all';
}

function normalizePreferences(
  rawPreferences?: Partial<WorkspacePreferences>
): WorkspacePreferences {
  const merged = {
    ...DEFAULT_PREFERENCES,
    ...(rawPreferences ?? {}),
  };
  return {
    ...merged,
    activeFilter: normalizeTaskFilter(merged.activeFilter),
  };
}

function sanitizeNotes(rawNotes: unknown): string | undefined {
  if (typeof rawNotes !== 'string') return undefined;
  const trimmed = rawNotes.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, MAX_TASK_NOTES_LENGTH);
}

/**
 * Defense-in-depth sanitizer for persisted tasks & quickLinks loaded from storage.
 * Strips unsafe URLs if storage was tampered with or corrupted externally,
 * and migrates legacy status values (e.g. 'on_progress' -> 'in_progress').
 */
function sanitizeTasks(rawTasks: unknown): TaskItem[] {
  if (!Array.isArray(rawTasks)) return [];
  return (rawTasks as TaskItem[]).map((task) => ({
    ...task,
    status: normalizeTaskStatus(task.status),
    jobdescUrl: isSafeHttpUrl(task.jobdescUrl) ? task.jobdescUrl : undefined,
    notes: sanitizeNotes(task.notes),
    deadline: isValidDeadline(task.deadline) ? task.deadline.trim() : undefined,
  }));
}

/**
 * Ensures legacy stored quickLinks (without groupId) are smoothly attached
 * to the default group when bookmarkGroups was not yet present,
 * and drops links with unsafe protocols.
 */
function normalizeBookmarkState(
  rawGroups: unknown,
  rawLinks: unknown
): { bookmarkGroups: BookmarkGroup[]; quickLinks: QuickLink[] } {
  const hasStoredGroups = Array.isArray(rawGroups);
  const bookmarkGroups: BookmarkGroup[] = hasStoredGroups
    ? (rawGroups as BookmarkGroup[])
    : DEFAULT_BOOKMARK_GROUPS.map((g) => ({ ...g }));

  const links: QuickLink[] = Array.isArray(rawLinks)
    ? (rawLinks as QuickLink[]).filter((link) => isSafeHttpUrl(link?.url))
    : DEFAULT_QUICK_LINKS.map((l) => ({ ...l }));

  if (!hasStoredGroups && bookmarkGroups.length > 0) {
    const defaultGroupId = bookmarkGroups[0].id;
    return {
      bookmarkGroups,
      quickLinks: links.map((link) =>
        link.groupId ? link : { ...link, groupId: defaultGroupId }
      ),
    };
  }

  return { bookmarkGroups, quickLinks: links };
}

function isChromeStorageAvailable(): boolean {
  return (
    typeof chrome !== 'undefined' &&
    typeof chrome.storage !== 'undefined' &&
    typeof chrome.storage.local !== 'undefined'
  );
}

function readLocalFallback(): StorageSchema | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StorageSchema>;
    const { bookmarkGroups, quickLinks } = normalizeBookmarkState(
      parsed.bookmarkGroups,
      parsed.quickLinks
    );
    return {
      tasks: sanitizeTasks(parsed.tasks),
      bookmarkGroups,
      quickLinks,
      preferences: normalizePreferences(parsed.preferences),
    };
  } catch {
    return null;
  }
}

function writeLocalFallback(data: StorageSchema): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in fallback mode
  }
}

export async function loadWorkspaceData(): Promise<StorageSchema> {
  if (isChromeStorageAvailable()) {
    const stored = await chrome.storage.local.get([
      'tasks',
      'bookmarkGroups',
      'quickLinks',
      'preferences',
    ]);

    const isUninitialized =
      stored.tasks === undefined &&
      stored.bookmarkGroups === undefined &&
      stored.quickLinks === undefined &&
      stored.preferences === undefined;

    if (isUninitialized) {
      const defaults = getDefaultStorageData();
      await chrome.storage.local.set(defaults);
      return defaults;
    }

    const { bookmarkGroups, quickLinks } = normalizeBookmarkState(
      stored.bookmarkGroups,
      stored.quickLinks
    );

    if (stored.bookmarkGroups === undefined) {
      await chrome.storage.local.set({ bookmarkGroups, quickLinks });
    }

    return {
      tasks: sanitizeTasks(stored.tasks),
      bookmarkGroups,
      quickLinks,
      preferences: normalizePreferences(
        stored.preferences as Partial<WorkspacePreferences> | undefined
      ),
    };
  }

  const fallback = readLocalFallback();
  if (fallback) {
    return fallback;
  }

  const defaults = getDefaultStorageData();
  writeLocalFallback(defaults);
  return defaults;
}

export async function saveWorkspaceData(
  partial: Partial<StorageSchema>
): Promise<void> {
  if (isChromeStorageAvailable()) {
    await chrome.storage.local.set(partial);
    return;
  }

  const current = readLocalFallback() ?? getDefaultStorageData();
  const next: StorageSchema = {
    tasks: partial.tasks ?? current.tasks,
    bookmarkGroups: partial.bookmarkGroups ?? current.bookmarkGroups,
    quickLinks: partial.quickLinks ?? current.quickLinks,
    preferences: partial.preferences ?? current.preferences,
  };
  writeLocalFallback(next);
}

export function subscribeWorkspaceChanges(
  onChange: (changes: Partial<StorageSchema>) => void
): () => void {
  if (isChromeStorageAvailable() && chrome.storage.onChanged) {
    const listener = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string
    ) => {
      if (areaName !== 'local') return;

      const patch: Partial<StorageSchema> = {};
      if (changes.tasks && Array.isArray(changes.tasks.newValue)) {
        patch.tasks = sanitizeTasks(changes.tasks.newValue);
      }
      if (
        changes.bookmarkGroups &&
        Array.isArray(changes.bookmarkGroups.newValue)
      ) {
        patch.bookmarkGroups = changes.bookmarkGroups.newValue as BookmarkGroup[];
      }
      if (changes.quickLinks && Array.isArray(changes.quickLinks.newValue)) {
        patch.quickLinks = (changes.quickLinks.newValue as QuickLink[]).filter((link) =>
          isSafeHttpUrl(link?.url)
        );
      }
      if (changes.preferences && changes.preferences.newValue) {
        patch.preferences = normalizePreferences(
          changes.preferences.newValue as Partial<WorkspacePreferences>
        );
      }

      if (Object.keys(patch).length > 0) {
        onChange(patch);
      }
    };

    chrome.storage.onChanged.addListener(listener);
    return () => {
      chrome.storage.onChanged.removeListener(listener);
    };
  }

  if (typeof window !== 'undefined') {
    const storageListener = (event: StorageEvent) => {
      if (event.key !== LOCAL_STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue) as Partial<StorageSchema>;
        const patch: Partial<StorageSchema> = {};
        if (Array.isArray(parsed.tasks)) {
          patch.tasks = sanitizeTasks(parsed.tasks);
        }
        if (Array.isArray(parsed.bookmarkGroups)) {
          patch.bookmarkGroups = parsed.bookmarkGroups;
        }
        if (Array.isArray(parsed.quickLinks)) {
          patch.quickLinks = parsed.quickLinks.filter((link) =>
            isSafeHttpUrl(link?.url)
          );
        }
        if (parsed.preferences) {
          patch.preferences = normalizePreferences(parsed.preferences);
        }
        if (Object.keys(patch).length > 0) {
          onChange(patch);
        }
      } catch {
        // Ignore malformed payloads
      }
    };
    window.addEventListener('storage', storageListener);
    return () => window.removeEventListener('storage', storageListener);
  }

  return () => {};
}
