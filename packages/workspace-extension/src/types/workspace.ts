export type TaskStatus = 'not_started' | 'in_progress' | 'done';

export type TaskFilter = 'all' | TaskStatus;

export interface TaskItem {
  id: string;
  title: string;
  jobdescUrl?: string;
  notes?: string;
  deadline?: string;
  status: TaskStatus;
  createdAt: number;
  updatedAt: number;
}

export interface BookmarkGroup {
  id: string;
  name: string;
  collapsed?: boolean;
}

export interface QuickLink {
  id: string;
  label: string;
  url: string;
  iconKey?: 'auto' | 'github' | 'notion' | 'slack' | 'linear' | 'globe';
  groupId?: string;
}

export interface WorkspacePreferences {
  workspaceTitle: string;
  sidebarCollapsed: boolean;
  activeFilter: TaskFilter;
}

export interface StorageSchema {
  tasks: TaskItem[];
  bookmarkGroups: BookmarkGroup[];
  quickLinks: QuickLink[];
  preferences: WorkspacePreferences;
}
