// SPDX-License-Identifier: AGPL-3.0-only

/** A top-level section of the workspace: one sidebar entry, one lazy route, one palette command. */
export interface NavItem {
  readonly path: string;
  readonly label: string;
  /** Taiga UI icon name (`@tui.<lucide name>`). */
  readonly icon: string;
}

/** The MVP modules (spec §4), in sidebar order. Settings stays last. */
export const NAV_ITEMS: readonly NavItem[] = [
  { path: 'projects', label: 'Projects', icon: '@tui.folder' },
  { path: 'issues', label: 'Issues', icon: '@tui.list-todo' },
  { path: 'documents', label: 'Documents', icon: '@tui.file-text' },
  { path: 'decisions', label: 'Decisions', icon: '@tui.scale' },
  { path: 'knowledge', label: 'Knowledge', icon: '@tui.book-open' },
  { path: 'agents', label: 'Agents', icon: '@tui.bot' },
  { path: 'approvals', label: 'Approvals', icon: '@tui.shield-check' },
  { path: 'settings', label: 'Settings', icon: '@tui.settings' },
];
