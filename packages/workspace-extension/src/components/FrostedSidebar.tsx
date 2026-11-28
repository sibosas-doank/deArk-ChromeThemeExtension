import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDashed,
  Clock,
  ExternalLink,
  Folder,
  FolderPlus,
  Layers,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { BookmarkGroup, QuickLink, TaskFilter } from '../types/workspace';
import type { TaskMetrics } from '../lib/metrics';
import { extractDomain, isSafeHttpUrl, normalizeAndValidateUrl } from '../lib/urlUtils';
import type { ActionResult } from '../hooks/useWorkspaceStore';
import { ManualIcon, SiteFavicon } from './SiteFavicon';

interface FrostedSidebarProps {
  collapsed: boolean;
  activeFilter: TaskFilter;
  metrics: TaskMetrics;
  bookmarkGroups: BookmarkGroup[];
  quickLinks: QuickLink[];
  onSelectFilter: (filter: TaskFilter) => void;
  onToggleCollapse: () => void;
  onAddBookmarkGroup: (name: string) => ActionResult<BookmarkGroup>;
  onRenameBookmarkGroup: (id: string, name: string) => ActionResult<BookmarkGroup>;
  onToggleBookmarkGroupCollapse: (id: string) => void;
  onDeleteBookmarkGroup: (id: string) => void;
  onAddQuickLink: (
    label: string,
    url: string,
    iconKey?: QuickLink['iconKey'],
    groupId?: string
  ) => ActionResult<QuickLink>;
  onUpdateQuickLink: (
    id: string,
    updates: {
      label: string;
      url: string;
      iconKey?: QuickLink['iconKey'];
      groupId?: string;
    }
  ) => ActionResult<QuickLink>;
  onRemoveQuickLink: (id: string) => void;
}

type SidebarMode = 'workspace' | 'bookmarks';

