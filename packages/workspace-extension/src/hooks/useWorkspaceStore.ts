import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  BookmarkGroup,
  QuickLink,
  TaskFilter,
  TaskItem,
  TaskStatus,
  WorkspacePreferences,
} from '../types/workspace';
import {
  DEFAULT_BOOKMARK_GROUPS,
  DEFAULT_PREFERENCES,
  DEFAULT_QUICK_LINKS,
  loadWorkspaceData,
  saveWorkspaceData,
  subscribeWorkspaceChanges,
} from '../lib/storage';
import {
  filterTasks,
  getNextTaskStatus,
  getTaskMetrics,
  reorderTasks,
} from '../lib/metrics';
import { normalizeAndValidateUrl, validateOptionalUrl } from '../lib/urlUtils';
import { validateOptionalDeadline } from '../lib/deadlineUtils';

export interface AddTaskOptions {
  jobdescUrl?: string;
  notes?: string;
  deadline?: string;
}

export interface UpdateTaskInput {
  title: string;
  jobdescUrl?: string;
  notes?: string;
  deadline?: string;
  status: TaskStatus;
}

export interface DeletedTaskSnapshot {
  task: TaskItem;
  index: number;
}

export interface ActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

export function useWorkspaceStore() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [bookmarkGroups, setBookmarkGroups] = useState<BookmarkGroup[]>(
    DEFAULT_BOOKMARK_GROUPS
  );
  const [quickLinks, setQuickLinks] = useState<QuickLink[]>(DEFAULT_QUICK_LINKS);
  const [preferences, setPreferences] =
    useState<WorkspacePreferences>(DEFAULT_PREFERENCES);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<DeletedTaskSnapshot | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;

    loadWorkspaceData().then((data) => {
      if (!active) return;
      setTasks(data.tasks);
      setBookmarkGroups(data.bookmarkGroups);
      setQuickLinks(data.quickLinks);
      setPreferences(data.preferences);
      setIsLoaded(true);
    });

    const unsubscribe = subscribeWorkspaceChanges((changes) => {
      if (changes.tasks !== undefined) {
        setTasks(changes.tasks);
      }
      if (changes.bookmarkGroups !== undefined) {
        setBookmarkGroups(changes.bookmarkGroups);
      }
      if (changes.quickLinks !== undefined) {
        setQuickLinks(changes.quickLinks);
      }
      if (changes.preferences !== undefined) {
        setPreferences(changes.preferences);
      }
    });

    return () => {
      active = false;
      unsubscribe();
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const persistTasks = useCallback((nextTasks: TaskItem[]) => {
    setTasks(nextTasks);
    void saveWorkspaceData({ tasks: nextTasks });
  }, []);

  const persistPreferences = useCallback((nextPrefs: WorkspacePreferences) => {
    setPreferences(nextPrefs);
    void saveWorkspaceData({ preferences: nextPrefs });
  }, []);

  const persistBookmarkGroups = useCallback((nextGroups: BookmarkGroup[]) => {
    setBookmarkGroups(nextGroups);
    void saveWorkspaceData({ bookmarkGroups: nextGroups });
  }, []);

  const persistQuickLinks = useCallback((nextLinks: QuickLink[]) => {
    setQuickLinks(nextLinks);
    void saveWorkspaceData({ quickLinks: nextLinks });
  }, []);

  const addTask = useCallback(
    (
      rawTitle: string,
      rawJobdescOrOptions: string | AddTaskOptions = ''
    ): ActionResult<TaskItem> => {
      const title = rawTitle.trim();
      if (!title) {
        return { ok: false, error: 'Judul tugas tidak boleh kosong.' };
      }
      if (title.length > 160) {
        return { ok: false, error: 'Judul tugas maksimal 160 karakter.' };
      }

      const options: AddTaskOptions =
        typeof rawJobdescOrOptions === 'string'
          ? { jobdescUrl: rawJobdescOrOptions }
          : rawJobdescOrOptions;

      const urlCheck = validateOptionalUrl(options.jobdescUrl ?? '');
      if (!urlCheck.ok) {
        return { ok: false, error: urlCheck.error };
      }

      const deadlineCheck = validateOptionalDeadline(options.deadline);
      if (!deadlineCheck.ok) {
        return { ok: false, error: deadlineCheck.error };
      }

      const trimmedNotes = (options.notes ?? '').trim();
      if (trimmedNotes.length > 1000) {
        return { ok: false, error: 'Catatan maksimal 1000 karakter.' };
      }

      const now = Date.now();
      const newTask: TaskItem = {
        id: crypto.randomUUID(),
        title,
        jobdescUrl: urlCheck.url,
        notes: trimmedNotes || undefined,
        deadline: deadlineCheck.deadline,
        status: 'not_started',
        createdAt: now,
        updatedAt: now,
      };

      const nextTasks = [newTask, ...tasks];
      persistTasks(nextTasks);
      return { ok: true, data: newTask };
    },
    [tasks, persistTasks]
  );

  const toggleTaskStatus = useCallback(
    (id: string) => {
      const now = Date.now();
      const nextTasks = tasks.map((task) =>
        task.id === id
          ? {
              ...task,
              status: getNextTaskStatus(task.status),
              updatedAt: now,
            }
          : task
      );
      persistTasks(nextTasks);
    },
    [tasks, persistTasks]
  );

  const updateTask = useCallback(
    (id: string, updates: UpdateTaskInput): ActionResult<TaskItem> => {
      const title = updates.title.trim();
      if (!title) {
        return { ok: false, error: 'Judul tugas tidak boleh kosong.' };
      }
      if (title.length > 160) {
        return { ok: false, error: 'Judul tugas maksimal 160 karakter.' };
      }

      const urlCheck = validateOptionalUrl(updates.jobdescUrl ?? '');
      if (!urlCheck.ok) {
        return { ok: false, error: urlCheck.error };
      }

      const deadlineCheck = validateOptionalDeadline(updates.deadline);
      if (!deadlineCheck.ok) {
        return { ok: false, error: deadlineCheck.error };
      }

      const trimmedNotes = (updates.notes ?? '').trim();
      if (trimmedNotes.length > 1000) {
        return { ok: false, error: 'Catatan maksimal 1000 karakter.' };
      }

      const now = Date.now();
      let updatedItem: TaskItem | undefined;
      const nextTasks = tasks.map((task) => {
        if (task.id !== id) return task;
        updatedItem = {
          ...task,
          title,
          jobdescUrl: urlCheck.url,
          notes: trimmedNotes || undefined,
          deadline: deadlineCheck.deadline,
          status: updates.status,
          updatedAt: now,
        };
        return updatedItem;
      });

      if (!updatedItem) {
        return { ok: false, error: 'Tugas tidak ditemukan.' };
      }

      persistTasks(nextTasks);
      return { ok: true, data: updatedItem };
    },
    [tasks, persistTasks]
  );

  const reorderTask = useCallback(
    (sourceId: string, targetId: string) => {
      const nextTasks = reorderTasks(tasks, sourceId, targetId);
      if (nextTasks === tasks) return;
      persistTasks(nextTasks);
    },
    [tasks, persistTasks]
  );

  const deleteTask = useCallback(
    (id: string) => {
      const index = tasks.findIndex((task) => task.id === id);
      if (index === -1) return;

      const removed = tasks[index];
      const nextTasks = tasks.filter((task) => task.id !== id);
      persistTasks(nextTasks);

      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }

      setUndoSnapshot({ task: removed, index });
      undoTimerRef.current = window.setTimeout(() => {
        setUndoSnapshot(null);
        undoTimerRef.current = null;
      }, 4000);
    },
    [tasks, persistTasks]
  );

  const undoDeleteTask = useCallback(() => {
    if (!undoSnapshot) return;
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }

    const exists = tasks.some((t) => t.id === undoSnapshot.task.id);
    if (!exists) {
      const nextTasks = [...tasks];
      const insertAt = Math.min(undoSnapshot.index, nextTasks.length);
      nextTasks.splice(insertAt, 0, undoSnapshot.task);
      persistTasks(nextTasks);
    }
    setUndoSnapshot(null);
  }, [undoSnapshot, tasks, persistTasks]);

  const dismissUndo = useCallback(() => {
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setUndoSnapshot(null);
  }, []);

  const setActiveFilter = useCallback(
    (activeFilter: TaskFilter) => {
      persistPreferences({ ...preferences, activeFilter });
    },
    [preferences, persistPreferences]
  );

  const toggleSidebar = useCallback(() => {
    persistPreferences({
      ...preferences,
      sidebarCollapsed: !preferences.sidebarCollapsed,
    });
  }, [preferences, persistPreferences]);

  const setWorkspaceTitle = useCallback(
    (workspaceTitle: string) => {
      const trimmed = workspaceTitle.trim();
      if (!trimmed) return;
      persistPreferences({ ...preferences, workspaceTitle: trimmed.slice(0, 48) });
    },
    [preferences, persistPreferences]
  );

  // Bookmark Group Actions
  const addBookmarkGroup = useCallback(
    (rawName: string): ActionResult<BookmarkGroup> => {
      const name = rawName.trim();
      if (!name) {
        return { ok: false, error: 'Nama grup tidak boleh kosong.' };
      }
      if (name.length > 32) {
        return { ok: false, error: 'Nama grup maksimal 32 karakter.' };
      }
      const newGroup: BookmarkGroup = {
        id: crypto.randomUUID(),
        name,
        collapsed: false,
      };
      persistBookmarkGroups([...bookmarkGroups, newGroup]);
      return { ok: true, data: newGroup };
    },
    [bookmarkGroups, persistBookmarkGroups]
  );

  const renameBookmarkGroup = useCallback(
    (id: string, rawName: string): ActionResult<BookmarkGroup> => {
      const name = rawName.trim();
      if (!name) {
        return { ok: false, error: 'Nama grup tidak boleh kosong.' };
      }
      if (name.length > 32) {
        return { ok: false, error: 'Nama grup maksimal 32 karakter.' };
      }
      let updated: BookmarkGroup | undefined;
      const nextGroups = bookmarkGroups.map((group) => {
        if (group.id !== id) return group;
        updated = { ...group, name };
        return updated;
      });
      if (!updated) {
        return { ok: false, error: 'Grup tidak ditemukan.' };
      }
      persistBookmarkGroups(nextGroups);
      return { ok: true, data: updated };
    },
    [bookmarkGroups, persistBookmarkGroups]
  );

  const toggleBookmarkGroupCollapse = useCallback(
    (id: string) => {
      const nextGroups = bookmarkGroups.map((group) =>
        group.id === id ? { ...group, collapsed: !group.collapsed } : group
      );
      persistBookmarkGroups(nextGroups);
    },
    [bookmarkGroups, persistBookmarkGroups]
  );

  const deleteBookmarkGroup = useCallback(
    (id: string) => {
      const nextGroups = bookmarkGroups.filter((group) => group.id !== id);
      const fallbackGroupId = nextGroups[0]?.id;
      const nextLinks = quickLinks.map((link) =>
        link.groupId === id ? { ...link, groupId: fallbackGroupId } : link
      );
      setBookmarkGroups(nextGroups);
      setQuickLinks(nextLinks);
      void saveWorkspaceData({
        bookmarkGroups: nextGroups,
        quickLinks: nextLinks,
      });
    },
    [bookmarkGroups, quickLinks]
  );

  // QuickLink / Bookmark Shortcut Actions
  const addQuickLink = useCallback(
    (
      rawLabel: string,
      rawUrl: string,
      iconKey: QuickLink['iconKey'] = 'auto',
      groupId?: string
    ): ActionResult<QuickLink> => {
      const label = rawLabel.trim();
      if (!label) {
        return { ok: false, error: 'Nama shortcut wajib diisi.' };
      }
      const urlCheck = normalizeAndValidateUrl(rawUrl);
      if (!urlCheck.ok) {
        return { ok: false, error: urlCheck.error };
      }

      const resolvedGroupId =
        groupId && bookmarkGroups.some((g) => g.id === groupId)
          ? groupId
          : bookmarkGroups[0]?.id;

      const newLink: QuickLink = {
        id: crypto.randomUUID(),
        label: label.slice(0, 28),
        url: urlCheck.url,
        iconKey,
        groupId: resolvedGroupId,
      };
      persistQuickLinks([...quickLinks, newLink]);
      return { ok: true, data: newLink };
    },
    [bookmarkGroups, quickLinks, persistQuickLinks]
  );

  const updateQuickLink = useCallback(
    (
      id: string,
      updates: {
        label: string;
        url: string;
        iconKey?: QuickLink['iconKey'];
        groupId?: string;
      }
    ): ActionResult<QuickLink> => {
      const label = updates.label.trim();
      if (!label) {
        return { ok: false, error: 'Nama shortcut wajib diisi.' };
      }
      const urlCheck = normalizeAndValidateUrl(updates.url);
      if (!urlCheck.ok) {
        return { ok: false, error: urlCheck.error };
      }

      let updatedLink: QuickLink | undefined;
      const nextLinks = quickLinks.map((link) => {
        if (link.id !== id) return link;
        updatedLink = {
          ...link,
          label: label.slice(0, 28),
          url: urlCheck.url,
          iconKey: updates.iconKey ?? link.iconKey,
          groupId: updates.groupId,
        };
        return updatedLink;
      });

      if (!updatedLink) {
        return { ok: false, error: 'Shortcut tidak ditemukan.' };
      }

      persistQuickLinks(nextLinks);
      return { ok: true, data: updatedLink };
    },
    [quickLinks, persistQuickLinks]
  );

  const removeQuickLink = useCallback(
    (id: string) => {
      persistQuickLinks(quickLinks.filter((link) => link.id !== id));
    },
    [quickLinks, persistQuickLinks]
  );

  const metrics = useMemo(() => getTaskMetrics(tasks), [tasks]);

  const filteredTasks = useMemo(
    () => filterTasks(tasks, preferences.activeFilter, searchQuery),
    [tasks, preferences.activeFilter, searchQuery]
  );

  return {
    tasks,
    filteredTasks,
    bookmarkGroups,
    quickLinks,
    preferences,
    metrics,
    searchQuery,
    setSearchQuery,
    isLoaded,
    undoSnapshot,
    addTask,
    toggleTaskStatus,
    updateTask,
    reorderTask,
    deleteTask,
    undoDeleteTask,
    dismissUndo,
    setActiveFilter,
    toggleSidebar,
    setWorkspaceTitle,
    addBookmarkGroup,
    renameBookmarkGroup,
    toggleBookmarkGroupCollapse,
    deleteBookmarkGroup,
    addQuickLink,
    updateQuickLink,
    removeQuickLink,
  };
}
