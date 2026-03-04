import type { RawMenuNode } from '../api/system';
import type { NavMenuNode } from '../layout/AdminLayout';
import {
  getMenuKeyByPath,
  staticMenuTitleMap,
  type MenuKey,
} from '../router/menuRoute';

type RawMenuNodeCompat = RawMenuNode & {
  parent_id?: number | null;
};

const componentToPageKeyMap: Record<string, MenuKey> = {
  dashboard: 'dashboard',
  users: 'users',
  departments: 'departments',
  posts: 'posts',
  menus: 'menus',
  roles: 'roles',
  dictTypes: 'dictTypes',
  dictData: 'dictData',
  dicts: 'dictTypes',
  configs: 'configs',
  notices: 'notices',
  operateLogs: 'operateLogs',
  loginLogs: 'loginLogs',
  onlineUsers: 'onlineUsers',
  jobs: 'jobs',
};

function buildMenuTreeFromFlat(list: RawMenuNode[]): RawMenuNode[] {
  const map = new Map<number, RawMenuNodeCompat>();
  const roots: RawMenuNodeCompat[] = [];

  list.forEach((item) => {
    map.set(item.id, { ...item, children: [] });
  });

  map.forEach((item) => {
    const parentId = item.parentId ?? item.parent_id ?? null;
    if (parentId == null || !map.has(parentId)) {
      roots.push(item);
      return;
    }
    map.get(parentId)?.children?.push(item);
  });

  const sortTree = (nodes: RawMenuNodeCompat[]): RawMenuNodeCompat[] =>
    nodes
      .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
      .map((node) => ({ ...node, children: node.children?.length ? sortTree(node.children) : [] }));

  return sortTree(roots) as RawMenuNode[];
}

export function normalizeNavMenus(raw: unknown): NavMenuNode[] {
  const source = Array.isArray(raw) ? (raw as RawMenuNode[]) : [];
  if (source.length === 0) {
    return [];
  }

  const tree = source.some((item) => Array.isArray(item.children)) ? source : buildMenuTreeFromFlat(source);

  const mapNode = (node: RawMenuNode): NavMenuNode | null => {
    if (node.type === 2) {
      return null;
    }

    const children = (node.children || [])
      .map((item) => mapNode(item))
      .filter((item): item is NavMenuNode => Boolean(item));

    const component = node.component?.trim() || '';
    const path = node.path?.trim() || '';
    const pageKey = componentToPageKeyMap[component] || (path ? getMenuKeyByPath(path) : null) || null;

    return {
      id: node.id,
      name: node.name,
      icon: node.icon,
      path: node.path,
      component: node.component,
      type: node.type,
      pageKey,
      children,
    };
  };

  return tree
    .map((node) => mapNode(node))
    .filter((item): item is NavMenuNode => Boolean(item));
}

function hasPageKey(nodes: NavMenuNode[], key: MenuKey): boolean {
  for (const node of nodes) {
    if (node.pageKey === key) {
      return true;
    }
    if (node.children?.length && hasPageKey(node.children, key)) {
      return true;
    }
  }
  return false;
}

export function canAccessPageKey(nodes: NavMenuNode[], key: MenuKey): boolean {
  if (hasPageKey(nodes, key)) {
    return true;
  }
  if (key === 'dictData' && hasPageKey(nodes, 'dictTypes')) {
    return true;
  }
  return false;
}

export function normalizeTabKey(key: MenuKey): MenuKey {
  if (key === 'dictData') {
    return 'dictTypes';
  }
  return key;
}

export function getFirstPageKey(nodes: NavMenuNode[]): MenuKey | null {
  for (const node of nodes) {
    if (node.pageKey) {
      return node.pageKey;
    }
    if (node.children?.length) {
      const child = getFirstPageKey(node.children);
      if (child) {
        return child;
      }
    }
  }
  return null;
}

export function buildMenuTitleMap(nodes: NavMenuNode[], acc: Partial<Record<MenuKey, string>> = {}) {
  nodes.forEach((node) => {
    if (node.pageKey) {
      acc[node.pageKey as MenuKey] = node.name;
    }
    if (node.children?.length) {
      buildMenuTitleMap(node.children, acc);
    }
  });
  return acc;
}

export function getTabLabel(key: MenuKey, menuTitleMap: Partial<Record<MenuKey, string>>) {
  return menuTitleMap[key] || staticMenuTitleMap[key] || key;
}