export const FrostedSidebar: React.FC<FrostedSidebarProps> = ({
  collapsed,
  activeFilter,
  metrics,
  bookmarkGroups,
  quickLinks,
  onSelectFilter,
  onToggleCollapse,
  onAddBookmarkGroup,
  onRenameBookmarkGroup,
  onToggleBookmarkGroupCollapse,
  onDeleteBookmarkGroup,
  onAddQuickLink,
  onUpdateQuickLink,
  onRemoveQuickLink,
}) => {
  const [mode, setMode] = useState<SidebarMode>('workspace');

  // Create Group form state
  const [showAddGroup, setShowAddGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [groupError, setGroupError] = useState<string | null>(null);

  // Inline Rename Group state
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editingGroupName, setEditingGroupName] = useState('');

  // Add / Edit Shortcut form state
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkIcon, setLinkIcon] = useState<QuickLink['iconKey']>('auto');
  const [linkGroupId, setLinkGroupId] = useState<string>('');
  const [linkError, setLinkError] = useState<string | null>(null);

  const navItems: Array<{
    key: TaskFilter;
    label: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    {
      key: 'all',
      label: 'All Tasks',
      count: metrics.total,
      icon: <Layers className="h-4 w-4 shrink-0" strokeWidth={1.75} />,
    },
    {
      key: 'not_started',
      label: 'Not Started',
      count: metrics.notStarted,
      icon: (
        <CircleDashed className="h-4 w-4 shrink-0 text-[#CBD5E1]" strokeWidth={1.75} />
      ),
    },
    {
      key: 'in_progress',
      label: 'In Progress',
      count: metrics.inProgress,
      icon: <Clock className="h-4 w-4 shrink-0 text-[#60A5FA]" strokeWidth={1.75} />,
    },
    {
      key: 'done',
      label: 'Done',
      count: metrics.done,
      icon: (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4ADE80]" strokeWidth={1.75} />
      ),
    },
  ];

  // Partition links by groupId + ungrouped fallback
  const { linksByGroup, ungroupedLinks } = useMemo(() => {
    const validIds = new Set(bookmarkGroups.map((g) => g.id));
    const map = new Map<string, QuickLink[]>();
    for (const g of bookmarkGroups) {
      map.set(g.id, []);
    }
    const ungrouped: QuickLink[] = [];

    for (const link of quickLinks) {
      if (link.groupId && validIds.has(link.groupId)) {
        map.get(link.groupId)!.push(link);
      } else {
        ungrouped.push(link);
      }
    }

    return { linksByGroup: map, ungroupedLinks: ungrouped };
  }, [bookmarkGroups, quickLinks]);

  const openAddLinkForm = (targetGroupId?: string) => {
    setEditingLinkId(null);
    setLinkLabel('');
    setLinkUrl('');
    setLinkIcon('auto');
    setLinkGroupId(targetGroupId ?? bookmarkGroups[0]?.id ?? '');
    setLinkError(null);
    setShowAddGroup(false);
    setShowLinkForm(true);
  };

  const openEditLinkForm = (link: QuickLink) => {
    setEditingLinkId(link.id);
    setLinkLabel(link.label);
    setLinkUrl(link.url);
    setLinkIcon(link.iconKey ?? 'auto');
    setLinkGroupId(link.groupId ?? bookmarkGroups[0]?.id ?? '');
    setLinkError(null);
    setShowAddGroup(false);
    setShowLinkForm(true);
  };

  const previewUrl = useMemo(() => {
    const res = normalizeAndValidateUrl(linkUrl);
    return res.ok ? res.url : undefined;
  }, [linkUrl]);

  const closeLinkForm = () => {
    setShowLinkForm(false);
    setEditingLinkId(null);
    setLinkError(null);
  };

  const handleSaveQuickLink = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedGroupId = linkGroupId || undefined;
    const res = editingLinkId
      ? onUpdateQuickLink(editingLinkId, {
          label: linkLabel,
          url: linkUrl,
          iconKey: linkIcon,
          groupId: resolvedGroupId,
        })
      : onAddQuickLink(linkLabel, linkUrl, linkIcon, resolvedGroupId);

    if (!res.ok) {
      setLinkError(res.error ?? 'Link tidak valid.');
      return;
    }
    closeLinkForm();
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onAddBookmarkGroup(newGroupName);
    if (!res.ok) {
      setGroupError(res.error ?? 'Gagal membuat grup.');
      return;
    }
    setNewGroupName('');
    setGroupError(null);
    setShowAddGroup(false);
  };

  const startRenameGroup = (group: BookmarkGroup) => {
    setEditingGroupId(group.id);
    setEditingGroupName(group.name);
  };

  const commitRenameGroup = (group: BookmarkGroup) => {
    const trimmed = editingGroupName.trim();
    if (trimmed && trimmed !== group.name) {
      onRenameBookmarkGroup(group.id, trimmed);
    }
    setEditingGroupId(null);
    setEditingGroupName('');
  };

  const renderLinkItem = (link: QuickLink) => {
    const safeUrl = isSafeHttpUrl(link.url) ? link.url : undefined;
    return (
    <div
      key={link.id}
      className="glass-pill group/link flex items-center justify-between rounded-xl px-2 py-1.5"
    >
      <a
        href={safeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-w-0 flex-1 items-center gap-2 text-white/85 hover:text-white"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/10">
          <SiteFavicon
            url={safeUrl}
            iconKey={link.iconKey}
            size={16}
            className="h-4 w-4"
          />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-medium leading-tight">
            {link.label}
          </span>
          <span className="block truncate text-[10px] text-white/50">
            {safeUrl ? extractDomain(safeUrl) : 'Invalid URL'}
          </span>
        </span>
        <ExternalLink className="h-3 w-3 shrink-0 opacity-0 transition group-hover/link:opacity-70" />
      </a>

      <div className="ml-1 flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover/link:opacity-100 group-focus-within/link:opacity-100">
        <button
          type="button"
          onClick={() => openEditLinkForm(link)}
          aria-label={`Edit ${link.label} shortcut`}
          title="Edit shortcut"
          className="rounded-md p-1 text-white/50 transition hover:bg-white/15 hover:text-white"
        >
          <Pencil className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => onRemoveQuickLink(link.id)}
          aria-label={`Remove ${link.label} shortcut`}
          title="Hapus shortcut"
          className="rounded-md p-1 text-white/50 transition hover:bg-red-500/20 hover:text-red-300"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
    );
  };

  return (
    <aside
      aria-label="Workspace navigation sidebar"
      className={`frosted-sidebar relative z-10 flex h-full shrink-0 flex-col justify-between transition-[width] duration-200 ease-spatial ${
        collapsed ? 'w-[64px]' : 'w-[252px]'
      }`}
    >
      {/* Top Section */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 p-3">
        {/* Brand & Collapse Button */}
        <div
          className={`flex items-center ${
            collapsed ? 'justify-center' : 'justify-between px-1'
          }`}
        >
          {!collapsed && (
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 p-1.5 shadow-inner ring-1 ring-white/20">
                <img
                  src="./logos/logo-putih.png"
                  alt="deArk logo"
                  className="h-full w-full object-contain"
                />
              </div>
              <span className="truncate text-sm font-semibold tracking-tight text-white/95">
                deArk
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="glass-pill flex h-8 w-8 items-center justify-center rounded-lg text-white/75 hover:text-white"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        </div>

        {/* Segmented Control Switcher (Workspace | Bookmarks) */}
        {!collapsed && (
          <div
            role="tablist"
            aria-label="Sidebar view switcher"
            className="grid grid-cols-2 gap-1 rounded-xl bg-black/20 p-1 ring-1 ring-white/10"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'workspace'}
              onClick={() => setMode('workspace')}
              className={`rounded-lg py-1.5 text-xs font-medium transition-all duration-200 ${
                mode === 'workspace'
                  ? 'glass-pill-active text-white'
                  : 'text-white/65 hover:text-white/90'
              }`}
            >
              Workspace
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'bookmarks'}
              onClick={() => setMode('bookmarks')}
              className={`rounded-lg py-1.5 text-xs font-medium transition-all duration-200 ${
                mode === 'bookmarks'
                  ? 'glass-pill-active text-white'
                  : 'text-white/65 hover:text-white/90'
              }`}
            >
              Bookmarks
            </button>
          </div>
        )}

        {/* Mode Content */}
        {mode === 'workspace' || collapsed ? (
          <nav aria-label="Task filters" className="flex flex-col gap-1">
            {!collapsed && (
              <span className="mb-1 px-2 text-[11px] font-medium uppercase tracking-wider text-white/50">
                Tasks
              </span>
            )}
            {navItems.map((item) => {
              const isActive = activeFilter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelectFilter(item.key)}
                  aria-label={`Filter ${item.label} (${item.count})`}
                  aria-current={isActive ? 'page' : undefined}
                  title={collapsed ? `${item.label} (${item.count})` : undefined}
                  className={`glass-pill group flex items-center rounded-xl text-sm font-medium ${
                    collapsed
                      ? 'mx-auto h-10 w-10 justify-center'
                      : 'justify-between px-2.5 py-2'
                  } ${
                    isActive
                      ? 'glass-pill-active text-white'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {item.icon}
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && (
                    <span
                      className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-black/20 text-white/70'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col gap-2.5">
            {/* Bookmarks Header Actions */}
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-medium uppercase tracking-wider text-white/55">
                Bookmark Groups
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddGroup((v) => !v);
                    setShowLinkForm(false);
                    setGroupError(null);
                  }}
                  aria-label="Create bookmark group"
                  title="Buat grup baru (misal: Kerjaan)"
                  className={`glass-pill flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium ${
                    showAddGroup
                      ? 'glass-pill-active text-white'
                      : 'text-white/80 hover:text-white'
                  }`}
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  <span>Grup</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    showLinkForm ? closeLinkForm() : openAddLinkForm()
                  }
                  aria-label="Add bookmark shortcut"
                  title="Tambah shortcut baru"
                  className={`glass-pill flex h-6 w-6 items-center justify-center rounded-md ${
                    showLinkForm
                      ? 'glass-pill-active text-white'
                      : 'text-white/80 hover:text-white'
                  }`}
                >
                  {showLinkForm ? (
                    <X className="h-3.5 w-3.5" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* New Group Form */}
            {showAddGroup && (
              <form
                onSubmit={handleCreateGroup}
                className="flex flex-col gap-2 rounded-xl bg-black/25 p-2.5 ring-1 ring-white/15"
              >
                <label className="text-[11px] font-medium text-white/75">
                  Nama Grup Baru
                </label>
                <input
                  type="text"
                  value={newGroupName}
                  autoFocus
                  maxLength={32}
                  onChange={(e) => {
                    setNewGroupName(e.target.value);
                    setGroupError(null);
                  }}
                  placeholder="Contoh: Kerjaan, Belajar, Tools"
                  className="rounded-lg bg-black/30 px-2.5 py-1.5 text-xs text-white placeholder-white/40 ring-1 ring-white/10 focus:outline-none focus:ring-sky-400/60"
                />
                {groupError && (
                  <p className="text-[11px] leading-snug text-red-300">{groupError}</p>
                )}
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddGroup(false);
                      setNewGroupName('');
                      setGroupError(null);
                    }}
                    className="rounded-lg px-2 py-1 text-[11px] text-white/65 hover:text-white"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-white/20 px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-white/30"
                  >
                    Buat Grup
                  </button>
                </div>
              </form>
            )}

            {/* Add / Edit Shortcut Form */}
            {showLinkForm && (
              <form
                onSubmit={handleSaveQuickLink}
                className="flex flex-col gap-2 rounded-xl bg-black/25 p-2.5 ring-1 ring-white/15"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-white/80">
                    {editingLinkId ? 'Edit Shortcut' : 'Tambah Shortcut'}
                  </span>
                  <button
                    type="button"
                    onClick={closeLinkForm}
                    aria-label="Close shortcut form"
                    className="text-white/50 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {bookmarkGroups.length > 0 && (
                  <select
                    value={linkGroupId}
                    onChange={(e) => setLinkGroupId(e.target.value)}
                    aria-label="Select bookmark group"
                    className="rounded-lg bg-[#1B1D22]/90 px-2.5 py-1.5 text-xs text-white ring-1 ring-white/10 focus:outline-none focus:ring-sky-400/60"
                  >
                    {bookmarkGroups.map((g) => (
                      <option key={g.id} value={g.id} className="bg-[#1B1D22] text-white">
                        Grup: {g.name}
                      </option>
                    ))}
                  </select>
                )}

                <input
                  type="text"
                  value={linkLabel}
                  autoFocus
                  onChange={(e) => {
                    setLinkLabel(e.target.value);
                    setLinkError(null);
                  }}
                  placeholder="Nama (misal: Jira Sprint)"
                  maxLength={28}
                  className="rounded-lg bg-black/30 px-2.5 py-1.5 text-xs text-white placeholder-white/40 ring-1 ring-white/10 focus:outline-none focus:ring-sky-400/60"
                />
                <input
                  type="text"
                  value={linkUrl}
                  onChange={(e) => {
                    setLinkUrl(e.target.value);
                    setLinkError(null);
                  }}
                  placeholder="URL (misal: jira.atlassian.net)"
                  className="rounded-lg bg-black/30 px-2.5 py-1.5 text-xs text-white placeholder-white/40 ring-1 ring-white/10 focus:outline-none focus:ring-sky-400/60"
                />
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => setLinkIcon('auto')}
                    aria-label="Use website favicon automatically"
                    title="Auto (Ikon bawaan web)"
                    className={`flex h-7 flex-1 items-center justify-center gap-1 rounded-lg px-1.5 text-[10px] font-medium transition ${
                      linkIcon === 'auto'
                        ? 'bg-white/25 text-white ring-1 ring-white/30'
                        : 'bg-black/20 text-white/60 hover:text-white'
                    }`}
                  >
                    <SiteFavicon
                      url={previewUrl}
                      iconKey="auto"
                      size={14}
                      className="h-3.5 w-3.5"
                    />
                    <span>Web</span>
                  </button>
                  {(['github', 'notion', 'linear', 'slack'] as const).map(
                    (key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setLinkIcon(key)}
                        aria-label={`Use ${key} icon`}
                        title={`Ikon ${key}`}
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
                          linkIcon === key
                            ? 'bg-white/25 text-white ring-1 ring-white/30'
                            : 'bg-black/20 text-white/60 hover:text-white'
                        }`}
                      >
                        <ManualIcon iconKey={key} className="h-3.5 w-3.5" />
                      </button>
                    )
                  )}
                </div>
                {linkError && (
                  <p className="text-[11px] leading-snug text-red-300">{linkError}</p>
                )}
                <button
                  type="submit"
                  className="mt-0.5 rounded-lg bg-white/20 py-1.5 text-xs font-medium text-white transition hover:bg-white/30"
                >
                  {editingLinkId ? 'Simpan Perubahan' : 'Simpan Shortcut'}
                </button>
              </form>
            )}

            {/* Grouped Bookmark List */}
            <div className="custom-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
              {bookmarkGroups.map((group) => {
                const groupLinks = linksByGroup.get(group.id) ?? [];
                const isEditing = editingGroupId === group.id;

                return (
                  <section
                    key={group.id}
                    aria-label={`Bookmark group ${group.name}`}
                    className="rounded-xl bg-black/15 p-1.5 ring-1 ring-white/10"
                  >
                    {/* Group Header */}
                    <div className="group/header flex items-center justify-between gap-1 rounded-lg px-1.5 py-1">
                      {isEditing ? (
                        <div className="flex min-w-0 flex-1 items-center gap-1">
                          <input
                            type="text"
                            value={editingGroupName}
                            autoFocus
                            maxLength={32}
                            aria-label="Edit group name"
                            onChange={(e) => setEditingGroupName(e.target.value)}
                            onBlur={() => commitRenameGroup(group)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitRenameGroup(group);
                              if (e.key === 'Escape') {
                                setEditingGroupId(null);
                                setEditingGroupName('');
                              }
                            }}
                            className="min-w-0 flex-1 rounded-md bg-black/40 px-2 py-0.5 text-xs font-medium text-white ring-1 ring-sky-400/60 focus:outline-none"
                          />
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => commitRenameGroup(group)}
                            aria-label="Save group name"
                            className="rounded p-0.5 text-emerald-300 hover:bg-white/10"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onToggleBookmarkGroupCollapse(group.id)}
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              startRenameGroup(group);
                            }}
                            aria-expanded={!group.collapsed}
                            title="Klik untuk buka/tutup, double-click untuk ubah nama"
                            className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-white/90 hover:text-white"
                          >
                            {group.collapsed ? (
                              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-white/60" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-white/60" />
                            )}
                            <Folder className="h-3.5 w-3.5 shrink-0 text-sky-200/85" />
                            <span className="truncate text-xs font-semibold tracking-tight">
                              {group.name}
                            </span>
                            <span className="tabular-nums rounded-full bg-white/10 px-1.5 py-0.2 text-[10px] text-white/65">
                              {groupLinks.length}
                            </span>
                          </button>

                          <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover/header:opacity-100 group-focus-within/header:opacity-100">
                            <button
                              type="button"
                              onClick={() => openAddLinkForm(group.id)}
                              aria-label={`Add shortcut to ${group.name}`}
                              title={`Tambah shortcut ke ${group.name}`}
                              className="rounded p-1 text-white/65 hover:bg-white/15 hover:text-white"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => startRenameGroup(group)}
                              aria-label={`Rename group ${group.name}`}
                              title="Edit nama grup"
                              className="rounded p-1 text-white/65 hover:bg-white/15 hover:text-white"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteBookmarkGroup(group.id)}
                              aria-label={`Delete group ${group.name}`}
                              title="Hapus grup"
                              className="rounded p-1 text-white/65 hover:bg-red-500/20 hover:text-red-300"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Group Shortcuts */}
                    {!group.collapsed && (
                      <div className="mt-1 flex flex-col gap-0.5">
                        {groupLinks.length > 0 ? (
                          groupLinks.map(renderLinkItem)
                        ) : (
                          <button
                            type="button"
                            onClick={() => openAddLinkForm(group.id)}
                            className="flex items-center justify-center gap-1 rounded-lg border border-dashed border-white/15 py-2 text-[11px] text-white/55 transition hover:border-white/30 hover:bg-white/5 hover:text-white/85"
                          >
                            <Plus className="h-3 w-3" />
                            <span>Tambah shortcut ke {group.name}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </section>
                );
              })}

              {/* Fallback Section if any links are ungrouped */}
              {ungroupedLinks.length > 0 && (
                <section
                  aria-label="Ungrouped bookmarks"
                  className="rounded-xl bg-black/15 p-1.5 ring-1 ring-white/10"
                >
                  <div className="px-1.5 py-1 text-[11px] font-semibold text-white/65">
                    Lainnya ({ungroupedLinks.length})
                  </div>
                  <div className="mt-0.5 flex flex-col gap-0.5">
                    {ungroupedLinks.map(renderLinkItem)}
                  </div>
                </section>
              )}

              {bookmarkGroups.length === 0 && ungroupedLinks.length === 0 && (
                <div className="rounded-xl border border-dashed border-white/15 p-4 text-center">
                  <p className="text-xs text-white/70">Belum ada grup bookmark</p>
                  <button
                    type="button"
                    onClick={() => setShowAddGroup(true)}
                    className="mt-2 inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/25"
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                    <span>Buat Grup Pertama</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Pinned Quick Dock */}
      <div className="border-t border-white/10 p-3">
        {!collapsed && (
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-[11px] font-medium uppercase tracking-wider text-white/50">
              Quick Dock
            </span>
            <button
              type="button"
              onClick={() => {
                setMode('bookmarks');
                openAddLinkForm();
              }}
              aria-label="Customize quick dock links"
              className="text-[11px] text-white/60 transition hover:text-white"
            >
              + Add
            </button>
          </div>
        )}
        <div
          className={`flex items-center gap-2 ${
            collapsed ? 'flex-col' : 'flex-wrap justify-start'
          }`}
        >
          {quickLinks
            .filter((link) => isSafeHttpUrl(link.url))
            .slice(0, 5)
            .map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${link.label}`}
                title={`${link.label} — ${extractDomain(link.url)}`}
                className="glass-pill flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/85 ring-1 ring-white/15 hover:bg-white/20 hover:text-white"
              >
                <SiteFavicon
                  url={link.url}
                  iconKey={link.iconKey}
                  size={18}
                  className="h-[18px] w-[18px]"
                />
              </a>
            ))}
        </div>
      </div>
    </aside>
  );
};
